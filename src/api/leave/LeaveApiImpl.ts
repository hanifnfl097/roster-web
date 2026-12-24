import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type { LeavePage, LeaveQuery, LeaveRequestCreate, LeaveRequestResponse } from '../types'
import type { LeaveApi } from './LeaveApi'

export class LeaveApiImpl implements LeaveApi {
  constructor(private readonly client: ApiClient) {}

  list(query: LeaveQuery = {}): Promise<LeavePage> {
    return call(() => this.client.GET('/api/v1/leave-requests', { params: { query } }))
  }

  get(id: string): Promise<LeaveRequestResponse> {
    return call(() => this.client.GET('/api/v1/leave-requests/{id}', { params: { path: { id } } }))
  }

  create(body: LeaveRequestCreate): Promise<LeaveRequestResponse> {
    return call(() => this.client.POST('/api/v1/leave-requests', { body }))
  }

  cancel(id: string): Promise<LeaveRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/leave-requests/{id}/cancel', { params: { path: { id } } }),
    )
  }

  approve(id: string, version: number, note?: string): Promise<LeaveRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/leave-requests/{id}/approve', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body: note ? { note } : {},
      }),
    )
  }

  reject(id: string, version: number, note: string): Promise<LeaveRequestResponse> {
    return call(() =>
      this.client.POST('/api/v1/leave-requests/{id}/reject', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body: { note },
      }),
    )
  }
}
