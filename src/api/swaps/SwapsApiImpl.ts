import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  SwapOptionsResponse,
  SwapPage,
  SwapQuery,
  SwapRequestCreate,
  SwapRequestResponse,
} from '../types'
import type { SwapsApi } from './SwapsApi'

export class SwapsApiImpl implements SwapsApi {
  constructor(private readonly client: ApiClient) {}

  list(query: SwapQuery = {}): Promise<SwapPage> {
    return call(() => this.client.GET('/api/v1/swap-requests', { params: { query } }))
  }

  get(id: string): Promise<SwapRequestResponse> {
    return call(() => this.client.GET('/api/v1/swap-requests/{id}', { params: { path: { id } } }))
  }

  options(assignmentId: string): Promise<SwapOptionsResponse> {
    return call(() =>
      this.client.GET('/api/v1/me/swap-options', { params: { query: { assignmentId } } }),
    )
  }

  create(body: SwapRequestCreate, idempotencyKey: string): Promise<SwapRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/swap-requests', {
        params: { header: { 'Idempotency-Key': idempotencyKey } },
        body,
      }),
    )
  }

  accept(id: string, version: number): Promise<SwapRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/swap-requests/{id}/accept', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
      }),
    )
  }

  decline(id: string, version: number): Promise<SwapRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/swap-requests/{id}/decline', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
      }),
    )
  }

  cancel(id: string, version: number): Promise<SwapRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/swap-requests/{id}/cancel', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
      }),
    )
  }

  approve(id: string, version: number, note?: string): Promise<SwapRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/swap-requests/{id}/approve', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body: note ? { note } : {},
      }),
    )
  }

  reject(id: string, version: number, note: string): Promise<SwapRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/swap-requests/{id}/reject', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body: { note },
      }),
    )
  }
}
