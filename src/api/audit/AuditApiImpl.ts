import type { ApiClient } from '../client'
import { call } from '../errors'
import type { AuditEvent, AuditPage, AuditQuery } from '../types'
import type { AuditApi } from './AuditApi'

export class AuditApiImpl implements AuditApi {
  constructor(private readonly client: ApiClient) {}

  list(query: AuditQuery = {}): Promise<AuditPage> {
    return call(() => this.client.GET('/api/v1/audit-events', { params: { query } }))
  }

  get(id: string): Promise<AuditEvent> {
    return call(() => this.client.GET('/api/v1/audit-events/{id}', { params: { path: { id } } }))
  }
}
