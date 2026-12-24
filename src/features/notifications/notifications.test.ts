import { flushPromises } from '@vue/test-utils'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import type { NotificationResponse } from '@/api/types'
import { mountWithApp } from '@/test/app'
import { signedInApp, until } from '@/test/dom'
import { makePeriod, page, uuid } from '@/test/factories'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import NotificationBell from './components/NotificationBell.vue'
import NotificationsView from './views/NotificationsView.vue'
import { expectDefined } from '@/test/expectDefined'

const feb = makePeriod({
  id: uuid(30),
  startDate: '2027-02-01',
  endDate: '2027-02-28',
  status: 'PUBLISHED',
})

function note(n: number, overrides: Partial<NotificationResponse> = {}): NotificationResponse {
  return {
    id: uuid(n),
    type: 'ROSTER_PUBLISHED',
    title: `Roster terbit ${n}`,
    body: 'Jadwal Februari 2027 sudah terbit.',
    createdAt: '2027-01-25T03:00:00Z',
    readAt: null,
    payload: { periodId: feb.id },
    ...overrides,
  }
}

/** Server notifikasi sederhana dengan status baca di memori. */
function serveNotifications(items: NotificationResponse[], options: { slowRead?: boolean } = {}) {
  const store = items.map((n) => ({ ...n }))
  const requests: string[] = []
  server.use(
    http.get(`${API}/api/v1/roster-periods`, () => HttpResponse.json(page([feb]))),
    http.get(`${API}/api/v1/notifications`, ({ request }) => {
      const params = new URL(request.url).searchParams
      requests.push(params.toString())
      const unread = params.get('unread') === 'true'
      const size = Number(params.get('size') ?? 20)
      const number = Number(params.get('page') ?? 0)
      const list = store.filter((n) => !unread || !n.readAt)
      return HttpResponse.json({
        content: list.slice(number * size, number * size + size),
        page: {
          number,
          size,
          totalElements: list.length,
          totalPages: Math.ceil(list.length / size),
        },
      })
    }),
    http.post(`${API}/api/v1/notifications/:id/read`, async ({ params }) => {
      if (options.slowRead) await delay(200)
      const found = store.find((n) => n.id === params.id)
      if (found) found.readAt = '2027-01-25T04:00:00Z'
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(`${API}/api/v1/notifications/read-all`, () => {
      for (const n of store) n.readAt ??= '2027-01-25T04:00:00Z'
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return { store, requests }
}

describe('NotificationBell', () => {
  it('shows the unread count and the latest five, opening one goes to its target', async () => {
    const { requests } = serveNotifications([1, 2, 3, 4, 5, 6].map((n) => note(n)))
    const app = await signedInApp('CREW', { crewMemberId: uuid(77) })
    await app.router.push('/notifications')
    const wrapper = mountWithApp(NotificationBell, app)
    const bell = wrapper.find('[data-testid="notification-bell"]')
    await vi.waitFor(() => expect(bell.attributes('aria-label')).toBe('Notifikasi, 6 belum dibaca'))
    expect(requests[0]).toBe('unread=true&size=1')
    expect(bell.text()).toContain('6')

    await bell.trigger('click')
    await vi.waitFor(() =>
      expect(document.body.querySelectorAll('[data-testid="bell-item"]')).toHaveLength(5),
    )
    expect(document.body.textContent).toContain('Lihat semua')
    expectDefined(
      document.body.querySelector<HTMLButtonElement>('[data-testid="bell-item"]'),
    ).click()
    await vi.waitFor(() => expect(app.router.currentRoute.value.name).toBe('me'))
    expect(app.router.currentRoute.value.query).toEqual({ month: '2027-02' })
    await vi.waitFor(() => expect(bell.attributes('aria-label')).toBe('Notifikasi, 5 belum dibaca'))
  })
})

describe('NotificationsView', () => {
  async function renderView(
    path = '/notifications',
    items = [note(1), note(2, { readAt: '2027-01-24T00:00:00Z' })],
    options = {},
  ) {
    const server = serveNotifications(items, options)
    const app = await signedInApp('SCHEDULER')
    await app.router.push(path)
    const wrapper = mountWithApp(NotificationsView, app)
    await until(() => wrapper.findAll('[data-testid="notification-item"]').length > 0)
    return { app, wrapper, ...server }
  }

  it('lists notifications and filters to unread through the URL', async () => {
    const { app, wrapper } = await renderView()
    const items = wrapper.findAll('[data-testid="notification-item"]')
    expect(items).toHaveLength(2)
    expect(items[0]?.text()).toContain('Belum dibaca')
    expect(items[1]?.text()).not.toContain('Belum dibaca')

    await wrapper.find('#unread-only').trigger('change')
    await until(() => app.router.currentRoute.value.query.unread === 'true')
    await until(() => wrapper.findAll('[data-testid="notification-item"]').length === 1)
  })

  it('marks one as read at once, before the server answers', async () => {
    const { app, wrapper, store } = await renderView('/notifications', undefined, {
      slowRead: true,
    })
    const first = expectDefined(wrapper.findAll('[data-testid="notification-item"]')[0])
    await first.trigger('click')
    await flushPromises()
    // Optimistis: tanda belum dibaca hilang sebelum POST selesai.
    expect(store[0]?.readAt).toBeNull()
    expect(wrapper.findAll('[data-testid="notification-item"]')[0]?.text()).not.toContain(
      'Belum dibaca',
    )
    // Scheduler tidak punya tujuan untuk ROSTER_PUBLISHED: tetap di halaman ini.
    expect(app.router.currentRoute.value.name).toBe('notifications')
    await until(() => store[0]?.readAt !== null)
  })

  it('marks all as read', async () => {
    const { wrapper } = await renderView('/notifications?unread=true')
    const button = wrapper.findAll('button').find((b) => b.text().includes('Tandai semua dibaca'))
    await expectDefined(button).trigger('click')
    await until(() => wrapper.text().includes('Tidak ada notifikasi yang belum dibaca.'))
  })

  it('pages through long lists', async () => {
    const many = Array.from({ length: 25 }, (_, i) => note(i + 1))
    const { app, wrapper } = await renderView('/notifications', many)
    expect(wrapper.findAll('[data-testid="notification-item"]')).toHaveLength(20)
    await wrapper.find('button[aria-label="Halaman berikutnya"]').trigger('click')
    await until(() => app.router.currentRoute.value.query.page === '1')
    await until(() => wrapper.findAll('[data-testid="notification-item"]').length === 5)
  })

  it('says when there is nothing', async () => {
    serveNotifications([])
    const app = await signedInApp('ADMIN')
    await app.router.push('/notifications')
    const wrapper = mountWithApp(NotificationsView, app)
    await until(() => wrapper.text().includes('Belum ada notifikasi.'))
  })
})
