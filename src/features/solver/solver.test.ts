import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { SolverRunResponse, SolverSuggestion } from '@/api/types'
import { mountShared, mountWithApp } from '@/test/app'
import { bodyButton, clickBody, signedInApp, until } from '@/test/dom'
import {
  makeCrew,
  makePeriod,
  makeRun,
  makeViolation,
  page,
  PERIOD_ID,
  uuid,
} from '@/test/factories'
import { bodyText } from '@/test/forms'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import SolverStatusPanel from './components/SolverStatusPanel.vue'
import {
  activeRunOf,
  countSeverity,
  normalizeSolverForm,
  POLL_FAST_MS,
  POLL_SLOW_MS,
  SLOWDOWN_AFTER_MS,
  solverOutcome,
  solverPollInterval,
  violationsForSuggestion,
} from './model/solverModel'
import SolverView from './views/SolverView.vue'

const PAIRING_A = uuid(9101)
const PAIRING_B = uuid(9102)

function suggestion(n: number, overrides: Partial<SolverSuggestion> = {}): SolverSuggestion {
  return {
    id: uuid(7000 + n),
    pairingId: PAIRING_A,
    pairingCode: `P2701-${String(n).padStart(3, '0')}`,
    crewMemberId: uuid(1),
    position: 'CAPTAIN',
    slotNo: 1,
    ...overrides,
  }
}

describe('solver model', () => {
  it('polls every 2 s while active, slows to 5 s after 5 minutes, and stops when done', () => {
    expect(solverPollInterval('QUEUED', 0)).toBe(POLL_FAST_MS)
    expect(solverPollInterval('RUNNING', SLOWDOWN_AFTER_MS - 1)).toBe(POLL_FAST_MS)
    expect(solverPollInterval('RUNNING', SLOWDOWN_AFTER_MS)).toBe(POLL_SLOW_MS)
    for (const status of ['SUCCEEDED', 'INFEASIBLE', 'TIMEOUT', 'FAILED', 'CANCELLED'] as const) {
      expect(solverPollInterval(status, 0)).toBe(false)
    }
    expect(solverPollInterval(undefined, 0)).toBe(false)
  })

  it('describes every final status', () => {
    expect(solverOutcome(makeRun(1, { status: 'RUNNING' }))).toBeNull()
    expect(solverOutcome(makeRun(1, { status: 'SUCCEEDED', suggestionCount: 3 }))).toMatchObject({
      titleKey: 'solver.outcome.succeeded',
      hasSuggestions: true,
    })
    expect(solverOutcome(makeRun(1, { status: 'SUCCEEDED', suggestionCount: 0 }))).toMatchObject({
      titleKey: 'solver.outcome.succeededEmpty',
      hasSuggestions: false,
    })
    expect(
      solverOutcome(makeRun(1, { status: 'INFEASIBLE', errorMessage: 'Kapten kurang 2 orang' })),
    ).toMatchObject({
      tone: 'warn',
      hintKey: 'solver.outcome.infeasibleHint',
      apiMessage: 'Kapten kurang 2 orang',
    })
    expect(solverOutcome(makeRun(1, { status: 'TIMEOUT', suggestionCount: 4 }))).toMatchObject({
      titleKey: 'solver.outcome.timeout',
      hasSuggestions: true,
    })
    expect(
      solverOutcome(makeRun(1, { status: 'FAILED', errorMessage: 'WORKER_LOST' })),
    ).toMatchObject({ titleKey: 'solver.outcome.workerLost', apiMessage: null })
    expect(
      solverOutcome(makeRun(1, { status: 'FAILED', errorMessage: 'OR-Tools galat' })),
    ).toMatchObject({ titleKey: 'solver.outcome.failed', apiMessage: 'OR-Tools galat' })
    expect(solverOutcome(makeRun(1, { status: 'CANCELLED' }))?.titleKey).toBe(
      'solver.outcome.cancelled',
    )
  })

  it('normalizes the form to the contract ranges', () => {
    expect(
      normalizeSolverForm({ timeLimitSeconds: 999, lockExisting: false, fairness: 42 }),
    ).toEqual({ timeLimitSeconds: 300, lockExisting: false, weights: { fairness: 10 } })
    expect(
      normalizeSolverForm({ timeLimitSeconds: null, lockExisting: true, fairness: -3 }),
    ).toEqual({ timeLimitSeconds: 60, lockExisting: true, weights: { fairness: 0 } })
    expect(
      normalizeSolverForm({ timeLimitSeconds: 0.4, lockExisting: true, fairness: 4.6 }),
    ).toEqual({ timeLimitSeconds: 1, lockExisting: true, weights: { fairness: 5 } })
  })

  it('matches run violations to a suggestion by crew and pairing', () => {
    const s = suggestion(1)
    const onPairing = makeViolation({ crew: { id: uuid(1) }, pairingIds: [PAIRING_A] })
    const cumulative = makeViolation({ crew: { id: uuid(1) }, pairingIds: [], severity: 'WARNING' })
    const otherPairing = makeViolation({ crew: { id: uuid(1) }, pairingIds: [PAIRING_B] })
    const otherCrew = makeViolation({ crew: { id: uuid(2) }, pairingIds: [PAIRING_A] })
    const pairingOnly = makeViolation({ crew: undefined, pairingIds: [PAIRING_A] })
    const matched = violationsForSuggestion(s, [
      onPairing,
      cumulative,
      otherPairing,
      otherCrew,
      pairingOnly,
    ])
    expect(matched).toEqual([onPairing, cumulative, pairingOnly])
    expect(countSeverity(matched)).toEqual({ errors: 2, warnings: 1 })
  })

  it('finds the active run in the history', () => {
    const runs = [makeRun(2, { status: 'RUNNING' }), makeRun(1, { status: 'SUCCEEDED' })]
    expect(activeRunOf(runs)?.id).toBe(makeRun(2).id)
    expect(activeRunOf([makeRun(1, { status: 'FAILED' })])).toBeNull()
  })
})

