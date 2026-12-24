import type {
  SolverRunRequest,
  SolverRunResponse,
  SolverRunStatus,
  SolverSuggestion,
  Violation,
} from '@/api/types'

const ACTIVE: readonly SolverRunStatus[] = ['QUEUED', 'RUNNING']

export function isActiveRun(status: SolverRunStatus | null | undefined): boolean {
  return status != null && ACTIVE.includes(status)
}

export const POLL_FAST_MS = 2_000
export const POLL_SLOW_MS = 5_000
/** Lama tanpa perubahan sebelum polling diperlambat (PRD frontend 16). */
export const SLOWDOWN_AFTER_MS = 5 * 60_000

/**
 * Interval polling run solver: 2 detik saat QUEUED atau RUNNING, 5 detik bila sudah 5 menit
 * tanpa perubahan, dan false (berhenti) pada status akhir atau bila status belum diketahui.
 */
export function solverPollInterval(
  status: SolverRunStatus | null | undefined,
  sinceChangeMs: number,
): number | false {
  if (!isActiveRun(status)) return false
  return sinceChangeMs >= SLOWDOWN_AFTER_MS ? POLL_SLOW_MS : POLL_FAST_MS
}

export type OutcomeTone = 'success' | 'warn' | 'error' | 'secondary'

export interface SolverOutcome {
  tone: OutcomeTone
  titleKey: string
  hintKey: string | null
  /** Penjelasan dari API apa adanya (errorMessage), bila ada. */
  apiMessage: string | null
  /** Usulan boleh ditampilkan dan diterima. */
  hasSuggestions: boolean
}

/** Penanda galat pekerja hilang (lease habis) di errorMessage backend. */
const WORKER_LOST = 'WORKER_LOST'

/** Pesan status akhir run (PRD frontend 16); null selama run masih berjalan. */
export function solverOutcome(run: SolverRunResponse | null | undefined): SolverOutcome | null {
  if (!run?.status || isActiveRun(run.status)) return null
  const count = run.suggestionCount ?? 0
  const message = run.errorMessage?.trim() || null
  switch (run.status) {
    case 'SUCCEEDED':
      return {
        tone: 'success',
        titleKey: count > 0 ? 'solver.outcome.succeeded' : 'solver.outcome.succeededEmpty',
        hintKey: null,
        apiMessage: null,
        hasSuggestions: count > 0,
      }
    case 'INFEASIBLE':
      return {
        tone: 'warn',
        titleKey: 'solver.outcome.infeasible',
        hintKey: 'solver.outcome.infeasibleHint',
        apiMessage: message,
        hasSuggestions: false,
      }
    case 'TIMEOUT':
      return {
        tone: 'warn',
        titleKey: count > 0 ? 'solver.outcome.timeout' : 'solver.outcome.timeoutEmpty',
        hintKey: null,
        apiMessage: null,
        hasSuggestions: count > 0,
      }
    case 'FAILED':
      return message?.includes(WORKER_LOST)
        ? {
            tone: 'error',
            titleKey: 'solver.outcome.workerLost',
            hintKey: null,
            apiMessage: null,
            hasSuggestions: false,
          }
        : {
            tone: 'error',
            titleKey: 'solver.outcome.failed',
            hintKey: null,
            apiMessage: message,
            hasSuggestions: false,
          }
    default:
      return {
        tone: 'secondary',
        titleKey: 'solver.outcome.cancelled',
        hintKey: null,
        apiMessage: null,
        hasSuggestions: false,
      }
  }
}

/** Batas dan bawaan dari kontrak SolverRunRequest. */
export const TIME_LIMIT_MIN = 1
export const TIME_LIMIT_MAX = 300
export const TIME_LIMIT_DEFAULT = 60
export const FAIRNESS_MIN = 0
export const FAIRNESS_MAX = 10
export const FAIRNESS_DEFAULT = 5

export interface SolverForm {
  timeLimitSeconds: number | null
  lockExisting: boolean
  /** Dari penggeser, selalu terisi. */
  fairness: number
}

export const DEFAULT_SOLVER_FORM: SolverForm = {
  timeLimitSeconds: TIME_LIMIT_DEFAULT,
  lockExisting: true,
  fairness: FAIRNESS_DEFAULT,
}

function clampInt(value: number | null, min: number, max: number, fallback: number): number {
  if (value == null || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

/** Isian formulir menjadi badan permintaan; nilai di luar rentang dinormalkan ke batas kontrak. */
export function normalizeSolverForm(form: SolverForm): SolverRunRequest {
  return {
    timeLimitSeconds: clampInt(
      form.timeLimitSeconds,
      TIME_LIMIT_MIN,
      TIME_LIMIT_MAX,
      TIME_LIMIT_DEFAULT,
    ),
    lockExisting: form.lockExisting,
    weights: {
      fairness: clampInt(form.fairness, FAIRNESS_MIN, FAIRNESS_MAX, FAIRNESS_DEFAULT),
    },
  }
}

/**
 * Pelanggaran yang menyangkut satu usulan. Kontrak hanya memberi violations[] untuk seluruh run,
 * jadi dicocokkan di klien (ADR 0002): pelanggaran kru ini pada pairing ini atau tanpa pairing
 * (batas kumulatif), dan pelanggaran pairing tanpa kru.
 */
export function violationsForSuggestion(
  suggestion: SolverSuggestion,
  violations: readonly Violation[],
): Violation[] {
  return violations.filter((v) => {
    const pairings = v.pairingIds ?? []
    const onPairing = suggestion.pairingId != null && pairings.includes(suggestion.pairingId)
    const crewId = v.crew?.id ?? null
    if (crewId == null) return onPairing
    return crewId === suggestion.crewMemberId && (pairings.length === 0 || onPairing)
  })
}

export function countSeverity(violations: readonly Violation[]): {
  errors: number
  warnings: number
} {
  let errors = 0
  let warnings = 0
  for (const v of violations) {
    if (v.severity === 'ERROR') errors += 1
    else if (v.severity === 'WARNING') warnings += 1
  }
  return { errors, warnings }
}

/** Run aktif pertama di riwayat (riwayat terbaru dulu), untuk 409 SOLVER_RUN_ACTIVE. */
export function activeRunOf(history: readonly SolverRunResponse[]): SolverRunResponse | null {
  return history.find((run) => isActiveRun(run.status)) ?? null
}
