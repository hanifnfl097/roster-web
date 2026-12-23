import { flushPromises } from '@vue/test-utils'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { createTestApp, mountWithApp, type TestWrapper } from '@/test/app'
import { makeMe, makeTokens } from '@/test/factories'
import { API, errorHandler } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { expectDefined } from '@/test/expectDefined'
import LoginView from './LoginView.vue'

async function renderLogin(path = '/login', props: { demoHints?: boolean } = {}) {
  const app = createTestApp()
  await app.router.push(path)
  await app.router.isReady()
  const wrapper = mountWithApp(LoginView, app, { props })
  return { app, wrapper }
}

async function submit(wrapper: TestWrapper, username = 'scheduler1', password = 'rahasia') {
  await wrapper.find('#login-username').setValue(username)
  await wrapper.find('#login-password').setValue(password)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

async function errorText(wrapper: TestWrapper) {
  await vi.waitFor(() => expect(wrapper.find('[data-testid="login-error"]').exists()).toBe(true))
  return wrapper.find('[data-testid="login-error"]').text()
}

describe('LoginView', () => {
  it('signs in and lands on the home page of the role', async () => {
    server.use(http.post(`${API}/api/v1/auth/login`, () => HttpResponse.json(makeTokens())))
    const { app, wrapper } = await renderLogin()
    await submit(wrapper)
    await vi.waitFor(() => expect(app.router.currentRoute.value.name).toBe('roster'))
  })

  it('goes to a safe redirect after sign-in and ignores an unsafe one', async () => {
    server.use(
      http.post(`${API}/api/v1/auth/login`, () =>
        HttpResponse.json(makeTokens({ user: makeMe({ role: 'ADMIN', username: 'admin' }) })),
      ),
    )
    const safe = await renderLogin('/login?redirect=/users')
    await submit(safe.wrapper, 'admin')
    await vi.waitFor(() => expect(safe.app.router.currentRoute.value.fullPath).toBe('/users'))

    const unsafe = await renderLogin('/login?redirect=//evil.example')
    await submit(unsafe.wrapper, 'admin')
    await vi.waitFor(() => expect(unsafe.app.router.currentRoute.value.name).toBe('roster'))
  })

  it('shows the same API message for a wrong user or password and keeps the username', async () => {
    server.use(
      errorHandler('post', '/api/v1/auth/login', 'INVALID_CREDENTIALS', 401, {
        message: 'Nama pengguna atau kata sandi salah.',
      }),
    )
    const { wrapper } = await renderLogin()
    await submit(wrapper, 'tidak-ada')
    expect(await errorText(wrapper)).toContain('Nama pengguna atau kata sandi salah.')
    expect((wrapper.find('#login-username').element as HTMLInputElement).value).toBe('tidak-ada')
    await submit(wrapper, 'scheduler1', 'salah')
    expect(await errorText(wrapper)).toContain('Nama pengguna atau kata sandi salah.')
  })

  it('shows the API message for a locked account', async () => {
    server.use(
      errorHandler('post', '/api/v1/auth/login', 'ACCOUNT_LOCKED', 423, {
        message: 'Akun dikunci sementara. Coba lagi nanti.',
      }),
    )
    const { wrapper } = await renderLogin()
    await submit(wrapper)
    expect(await errorText(wrapper)).toContain('Akun dikunci sementara')
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined()
  })

  it('waits for Retry-After when rate limited', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    server.use(
      errorHandler('post', '/api/v1/auth/login', 'RATE_LIMITED', 429, {}, { 'Retry-After': '2' }),
    )
    const { wrapper } = await renderLogin()
    await submit(wrapper)
    expect(await errorText(wrapper)).toContain('Terlalu banyak percobaan. Coba lagi dalam 2 detik.')
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined()
    await vi.advanceTimersByTimeAsync(2100)
    await flushPromises()
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined()
    vi.useRealTimers()
  })

  it('maps validation details to the field', async () => {
    server.use(
      errorHandler('post', '/api/v1/auth/login', 'VALIDATION_FAILED', 400, {
        details: [{ field: 'username', issue: 'maksimal 60 karakter' }],
      }),
    )
    const { wrapper } = await renderLogin()
    await submit(wrapper)
    await vi.waitFor(() => expect(wrapper.find('#login-username-error').exists()).toBe(true))
    expect(wrapper.find('#login-username-error').text()).toBe('maksimal 60 karakter')
    expect(wrapper.find('#login-username').attributes('aria-invalid')).toBe('true')
  })

  it('offers a retry when the server cannot be reached', async () => {
    server.use(http.post(`${API}/api/v1/auth/login`, () => HttpResponse.error()))
    const { wrapper } = await renderLogin()
    await submit(wrapper)
    expect(await errorText(wrapper)).toContain('Tidak dapat menghubungi server.')
    expect(wrapper.findAll('button').some((b) => b.text() === 'Coba lagi')).toBe(true)
  })

  it('validates required fields without calling the API', async () => {
    const { wrapper } = await renderLogin()
    await submit(wrapper, '   ', '')
    await vi.waitFor(() => expect(wrapper.find('#login-username-error').exists()).toBe(true))
    expect(wrapper.find('#login-username-error').text()).toBe('Nama pengguna wajib diisi')
    expect(wrapper.find('#login-password-error').text()).toBe('Kata sandi wajib diisi')
  })

  it('disables the button while the request runs', async () => {
    server.use(
      http.post(`${API}/api/v1/auth/login`, async () => {
        await delay(50)
        return HttpResponse.json(makeTokens())
      }),
    )
    const { wrapper } = await renderLogin()
    await wrapper.find('#login-username').setValue('scheduler1')
    await wrapper.find('#login-password').setValue('rahasia')
    await wrapper.find('form').trigger('submit')
    await vi.waitFor(() =>
      expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined(),
    )
    expect(wrapper.find('button[type="submit"]').text()).toContain('Sedang masuk')
  })

  it('fills only the username from demo hints', async () => {
    const { wrapper } = await renderLogin('/login', { demoHints: true })
    const fill = wrapper.findAll('button').find((b) => b.text() === 'Isi ad-1001')
    await expectDefined(fill, 'tombol isi akun').trigger('click')
    expect((wrapper.find('#login-username').element as HTMLInputElement).value).toBe('ad-1001')
    expect((wrapper.find('#login-password').element as HTMLInputElement).value).toBe('')
  })

  it('focuses the username field and labels the inputs', async () => {
    const { wrapper } = await renderLogin()
    expect(document.activeElement).toBe(wrapper.find('#login-username').element)
    expect(wrapper.find('#login-username').attributes('autocomplete')).toBe('username')
    expect(wrapper.find('#login-password').attributes('autocomplete')).toBe('current-password')
    expect(wrapper.find('label[for="login-password"]').exists()).toBe(true)
  })
})
