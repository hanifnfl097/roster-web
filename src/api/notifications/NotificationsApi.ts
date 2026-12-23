import type { NotificationPage, NotificationQuery } from '../types'

/** Tag notifications: notifikasi milik pengguna yang login (PRD frontend 14). */
export interface NotificationsApi {
  list(query?: NotificationQuery): Promise<NotificationPage>
  markRead(id: string): Promise<void>
  markAllRead(): Promise<void>
}
