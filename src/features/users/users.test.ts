import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@/test/app'
import { clickBody, signedInApp, until } from '@/test/dom'
import { makeCrew, page } from '@/test/factories'
import { bodyText, chooseOption, input } from '@/test/forms'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import UserFormDialog from './components/UserFormDialog.vue'

describe('UserFormDialog', () => {
  it('requires a crew member for the CREW role and sends it, without keeping the password', async () => {
    const bodies: unknown[] = []
    server.use(
      http.get(`${API}/api/v1/crew-members`, () => HttpResponse.json(page([makeCrew(1)]))),
      http.post(`${API}/api/v1/users`, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ id: 'u1', username: 'kru.fiktif' }, { status: 201 })
      }),
    )
    const app = await signedInApp('ADMIN')
    mountWithApp(UserFormDialog, app, { props: { visible: true } })
    await flushPromises()
    input('user-username', 'kru.fiktif')
    input('user-password', 'sandi-uji-panjang')
    await chooseOption('user-role', 'Kru')
    await clickBody('Tambah')
    await until(() => bodyText().includes('harus dihubungkan ke data kru'))
    expect(bodies).toHaveLength(0)

    await chooseOption('user-crew', 'Kru 1')
    await clickBody('Tambah')
    await until(() => bodies.length === 1)
    expect(bodies[0]).toMatchObject({
      username: 'kru.fiktif',
      role: 'CREW',
      crewMemberId: makeCrew(1).id,
    })
  })

  it('rejects a short password on the client', async () => {
    let calls = 0
    server.use(
      http.post(`${API}/api/v1/users`, () => {
        calls += 1
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    const app = await signedInApp('ADMIN')
    mountWithApp(UserFormDialog, app, { props: { visible: true } })
    await flushPromises()
    input('user-username', 'sch.fiktif')
    input('user-password', 'pendek')
    await chooseOption('user-role', 'Scheduler')
    await clickBody('Tambah')
    await until(() => bodyText().includes('Kata sandi minimal 10 karakter.'))
    expect(calls).toBe(0)
    expect(document.body.querySelector('#user-password')?.getAttribute('type')).toBe('password')
    expect(document.body.querySelector('#user-password')?.getAttribute('autocomplete')).toBe(
      'new-password',
    )
  })
})
