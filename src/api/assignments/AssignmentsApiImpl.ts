import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  AssignmentPage,
  AssignmentQuery,
  AssignmentRequest,
  AssignmentResponse,
  AssignmentUpdateRequest,
  ValidationResult,
} from '../types'
import type { AssignmentsApi } from './AssignmentsApi'

export class AssignmentsApiImpl implements AssignmentsApi {
  constructor(private readonly client: ApiClient) {}

  list(query: AssignmentQuery = {}): Promise<AssignmentPage> {
    return call(() => this.client.GET('/api/v1/assignments', { params: { query } }))
  }

  validate(body: AssignmentRequest): Promise<ValidationResult> {
    return call(() => this.client.POST('/api/v1/assignments/validate', { body }))
  }

  create(body: AssignmentRequest, idempotencyKey: string): Promise<AssignmentResponse> {
    return call(() =>
      this.client.POST('/api/v1/assignments', {
        params: { header: { 'Idempotency-Key': idempotencyKey } },
        body,
      }),
    )
  }

  replace(id: string, version: number, body: AssignmentUpdateRequest): Promise<AssignmentResponse> {
    return call(() =>
      this.client.PUT('/api/v1/assignments/{id}', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body,
      }),
    )
  }

  async remove(id: string, version: number, changeReason?: string): Promise<void> {
    await call(() =>
      this.client.DELETE('/api/v1/assignments/{id}', {
        params: {
          path: { id },
          header: { 'If-Match': ifMatch(version) },
          query: changeReason ? { changeReason } : {},
        },
      }),
    )
  }
}
