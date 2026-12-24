import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { LeaveStatus } from '@/api/types'
import type { Actor, Role } from '@/shared/util/permissions'
import { mountWithApp } from '@/test/app'
import { bodyButton, clickBody, signedInApp, until } from '@/test/dom'
import { makeCrew, makeLeave, makeViolation, page, uuid } from '@/test/factories'
import { bodyText, input } from '@/test/forms'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import LeaveDetailPanel from './components/LeaveDetailPanel.vue'
import LeaveRequestDialog from './components/LeaveRequestDialog.vue'
import {
  canCancelLeave,
  canDecideLeave,
  periodIdForDate,
  REQUESTABLE_LEAVE_TYPES,
} from './model/leaveRules'
import LeaveInboxView from './views/LeaveInboxView.vue'
import MyLeaveView from './views/MyLeaveView.vue'

const ME = uuid(1)
const STATUSES: LeaveStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']
const ROLES: Role[] = ['ADMIN', 'SCHEDULER', 'CREW']

describe('leave rules', () => {
  it('lets only the requesting crew member cancel, and only while PENDING', () => {
    for (const status of STATUSES) {
      for (const role of ROLES) {
        for (const own of [true, false]) {
          const actor: Actor = { role, crewMemberId: ME }
          const leave = { status, crewMemberId: own ? ME : uuid(2) }
          const expected = role === 'CREW' && own && status === 'PENDING'
          expect(canCancelLeave(leave, actor), `${status} ${role} own=${own}`).toBe(expected)
        }
      }
    }
    expect(
      canCancelLeave({ status: 'PENDING', crewMemberId: ME }, { role: 'CREW', crewMemberId: null }),
    ).toBe(false)
  })

  it('lets only the scheduler decide, and only while PENDING', () => {
    for (const status of STATUSES) {
      for (const role of ROLES) {
        const expected = role === 'SCHEDULER' && status === 'PENDING'
        expect(canDecideLeave({ status, crewMemberId: ME }, { role, crewMemberId: null })).toBe(
          expected,
        )
      }
    }
  })

  it('never offers SICK to crew and finds the period of a date', () => {
    expect(REQUESTABLE_LEAVE_TYPES).not.toContain('SICK')
    const periods = [
      { id: 'jan', startDate: '2027-01-01', endDate: '2027-01-31' },
      { id: 'feb', startDate: '2027-02-01', endDate: '2027-02-28' },
    ]
    expect(periodIdForDate(periods, '2027-02-01')).toBe('feb')
    expect(periodIdForDate(periods, '2027-01-31')).toBe('jan')
    expect(periodIdForDate(periods, '2027-03-01')).toBeNull()
  })
})

describe('LeaveRequestDialog', () => {
  it('checks the dates on the client before sending', async () => {
    let calls = 0
    server.use(
      http.post(`${API}/api/v1/leave-requests`, () => {
        calls += 1
        return HttpResponse.json(makeLeave(1), { status: 201 })
      }),
    )
    const app = await signedInApp('CREW', { crewMemberId: ME })
    mountWithApp(LeaveRequestDialog, app, { props: { visible: true } })
    await flushPromises()
    input('leave-start', '2027-02-12')
    input('leave-end', '2027-02-10')
    await clickBody('Kirim pengajuan')
    await until(() => bodyText().includes('Tanggal selesai tidak boleh sebelum tanggal mulai.'))
    expect(calls).toBe(0)
  })

  it('shows the conflicting assignments as a warning after a successful request', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(`${API}/api/v1/leave-requests`, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          makeLeave(1, {
            conflicts: [
              {
                assignmentId: uuid(5001),
                pairingId: uuid(9101),
                pairingCode: 'P2702-014',
                position: 'CAPTAIN',
                spanStart: '2027-02-11T00:00:00Z',
                spanEnd: '2027-02-11T08:00:00Z',
              },
            ],
          }),
          { status: 201 },
        )
      }),
    )
    const app = await signedInApp('CREW', { crewMemberId: ME })
    mountWithApp(LeaveRequestDialog, app, { props: { visible: true } })
    await flushPromises()
    input('leave-start', '2027-02-10')
    input('leave-end', '2027-02-12')
    await clickBody('Kirim pengajuan')
    await until(() => document.body.querySelector('[data-testid="leave-conflict-result"]'))
    expect(bodies[0]).toEqual({
      type: 'ANNUAL_LEAVE',
      startDate: '2027-02-10',
      endDate: '2027-02-12',
    })
    expect(bodyText()).toContain('bertabrakan dengan penugasan berikut')
    expect(bodyText()).toContain('P2702-014')
    expect(bodyText()).toContain('Kapten')
  })
})

