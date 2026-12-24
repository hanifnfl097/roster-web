import type {
  SolverAcceptRequest,
  SolverAcceptResponse,
  SolverRunRequest,
  SolverRunResponse,
  SolverSuggestionsResponse,
} from '../types'

/** Tag solver: auto-suggest per periode, status run, usulan, dan penerapan (PRD frontend 16). */
export interface SolverApi {
  /** Riwayat run periode, terbaru dulu. */
  history(periodId: string): Promise<SolverRunResponse[]>
  start(
    periodId: string,
    body: SolverRunRequest,
    idempotencyKey: string,
  ): Promise<SolverRunResponse>
  get(id: string): Promise<SolverRunResponse>
  cancel(id: string): Promise<SolverRunResponse>
  /** Semua usulan sekaligus: kontrak tidak mempaging (ADR 0002). */
  suggestions(id: string): Promise<SolverSuggestionsResponse>
  accept(id: string, body: SolverAcceptRequest): Promise<SolverAcceptResponse>
}
