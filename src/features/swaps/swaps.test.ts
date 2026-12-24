import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { SwapStatus } from '@/api/types'
import { setClockForTests } from '@/shared/util/clock'
import type { Actor, Role } from '@/shared/util/permissions'
import { mountShared, mountWithApp } from '@/test/app'
import { bodyButton, clickBody, signedInApp, until } from '@/test/dom'
import { makeSwap, makeViolation, page, uuid } from '@/test/factories'
import { bodyText, chooseOption, input } from '@/test/forms'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import SwapDetailPanel from './components/SwapDetailPanel.vue'
import SwapRequestDialog from './components/SwapRequestDialog.vue'
import SwapSteps from './components/SwapSteps.vue'
import {
  canAcceptSwap,
  canApproveSwap,
  canCancelSwap,
  canDeclineSwap,
  expiryCountdown,
  snapshotViolations,
  swapDirection,
  swapSteps,
} from './model/swapRules'
import MySwapsView from './views/MySwapsView.vue'

const REQUESTER = uuid(1)
const TARGET = uuid(2)
const OTHER = uuid(3)
const STATUSES: SwapStatus[] = [
  'PENDING_PEER',
  'PENDING_SCHEDULER',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
  'EXPIRED',
]
const ROLES: Role[] = ['ADMIN', 'SCHEDULER', 'CREW']

describe('swap rules', () => {
  it('covers every status, role and party', () => {
    for (const status of STATUSES) {
      const swap = makeSwap(1, { status })
      for (const role of ROLES) {
        for (const me of [REQUESTER, TARGET, OTHER]) {
          const actor: Actor = { role, crewMemberId: me }
          const crew = role === 'CREW'
          const label = `${status} ${role} ${me}`
          const open = status === 'PENDING_PEER' || status === 'PENDING_SCHEDULER'
          expect(canAcceptSwap(swap, actor), label).toBe(
            crew && me === TARGET && status === 'PENDING_PEER',
          )
          expect(canDeclineSwap(swap, actor), label).toBe(canAcceptSwap(swap, actor))
          expect(canCancelSwap(swap, actor), label).toBe(crew && me === REQUESTER && open)
          expect(canApproveSwap(swap, actor), label).toBe(
            role === 'SCHEDULER' && status === 'PENDING_SCHEDULER',
          )
        }
      }
    }
  })

  it('tells incoming from outgoing', () => {
    const swap = makeSwap(1)
    expect(swapDirection(swap, { role: 'CREW', crewMemberId: TARGET })).toBe('incoming')
    expect(swapDirection(swap, { role: 'CREW', crewMemberId: REQUESTER })).toBe('outgoing')
  })

  it('marks the active step for each status', () => {
    const active = (status: SwapStatus) => swapSteps(status).map((s) => s.state)
    expect(active('PENDING_PEER')).toEqual(['active', 'todo', 'todo'])
    expect(active('PENDING_SCHEDULER')).toEqual(['done', 'active', 'todo'])
    expect(active('APPROVED')).toEqual(['done', 'done', 'done'])
    expect(active('REJECTED')).toEqual(['done', 'done', 'failed'])
  })

  it('counts down to expiry in days, hours, or less than an hour', () => {
    setClockForTests(() => new Date('2027-02-01T00:00:00Z'))
    expect(expiryCountdown('2027-02-03T06:00:00Z')).toEqual({ key: 'swaps.expiresInDays', n: 2 })
    expect(expiryCountdown('2027-02-01T05:30:00Z')).toEqual({ key: 'swaps.expiresInHours', n: 5 })
    expect(expiryCountdown('2027-02-01T00:20:00Z')).toEqual({ key: 'swaps.expiresSoon', n: 0 })
    expect(expiryCountdown(null)).toBeNull()
  })

  it('reads violations from the validation snapshot and ignores other shapes', () => {
    const violation = makeViolation()
    expect(snapshotViolations({ atRequest: { violations: [violation] } })).toEqual([violation])
    expect(snapshotViolations({ atRequest: { violations: [{ bogus: 1 }] } })).toEqual([])
    expect(snapshotViolations(null)).toEqual([])
    expect(snapshotViolations({ atDecision: { violations: [violation] } }, 'atDecision')).toEqual([
      violation,
    ])
  })
})