describe('SolverStatusPanel', () => {
  it.each([
    [
      { status: 'INFEASIBLE', errorMessage: 'Kapten kurang 2 orang' },
      'Tidak ada solusi yang memenuhi semua aturan.',
    ],
    [{ status: 'TIMEOUT', suggestionCount: 3 }, 'Waktu habis.'],
    [
      { status: 'FAILED', errorMessage: 'WORKER_LOST' },
      'Proses solver terhenti, coba jalankan ulang.',
    ],
    [{ status: 'CANCELLED' }, 'Run dibatalkan.'],
  ] as const)('shows the outcome of %o', (overrides, text) => {
    const wrapper = mountShared(SolverStatusPanel, {
      props: {
        run: makeRun(1, {
          ...(overrides as Partial<SolverRunResponse>),
          startedAt: '2027-01-10T02:00:00Z',
          finishedAt: '2027-01-10T02:01:00Z',
          stats: { unfillablePairings: [{ pairingId: uuid(1), code: 'T7' }] },
        }),
      },
    })
    expect(wrapper.find('[data-testid="solver-outcome"]').text()).toContain(text)
    if ('errorMessage' in overrides && overrides.errorMessage !== 'WORKER_LOST')
      expect(wrapper.text()).toContain(overrides.errorMessage)
    expect(wrapper.text()).toContain('1 pairing tidak dapat diisi')
    expect(wrapper.text()).toContain('T7')
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(false)
  })
})

interface SolverServer {
  runGets: number
  starts: { key: string | null; body: unknown }[]
  accepts: unknown[]
}

/** Server solver: run berpindah status menurut urutan, satu langkah per GET. */
function serveSolver(options: {
  history?: SolverRunResponse[]
  sequence?: SolverRunResponse['status'][]
  startError?: boolean
  periodStatus?: 'DRAFT' | 'PUBLISHED'
}): SolverServer {
  const state: SolverServer = { runGets: 0, starts: [], accepts: [] }
  const runId = makeRun(1).id ?? ''
  const sequence = options.sequence ?? ['QUEUED', 'RUNNING', 'SUCCEEDED']
  const current = (): SolverRunResponse => {
    const status = sequence[Math.min(state.runGets, sequence.length - 1)]
    const done = status === 'SUCCEEDED'
    return makeRun(1, {
      status,
      version: state.runGets,
      startedAt: status === 'QUEUED' ? null : '2027-01-10T02:00:00Z',
      finishedAt: done ? '2027-01-10T02:00:30Z' : null,
      suggestionCount: done ? 25 : 0,
    })
  }
  let history = options.history ?? []
  server.use(
    http.get(`${API}/api/v1/roster-periods/:id`, () =>
      HttpResponse.json(makePeriod({ status: options.periodStatus ?? 'DRAFT' })),
    ),
    http.get(`${API}/api/v1/roster-periods/:id/solver-runs`, () => HttpResponse.json(history)),
    http.post(`${API}/api/v1/roster-periods/:id/solver-runs`, async ({ request }) => {
      state.starts.push({ key: request.headers.get('Idempotency-Key'), body: await request.json() })
      if (options.startError) {
        history = [makeRun(1, { status: 'RUNNING', startedAt: '2027-01-10T02:00:00Z' })]
        return errorResponse('SOLVER_RUN_ACTIVE', 409)
      }
      history = [current()]
      return HttpResponse.json(makeRun(1), { status: 202 })
    }),
    http.get(`${API}/api/v1/solver-runs/:id`, () => {
      const run = current()
      state.runGets += 1
      return HttpResponse.json(run)
    }),
    http.get(`${API}/api/v1/solver-runs/:id/suggestions`, () =>
      HttpResponse.json({
        suggestions: Array.from({ length: 25 }, (_, i) => suggestion(i + 1)),
        violations: [makeViolation({ crew: { id: uuid(1) }, pairingIds: [PAIRING_A] })],
      }),
    ),
    http.post(`${API}/api/v1/solver-runs/:id/accept`, async ({ request }) => {
      state.accepts.push(await request.json())
      return HttpResponse.json({
        created: Array.from({ length: 24 }, (_, i) => ({
          suggestionId: uuid(7000 + i + 1),
          assignmentId: uuid(8000 + i),
        })),
        rejected: [
          {
            suggestionId: uuid(7025),
            code: 'RULE_ERROR',
            violations: [makeViolation({ message: 'Istirahat minimum tidak terpenuhi.' })],
          },
        ],
        removedAssignmentIds: [],
      })
    }),
    http.get(`${API}/api/v1/crew-members`, () =>
      HttpResponse.json(page([makeCrew(1, { fullName: 'Rina Kusuma' })])),
    ),
  )
  void runId
  return state
}

