import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { Role } from '@/shared/util/permissions'
import { createTestApp, mountWithApp } from '@/test/app'
import { makeMe, makeTokens } from '@/test/factories'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { featureFlags, type FeatureFlags } from '../featureFlags'
import { expectDefined } from '@/test/expectDefined'
import AppShell from './AppShell.vue'

const allOn = Object.fromEntries(
  Object.keys(featureFlags).map((key) => [key, true]),
) as unknown as FeatureFlags

async function renderShell(role: Role, flags: FeatureFlags = allOn) {
  server.use(
    http.post(`${API}/api/v1/auth/login`, () =>
      HttpResponse.json(makeTokens({ user: makeMe({ role, username: role.toLowerCase() }) })),
    ),
  )
  const app = createTestApp()
  await app.session.login('user', 'pw')
  await app.router.push(role === 'CREW' ? '/me' : '/roster')
  await app.router.isReady()
  const wrapper = mountWithApp(AppShell, app, { props: { flags } })
  await flushPromises()
  return { app, wrapper }
}

function menuLabels(wrapper: Awaited<ReturnType<typeof renderShell>>['wrapper']) {
  // Hanya menu shell terluar: RouterView di dalam shell yang di-mount langsung merender rute
  // shell lagi (shell bersarang dengan flag bawaan), yang tidak terjadi di aplikasi.
  return wrapper
    .find('nav')
    .findAll('a')
    .map((a) => a.text())
}

describe('AppShell', () => {
  it('shows the scheduler menu and not the admin-only menu', async () => {
    const { wrapper } = await renderShell('SCHEDULER')
    expect(menuLabels(wrapper)).toEqual([
      'Roster',
      'Periode',
      'Cuti',
      'Tukar jadwal',
      'Kru',
      'Penerbangan',
      'Referensi',
      'Audit',
      'Laporan',
    ])
  })

  it('shows the admin menu with users but without leave and swaps', async () => {
    const { wrapper } = await renderShell('ADMIN')
    const labels = menuLabels(wrapper)
    expect(labels).toContain('Pengguna')
    expect(labels).not.toContain('Cuti')
    expect(labels).not.toContain('Tukar jadwal')
  })

  it('shows only the crew menu for crew', async () => {
    const { wrapper } = await renderShell('CREW')
    expect(menuLabels(wrapper)).toEqual(['Jadwal saya', 'Cuti saya', 'Tukar jadwal saya'])
    expect(wrapper.find('[data-testid="current-user"]').text()).toContain('Kru')
  })

  it('renders no menu entry for unfinished features', async () => {
    const allOff = Object.fromEntries(
      Object.keys(featureFlags).map((key) => [key, false]),
    ) as unknown as FeatureFlags
    const { wrapper } = await renderShell('SCHEDULER', allOff)
    expect(menuLabels(wrapper)).toEqual([])
  })

  it('marks the active page and has a skip link', async () => {
    const { wrapper } = await renderShell('SCHEDULER')
    expect(wrapper.find('a[aria-current="page"]').text()).toBe('Roster')
    expect(wrapper.find('a.skip-link').attributes('href')).toBe('#main-content')
  })

  it('logs out, clears the session and returns to login', async () => {
    server.use(
      http.post(`${API}/api/v1/auth/logout`, () => new HttpResponse(null, { status: 204 })),
    )
    const { app, wrapper } = await renderShell('SCHEDULER')
    const button = wrapper.findAll('button').find((b) => b.text().includes('Keluar'))
    await expectDefined(button, 'tombol Keluar').trigger('click')
    await vi.waitFor(() => expect(app.router.currentRoute.value.name).toBe('login'))
    expect(app.store.isAuthenticated).toBe(false)
    expect(window.sessionStorage.getItem('roster.refresh')).toBeNull()
    expect(JSON.stringify(window.sessionStorage)).not.toMatch(/access-|refresh-/)
    await app.router.push('/roster')
    expect(app.router.currentRoute.value.name).toBe('login')
  })

  it('collapses the sidebar and remembers only the UI preference', async () => {
    const { wrapper } = await renderShell('SCHEDULER')
    await wrapper.find('button[aria-label="Lipat menu"]').trigger('click')
    expect(wrapper.find('.shell').classes()).toContain('collapsed')
    expect(Object.keys(window.localStorage)).toEqual(['roster.ui.sidebarCollapsed'])
  })

  it('shows the notification bell with the unread count for every role', async () => {
    server.use(
      http.get(`${API}/api/v1/notifications`, () =>
        HttpResponse.json({
          content: [],
          page: { number: 0, size: 1, totalElements: 3, totalPages: 3 },
        }),
      ),
    )
    for (const role of ['SCHEDULER', 'ADMIN', 'CREW'] as const) {
      const { wrapper } = await renderShell(role)
      const bell = wrapper.find('header.topbar').find('[data-testid="notification-bell"]')
      await vi.waitFor(() =>
        expect(bell.attributes('aria-label')).toBe('Notifikasi, 3 belum dibaca'),
      )
      wrapper.unmount()
    }
    const { wrapper } = await renderShell('CREW', { ...allOn, notifications: false })
    expect(wrapper.find('header.topbar').find('[data-testid="notification-bell"]').exists()).toBe(
      false,
    )
  })

  it('carries the wide-screen hint for scheduler and admin screens only', async () => {
    for (const role of ['SCHEDULER', 'ADMIN'] as const) {
      const { wrapper } = await renderShell(role)
      const hint = wrapper.find('.wide-hint')
      expect(hint.exists()).toBe(true)
      expect(hint.attributes('role')).toBe('note')
      expect(hint.text()).toBe('Layar ini paling nyaman di lebar 1280 px ke atas.')
      wrapper.unmount()
    }
    const { wrapper } = await renderShell('CREW')
    expect(wrapper.find('.wide-hint').exists()).toBe(false)
  })

  it('opens the menu as a drawer on narrow screens', async () => {
    const { app, wrapper } = await renderShell('CREW')
    const button = wrapper.find('button[aria-label="Buka menu navigasi"]')
    expect(button.attributes('aria-expanded')).toBe('false')
    await button.trigger('click')
    await flushPromises()
    const drawer = document.getElementById('mobile-menu')
    expect(drawer?.getAttribute('aria-label')).toBe('Navigasi utama')
    expect([...(drawer?.querySelectorAll('a') ?? [])].map((a) => a.textContent?.trim())).toEqual([
      'Jadwal saya',
      'Cuti saya',
      'Tukar jadwal saya',
    ])
    // Pindah halaman menutup laci.
    await app.router.push('/notifications')
    await flushPromises()
    await vi.waitFor(() => expect(document.getElementById('mobile-menu')).toBeNull())
  })
})