describe('SwapSteps', () => {
  it('highlights the active step', () => {
    const wrapper = mountShared(SwapSteps, { props: { status: 'PENDING_SCHEDULER' } })
    const steps = wrapper.findAll('li')
    expect(steps.map((s) => s.attributes('data-state'))).toEqual(['done', 'active', 'todo'])
    expect(steps[1]?.attributes('aria-current')).toBe('step')
    expect(steps[1]?.text()).toContain('Scheduler')
  })
})

describe('MySwapsView', () => {
  it('splits requests into incoming and outgoing and accepts an incoming one', async () => {
    const incoming = makeSwap(1)
    const outgoing = makeSwap(2, {
      requester: { crewMemberId: TARGET, employeeNo: 'AD-1002', fullName: 'Kru 2' },
      requesterCrewMemberId: TARGET,
      target: { crewMemberId: OTHER, employeeNo: 'AD-1003', fullName: 'Kru 3' },
      targetCrewMemberId: OTHER,
      status: 'REJECTED',
      decisionNote: 'Rekan sudah ada acara',
    })
    const accepted: (string | null)[] = []
    server.use(
      http.get(`${API}/api/v1/swap-requests`, () => HttpResponse.json(page([incoming, outgoing]))),
      http.post(`${API}/api/v1/swap-requests/:id/accept`, ({ request }) => {
        accepted.push(request.headers.get('If-Match'))
        return HttpResponse.json({ ...incoming, status: 'PENDING_SCHEDULER', version: 1 })
      }),
    )
    const app = await signedInApp('CREW', { crewMemberId: TARGET })
    await app.router.push('/me/swaps')
    const wrapper = mountWithApp(MySwapsView, app)
    await until(() => wrapper.text().includes('Masuk (1)'))
    expect(wrapper.text()).toContain('Keluar (1)')
    const card = wrapper.find('[data-testid="swap-card"]')
    expect(card.text()).toContain('Dari AD-1001 Kru 1')
    // Saya target: saya melepas penugasan balik dan menerima penugasan pengaju.
    expect(card.text()).toMatch(/Anda lepas\s*P2702-002/)
    expect(card.text()).toMatch(/Anda terima\s*P2702-001/)
    expect(card.text()).not.toContain('Batalkan')
    await clickBody('Terima')
    await until(() => accepted.length === 1)
    expect(accepted[0]).toBe('"0"')

    await app.router.replace({ query: { tab: 'outgoing' } })
    await until(() => wrapper.text().includes('Kepada AD-1003 Kru 3'))
    expect(wrapper.text()).toContain('Catatan: Rekan sudah ada acara')
  })
})

