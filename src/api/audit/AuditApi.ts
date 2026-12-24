import type { AuditEvent, AuditPage, AuditQuery } from '../types'

/** Tag audit: kejadian audit (daftar, detail before/after; FM1 memakainya untuk perubahan rekan). */
export interface AuditApi {
  list(query?: AuditQuery): Promise<AuditPage>
  get(id: string): Promise<AuditEvent>
}
