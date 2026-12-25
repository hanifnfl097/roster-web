import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@/test/app'
import { bodyButton, clickBody, signedInApp, until } from '@/test/dom'
import { page, PERIOD_ID, uuid } from '@/test/factories'
import { bodyText } from '@/test/forms'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import AuditView from './views/AuditView.vue'

const EVENT = {
  id: uuid(31),
  occurredAt: '2027-01-05T02:00:00Z',
  actorUsername: 'scheduler1',
  action: 'ASSIGNMENT_UPDATED',
  entityType: 'ASSIGNMENT',
  entityId: uuid(32),
  rosterPeriodId: PERIOD_ID,
  after: { changeReason: 'Kru sakit mendadak' },
}
const CREW_EVENT = {
  id: uuid(33),
  occurredAt: '2027-01-04T02:00:00Z',
  actorUsername: 'admin',
  action: 'CREW_UPDATED',
  entityType: 'CREW_MEMBER',
  entityId: uuid(1),
}

function serve() {
  const queries: URLSearchParams[] = []
  server.use(
    http.get(`${API}/api/v1/audit-events`, ({ request }) => {
      queries.push(new URL(request.url).searchParams)
      return HttpResponse.json(page([EVENT, CREW_EVENT]))
    }),
    http.get(`${API}/api/v1/audit-events/:id`, () =>
      HttpResponse.json({
        ...EVENT,
        before: { crewMemberId: 'lama', position: 'CAPTAIN' },
        after: { crewMemberId: 'baru', position: 'CAPTAIN', changeReason: 'Kru sakit mendadak' },
        requestId: 'req-77',
      }),
    ),
  )
  return queries
}

describe('AuditView', () => {
  it('sends the URL filters and shows time, actor, action, object and reason', async () => {
    const queries = serve()
    const app = await signedInApp('SCHEDULER')
    await app.router.push('/audit?action=CREW_UPDATED&from=2027-01-05&to=2027-01-05&actor=admin')
    const wrapper = mountWithApp(AuditView, app)
    await until(() => bodyText().includes('Kru sakit mendadak'))
    const q = queries.at(-1)
    expect(q?.get('action')).toBe('CREW_UPDATED')
    expect(q?.get('actor')).toBe('admin')
    expect(q?.get('from')).toBe('2027-01-04T17:00:00Z')
    expect(q?.get('to')).toBe('2027-01-05T16:59:59Z')
    expect(q?.has('sort')).toBe(false)
    expect(bodyText()).toContain('Penugasan diubah')
    expect(bodyText()).toContain('scheduler1')
    const link = wrapper.find('a[href*="/crew/"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toBe('Kru')
  })

  it('sorts oldest first from the URL and ignores an unknown order', async () => {
    const queries = serve()
    const app = await signedInApp('SCHEDULER')
    await app.router.push('/audit?order=oldest')
    mountWithApp(AuditView, app)
    await until(() => queries.length > 0)
    expect(queries.at(-1)?.get('sort')).toBe('occurredAt,asc')
    expect(bodyText()).toContain('Terlama dulu')

    await app.router.push('/audit?order=sideways')
    await until(() => queries.at(-1)?.has('sort') === false)
    expect(bodyText()).toContain('Terbaru dulu')
  })

  it('opens a row to show before and after with the changed keys marked', async () => {
    serve()
    const app = await signedInApp('ADMIN')
    await app.router.push('/audit')
    mountWithApp(AuditView, app)
    await until(() => bodyText().includes('Penugasan diubah'))
    await clickBody('Buka rincian Penugasan diubah')
    await until(() => document.body.querySelector('[data-testid="audit-detail"] table'))
    const rows = [...document.body.querySelectorAll('[data-testid="audit-detail"] tbody tr')]
    const changed = rows.find((r) => r.textContent?.includes('crewMemberId'))
    expect(changed?.className).toContain('changed')
    expect(changed?.textContent).toContain('lama')
    expect(changed?.textContent).toContain('baru')
    expect(rows.find((r) => r.textContent?.includes('position'))?.className).not.toContain(
      'changed',
    )
    expect(bodyText()).toContain('req-77')
    expect(bodyButton(/hapus/i)).toBeUndefined()
  })
})
