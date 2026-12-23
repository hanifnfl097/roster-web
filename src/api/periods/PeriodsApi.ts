import type {
  PeriodPage,
  PeriodQuery,
  PeriodRequest,
  PeriodResponse,
  PeriodSummary,
  PeriodViolations,
  ViolationQuery,
} from '../types'

/** Tag periods: periode roster, ringkasan, pelanggaran, dan siklus status. */
export interface PeriodsApi {
  list(query?: PeriodQuery): Promise<PeriodPage>
  get(id: string): Promise<PeriodResponse>
  create(body: PeriodRequest): Promise<PeriodResponse>
  summary(id: string): Promise<PeriodSummary>
  violations(id: string, query?: ViolationQuery): Promise<PeriodViolations>
  publish(id: string, version: number, idempotencyKey: string): Promise<PeriodResponse>
  reopen(id: string, version: number, reason: string): Promise<PeriodResponse>
  archive(id: string, version: number): Promise<PeriodResponse>
}