async function openSolver() {
  const app = await signedInApp('SCHEDULER')
  await app.router.push(`/periods/${PERIOD_ID}/solver`)
  return mountWithApp(SolverView, app, { props: { periodId: PERIOD_ID } })
}

describe('SolverView', () => {
  it('starts a run, polls QUEUED, RUNNING, SUCCEEDED, then stops polling', async () => {
    const state = serveSolver({})
    const wrapper = await openSolver()
    await until(() => wrapper.text().includes('Belum ada run'))
    await clickBody('Jalankan solver')
    await until(() => state.starts.length === 1)
    expect(state.starts[0]?.key).toMatch(/[0-9a-f-]{36}/)
    expect(state.starts[0]?.body).toEqual({
      timeLimitSeconds: 60,
      lockExisting: true,
      weights: { fairness: 5 },
    })
    await until(() => wrapper.text().includes('Antre'))
    expect(bodyButton('Jalankan solver')?.disabled).toBe(true)
    await until(() => wrapper.text().includes('Berjalan'), 5_000)
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(true)
    await until(() => wrapper.text().includes('Solver selesai'), 5_000)
    const gets = state.runGets
    await new Promise((resolve) => setTimeout(resolve, 2_500))
    expect(state.runGets).toBe(gets)
    expect(wrapper.find('[data-testid="solver-banner"]').text()).toBe(
      'Usulan belum diterapkan ke roster.',
    )
  }, 20_000)

  it('shows the active run on SOLVER_RUN_ACTIVE and disables the form', async () => {
    serveSolver({ startError: true, sequence: ['RUNNING'] })
    const wrapper = await openSolver()
    await until(() => bodyButton('Jalankan solver'))
    await clickBody('Jalankan solver')
    await until(() => wrapper.text().includes('Sudah ada run yang berjalan'))
    await until(() => wrapper.text().includes('Berjalan'))
    expect(bodyButton('Jalankan solver')?.disabled).toBe(true)
  })

  it('pages suggestions on the client, accepts all, and summarizes applied and rejected', async () => {
    const state = serveSolver({
      history: [makeRun(1, { status: 'SUCCEEDED' })],
      sequence: ['SUCCEEDED'],
    })
    const wrapper = await openSolver()
    await until(() => wrapper.find('[data-testid="solver-suggestions"]').exists())
    await until(() => wrapper.findAll('[data-testid="solver-suggestions"] tbody tr').length > 0)
    expect(wrapper.text()).toContain('AD-1001 Rina Kusuma')
    expect(wrapper.text()).toContain('1 galat')
    // 25 usulan, 20 per halaman.
    expect(wrapper.findAll('[data-testid="solver-suggestions"] tbody tr')).toHaveLength(20)
    await clickBody('Terima semua')
    expect(bodyText()).toContain('25 usulan akan diterapkan ke roster.')
    const confirm = [...document.body.querySelectorAll('button')].filter(
      (b) => b.textContent?.trim() === 'Terima semua',
    )
    confirm.at(-1)?.click()
    await until(() => state.accepts.length === 1)
    expect(state.accepts[0]).toEqual({ mode: 'ALL' })
    await until(() => bodyText().includes('Diterapkan 24, ditolak 1'))
    expect(bodyText()).toContain('Melanggar aturan pada data terkini.')
    expect(bodyText()).toContain('Istirahat minimum tidak terpenuhi.')
    expect(wrapper.find('[data-testid="solver-banner"]').exists()).toBe(false)
  })

  it('disables accepting when the period is no longer a draft', async () => {
    serveSolver({
      history: [makeRun(1, { status: 'SUCCEEDED' })],
      sequence: ['SUCCEEDED'],
      periodStatus: 'PUBLISHED',
    })
    const wrapper = await openSolver()
    await until(() => wrapper.findAll('[data-testid="solver-suggestions"] tbody tr').length > 0)
    await flushPromises()
    expect(wrapper.text()).toContain('tidak lagi berstatus draf')
    expect(bodyButton('Terima semua')?.disabled).toBe(true)
    expect(bodyButton('Jalankan solver')?.disabled).toBe(true)
  })
})
