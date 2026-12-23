import { inject, type App, type InjectionKey } from 'vue'
import type { Apis } from '@/api/apis'

export const APIS_KEY: InjectionKey<Apis> = Symbol('apis')

export function provideApis(app: App, apis: Apis): void {
  app.provide(APIS_KEY, apis)
}

/** Semua antarmuka XApi; komponen tidak pernah memakai HTTP langsung. */
export function useApis(): Apis {
  const apis = inject(APIS_KEY)
  if (!apis) throw new Error('useApis() dipanggil tanpa provideApis()')
  return apis
}