describe('SwapRequestDialog', () => {
  const source = {
    assignmentId: uuid(5001),
    pairingCode: 'P2702-001',
    position: 'CAPTAIN' as const,
    report: '2027-02-05T00:00:00Z',
  }

  function serveOptions(minNoticeOk = true) {
    server.use(
      http.get(`${API}/api/v1/me/swap-options`, () =>
        HttpResponse.json({
          assignmentId: source.assignmentId,
          position: 'CAPTAIN',
          minNoticeOk,
          candidates: minNoticeOk
            ? [
                {
                  crewMemberId: TARGET,
                  employeeNo: 'AD-1002',
                  fullName: 'Kru 2',
                  assignments: [
                    {
                      assignmentId: uuid(5002),
                      pairingId: uuid(9102),
                      pairingCode: 'P2702-002',
                      spanStart: '2027-02-07T00:00:00Z',
                      spanEnd: '2027-02-07T08:00:00Z',
                    },
                  ],
                },
              ]
            : [],
        }),
      ),
    )
  }

  it('stops at step two when the departure is too close', async () => {
    serveOptions(false)
    const app = await signedInApp('CREW', { crewMemberId: REQUESTER })
    mountWithApp(SwapRequestDialog, app, { props: { visible: true, source } })
    await flushPromises()
    expect(bodyText()).toContain('P2702-001')
    await clickBody('Lanjut')
    await until(() => bodyText().includes('terlalu dekat untuk ditukar'))
    expect(bodyButton('Lanjut')?.disabled).toBe(true)
  })

  it('sends the swap with an Idempotency-Key and keeps the dialog open on SWAP_ILLEGAL', async () => {
    serveOptions(true)
    const sent: { key: string | null; body: unknown }[] = []
    server.use(
      http.post(`${API}/api/v1/swap-requests`, async ({ request }) => {
        sent.push({ key: request.headers.get('Idempotency-Key'), body: await request.json() })
        return errorResponse('SWAP_ILLEGAL', 422, {
          message: 'Tukar ini melanggar aturan.',
          violations: [makeViolation({ message: 'Jam terbang 7 hari AD-1002 melewati batas.' })],
        })
      }),
    )
    const app = await signedInApp('CREW', { crewMemberId: REQUESTER })
    mountWithApp(SwapRequestDialog, app, { props: { visible: true, source } })
    await flushPromises()
    await clickBody('Lanjut')
    await until(() => document.body.querySelector('#swap-peer'))
    await chooseOption('swap-peer', 'AD-1002 Kru 2')
    await until(() => bodyText().includes('Penugasan rekan yang Anda ambil'))
    const counter = document.body.querySelector<HTMLInputElement>(
      `input[name="swap-counter"][value="${uuid(5002)}"]`,
    )
    counter?.click()
    await flushPromises()
    await clickBody('Lanjut')
    input('swap-reason', 'Ada acara keluarga')
    await clickBody('Kirim permintaan')
    await until(() => document.body.querySelector('[data-testid="swap-illegal"]'))
    expect(bodyText()).toContain('Jam terbang 7 hari AD-1002 melewati batas.')
    expect(sent[0]?.key).toMatch(/[0-9a-f-]{36}/)
    expect(sent[0]?.body).toEqual({
      requesterAssignmentId: uuid(5001),
      targetCrewMemberId: TARGET,
      counterAssignmentId: uuid(5002),
      reason: 'Ada acara keluarga',
    })
    expect(bodyButton('Kirim permintaan')).toBeDefined()
  })
})

describe('SwapDetailPanel', () => {
  it('shows both assignments and the snapshot, and shows SWAP_ILLEGAL on approve', async () => {
    const swap = makeSwap(1, {
      status: 'PENDING_SCHEDULER',
      version: 2,
      validationSnapshot: {
        atRequest: {
          errors: 0,
          warnings: 1,
          violations: [
            makeViolation({ severity: 'WARNING', message: 'Istirahat AD-1002 mendekati batas.' }),
          ],
        },
      },
    })
    const ifMatch: (string | null)[] = []
    server.use(
      http.get(`${API}/api/v1/swap-requests/:id`, () => HttpResponse.json(swap)),
      http.post(`${API}/api/v1/swap-requests/:id/approve`, ({ request }) => {
        ifMatch.push(request.headers.get('If-Match'))
        return errorResponse('SWAP_ILLEGAL', 422, {
          message: 'Tukar tidak lagi sah.',
          violations: [makeViolation({ message: 'Jam terbang 28 hari terlampaui.' })],
        })
      }),
    )
    const app = await signedInApp('SCHEDULER')
    mountWithApp(SwapDetailPanel, app, { props: { swapId: swap.id ?? '' } })
    await until(() => bodyText().includes('Istirahat AD-1002 mendekati batas.'))
    expect(bodyText()).toContain('P2702-001')
    expect(bodyText()).toContain('P2702-002')
    await clickBody('Setujui')
    const confirm = [...document.body.querySelectorAll('button')].filter(
      (b) => b.textContent?.trim() === 'Setujui',
    )
    confirm.at(-1)?.click()
    await until(() => bodyText().includes('Jam terbang 28 hari terlampaui.'))
    expect(ifMatch[0]).toBe('"2"')
    expect(bodyText()).toContain('Tukar tidak lagi sah.')
  })
})
