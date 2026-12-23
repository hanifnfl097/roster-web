import type { AuditPage, AuditQuery } from '../types'

/** Tag audit: kejadian audit (FM1 memakainya untuk mendeteksi perubahan rekan). */
export interface AuditApi {
  list(query?: AuditQuery): Promise<AuditPage>
}
