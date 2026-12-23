/**
 * Satu-satunya tempat (selain tes) yang mengimpor kelas *ApiImpl (PRD frontend 5).
 */
import type { Apis } from '@/api/apis'
import { AuthApiImpl } from '@/api/auth/AuthApiImpl'
import type { ApiClient } from '@/api/client'
import { ReferenceApiImpl } from '@/api/reference/ReferenceApiImpl'

export function createApis(client: ApiClient): Apis {
  return {
    auth: new AuthApiImpl(client),
    reference: new ReferenceApiImpl(client),
  }
}
