import type { ApiClient } from '../client'
import { call } from '../errors'
import type { NotificationPage, NotificationQuery } from '../types'
import type { NotificationsApi } from './NotificationsApi'

export class NotificationsApiImpl implements NotificationsApi {
  constructor(private readonly client: ApiClient) {}

  list(query: NotificationQuery = {}): Promise<NotificationPage> {
    return call(() => this.client.GET('/api/v1/notifications', { params: { query } }))
  }

  async markRead(id: string): Promise<void> {
    await call(() =>
      this.client.POST('/api/v1/notifications/{id}/read', { params: { path: { id } } }),
    )
  }

  async markAllRead(): Promise<void> {
    await call(() => this.client.POST('/api/v1/notifications/read-all'))
  }
}
