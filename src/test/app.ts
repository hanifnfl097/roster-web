import { mount, type ComponentMountingOptions, type VueWrapper } from '@vue/test-utils'
import { VueQueryPlugin, QueryClient } from '@tanstack/vue-query'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'
import type { Component } from 'vue'
import { createMemoryHistory, type Router } from 'vue-router'
import type { Apis } from '@/api/apis'
import { createApiClient } from '@/api/client'
import { createApis } from '@/app/providers/apis'
import { createAppRouter } from '@/app/router'
import { APIS_KEY } from '@/shared/composables/useApis'
import { createAppI18n } from '@/shared/i18n'
import { SESSION_KEY, SessionService, useSessionStore, type SessionStore } from '@/shared/session'
import { API } from './msw/handlers'
import primevueLocale from '@/shared/i18n/primevue-id.json'

/** Bagian wrapper yang dipakai tes; tipe lengkap VueWrapper tidak portabel untuk deklarasi. */
export type TestWrapper = Pick<
  VueWrapper,
  'find' | 'findAll' | 'text' | 'html' | 'classes' | 'attributes' | 'emitted' | 'unmount' | 'exists'
>

export interface TestApp {
  pinia: Pinia
  store: SessionStore
  session: SessionService
  apis: Apis
  router: Router
  expired: { count: number }
}

/** Rangkaian aplikasi nyata (klien, XApiImpl, sesi, router memori) di atas MSW. */
export function createTestApp(): TestApp {
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useSessionStore(pinia)
  const expired = { count: 0 }
  const client = createApiClient({
    baseUrl: API,
    getAccessToken: () => store.accessToken,
    refreshSession: () => session.refreshAfterUnauthorized(),
  })
  const apis = createApis(client)
  const session: SessionService = new SessionService({
    auth: apis.auth,
    store,
    storage: window.sessionStorage,
    onExpired: () => {
      expired.count += 1
    },
  })
  const router = createAppRouter({
    store,
    sessionReady: Promise.resolve(),
    history: createMemoryHistory(),
  })
  return { pinia, store, session, apis, router, expired }
}

export function mountWithApp<C extends Component>(
  component: C,
  app: TestApp,
  options: ComponentMountingOptions<C> = {},
): TestWrapper {
  const i18n = createAppI18n()
  return mount(component, {
    attachTo: document.body,
    ...options,
    global: {
      plugins: [
        app.pinia,
        i18n,
        app.router,
        [PrimeVue, { theme: 'none', locale: primevueLocale }],
        ToastService,
        ConfirmationService,
        [
          VueQueryPlugin,
          { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
        ],
      ],
      provide: { [APIS_KEY as symbol]: app.apis, [SESSION_KEY as symbol]: app.session },
      ...options.global,
    },
  } as ComponentMountingOptions<C>)
}

/** Mount ringan untuk komponen bersama: i18n dan PrimeVue saja. */
export function mountShared<C extends Component>(
  component: C,
  options: ComponentMountingOptions<C> = {},
): TestWrapper {
  return mount(component, {
    attachTo: document.body,
    ...options,
    global: {
      plugins: [createAppI18n(), [PrimeVue, { theme: 'none', locale: primevueLocale }]],
      ...options.global,
    },
  } as ComponentMountingOptions<C>)
}