describe('MyLeaveView', () => {
  it('lists own requests and cancels a pending one after confirmation', async () => {
    const leaves = [
      makeLeave(1),
      makeLeave(2, { status: 'REJECTED', decisionNote: 'Kru pengganti tidak tersedia' }),
    ]
    const cancelled: string[] = []
    server.use(
      http.get(`${API}/api/v1/leave-requests`, () => HttpResponse.json(page(leaves))),
      http.post(`${API}/api/v1/leave-requests/:id/cancel`, ({ params }) => {
        cancelled.push(String(params.id))
        return HttpResponse.json({ ...leaves[0], status: 'CANCELLED' })
      }),
    )
    const app = await signedInApp('CREW', { crewMemberId: ME })
    await app.router.push('/me/leave')
    const wrapper = mountWithApp(MyLeaveView, app)
    await until(() => wrapper.findAll('tbody tr').length === 2)
    const [pending, rejected] = wrapper.findAll('tbody tr')
    expect(pending?.text()).toContain('Batalkan')
    expect(rejected?.text()).not.toContain('Batalkan')
    expect(rejected?.text()).toContain('Kru pengganti tidak tersedia')
    await pending?.find('button').trigger('click')
    await flushPromises()
    await clickBody('Batalkan pengajuan')
    await until(() => cancelled.length === 1)
    expect(cancelled[0]).toBe(makeLeave(1).id)
  })
})

describe('LeaveInboxView', () => {
  it('asks for pending requests, oldest first, and shows crew names', async () => {
    const queries: URLSearchParams[] = []
    server.use(
      http.get(`${API}/api/v1/leave-requests`, ({ request }) => {
        queries.push(new URL(request.url).searchParams)
        return HttpResponse.json(page([makeLeave(1)]))
      }),
      http.get(`${API}/api/v1/crew-members`, () =>
        HttpResponse.json(page([makeCrew(1, { fullName: 'Rina Kusuma' })])),
      ),
    )
    const app = await signedInApp('SCHEDULER')
    await app.router.push('/leave')
    const wrapper = mountWithApp(LeaveInboxView, app)
    await until(() => wrapper.text().includes('AD-1001 Rina Kusuma'))
    expect(queries[0]?.get('status')).toBe('PENDING')
    expect(queries[0]?.get('sort')).toBe('createdAt,asc')
  })
})

describe('LeaveDetailPanel', () => {
  function serveDetail(leave = makeLeave(1)) {
    server.use(http.get(`${API}/api/v1/leave-requests/:id`, () => HttpResponse.json(leave)))
  }

  it('requires a reason before rejecting and sends it as the note', async () => {
    serveDetail()
    const notes: unknown[] = []
    server.use(
      http.post(`${API}/api/v1/leave-requests/:id/reject`, async ({ request }) => {
        notes.push(await request.json())
        return HttpResponse.json(makeLeave(1, { status: 'REJECTED' }))
      }),
    )
    const app = await signedInApp('SCHEDULER')
    mountWithApp(LeaveDetailPanel, app, {
      props: { leaveId: makeLeave(1).id ?? '', crewLabel: 'AD-1001 Kru 1' },
    })
    await until(() => bodyButton('Tolak'))
    await clickBody('Tolak')
    const dialogTolak = [...document.body.querySelectorAll('button')].filter(
      (b) => b.textContent?.trim() === 'Tolak',
    )
    dialogTolak.at(-1)?.click()
    await flushPromises()
    expect(bodyText()).toContain('Alasan minimal 1 karakter.')
    expect(notes).toHaveLength(0)
    input('reason-input', 'Kru pengganti tidak tersedia')
    dialogTolak.at(-1)?.click()
    await until(() => notes.length === 1)
    expect(notes[0]).toEqual({ note: 'Kru pengganti tidak tersedia' })
  })

  it('shows LEAVE_CONFLICTS_WITH_ASSIGNMENTS violations as sent, with the hint', async () => {
    serveDetail()
    server.use(
      http.post(`${API}/api/v1/leave-requests/:id/approve`, () =>
        errorResponse('LEAVE_CONFLICTS_WITH_ASSIGNMENTS', 422, {
          message: 'Cuti bertabrakan dengan 1 penugasan.',
          violations: [makeViolation({ message: 'Bertabrakan dengan pairing P2702-014.' })],
        }),
      ),
    )
    const app = await signedInApp('SCHEDULER')
    mountWithApp(LeaveDetailPanel, app, {
      props: { leaveId: makeLeave(1).id ?? '', crewLabel: 'AD-1001 Kru 1' },
    })
    await until(() => bodyButton('Setujui'))
    await clickBody('Setujui')
    await until(() => bodyText().includes('Cuti bertabrakan dengan 1 penugasan.'))
    expect(bodyText()).toContain('Bertabrakan dengan pairing P2702-014.')
    expect(bodyText()).toContain('Ganti atau hapus penugasan tersebut, lalu setujui ulang.')
  })
})
