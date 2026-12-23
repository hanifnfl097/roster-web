import type { AuthApi } from './auth/AuthApi'
import type { ReferenceApi } from './reference/ReferenceApi'

/** Semua antarmuka XApi yang disediakan lewat useApis(). Bertambah per milestone. */
export interface Apis {
  auth: AuthApi
  reference: ReferenceApi
}

export type { AuthApi, ReferenceApi }
