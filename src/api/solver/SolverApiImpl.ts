import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  SolverAcceptRequest,
  SolverAcceptResponse,
  SolverRunRequest,
  SolverRunResponse,
  SolverSuggestionsResponse,
} from '../types'
import type { SolverApi } from './SolverApi'

export class SolverApiImpl implements SolverApi {
  constructor(private readonly client: ApiClient) {}

  history(periodId: string): Promise<SolverRunResponse[]> {
    return call(() =>
      this.client.GET('/api/v1/roster-periods/{periodId}/solver-runs', {
        params: { path: { periodId } },
      }),
    )
  }

  start(
    periodId: string,
    body: SolverRunRequest,
    idempotencyKey: string,
  ): Promise<SolverRunResponse> {
    return call(() =>
      this.client.POST('/api/v1/roster-periods/{periodId}/solver-runs', {
        params: { path: { periodId }, header: { 'Idempotency-Key': idempotencyKey } },
        body,
      }),
    )
  }

  get(id: string): Promise<SolverRunResponse> {
    return call(() => this.client.GET('/api/v1/solver-runs/{id}', { params: { path: { id } } }))
  }

  cancel(id: string): Promise<SolverRunResponse> {
    return call(() =>
      this.client.POST('/api/v1/solver-runs/{id}/cancel', { params: { path: { id } } }),
    )
  }

  suggestions(id: string): Promise<SolverSuggestionsResponse> {
    return call(() =>
      this.client.GET('/api/v1/solver-runs/{id}/suggestions', { params: { path: { id } } }),
    )
  }

  accept(id: string, body: SolverAcceptRequest): Promise<SolverAcceptResponse> {
    return call(() =>
      this.client.POST('/api/v1/solver-runs/{id}/accept', { params: { path: { id } }, body }),
    )
  }
}
