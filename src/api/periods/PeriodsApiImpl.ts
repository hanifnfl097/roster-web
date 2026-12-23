import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  PeriodPage,
  PeriodQuery,
  PeriodRequest,
  PeriodResponse,
  PeriodSummary,
  PeriodViolations,
  ViolationQuery,
} from '../types'
import type { PeriodsApi } from './PeriodsApi'

export class PeriodsApiImpl implements PeriodsApi {
  constructor(private readonly client: ApiClient) {}

  list(query: PeriodQuery = {}): Promise<PeriodPage> {
    return call(() => this.client.GET('/api/v1/roster-periods', { params: { query } }))
  }

  get(id: string): Promise<PeriodResponse> {
    return call(() => this.client.GET('/api/v1/roster-periods/{id}', { params: { path: { id } } }))
  }

  create(body: PeriodRequest): Promise<PeriodResponse> {
    return call(() => this.client.POST('/api/v1/roster-periods', { body }))
  }

  summary(id: string): Promise<PeriodSummary> {
    return call(() =>
      this.client.GET('/api/v1/roster-periods/{id}/summary', { params: { path: { id } } }),
    )
  }

  violations(id: string, query: ViolationQuery = {}): Promise<PeriodViolations> {
    return call(() =>
      this.client.GET('/api/v1/roster-periods/{id}/violations', {
        params: { path: { id }, query },
      }),
    )
  }

  publish(id: string, version: number, idempotencyKey: string): Promise<PeriodResponse> {
    return call(() =>
      this.client.POST('/api/v1/roster-periods/{id}/publish', {
        params: {
          path: { id },
          header: { 'If-Match': ifMatch(version), 'Idempotency-Key': idempotencyKey },
        },
      }),
    )
  }

  reopen(id: string, version: number, reason: string): Promise<PeriodResponse> {
    return call(() =>
      this.client.POST('/api/v1/roster-periods/{id}/reopen', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body: { reason },
      }),
    )
  }

  archive(id: string, version: number): Promise<PeriodResponse> {
    return call(() =>
      this.client.POST('/api/v1/roster-periods/{id}/archive', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
      }),
    )
  }
}
