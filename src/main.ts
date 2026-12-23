import 'primeicons/primeicons.css'
import './shared/styles/tokens.css'
import './shared/styles/base.css'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'
import { createApp } from 'vue'
import { createApiClient } from './api/client'
import App from './app/App.vue'
import { createGlobalErrorHandler } from './app/errorHandling'
import { createApis } from './app/providers/apis'
import { createAppQueryClient } from './app/queryClient'
import { createAppRouter } from './app/router'
import { primevueLocale, themeOptions } from './app/theme'
import { provideApis } from './shared/composables/useApis'
import { createAppI18n } from './shared/i18n'
import {
  documentVisibility,
  provideSession,
  SessionService,
  useSessionStore,
} from './shared/session'
import { appEnv } from './shared/util/env'

const app = createApp(App)
const pinia = createPinia()
const i18n = createAppI18n()
app.use(pinia)
app.use(i18n)
app.use(PrimeVue, { theme: themeOptions, locale: primevueLocale })
app.use(ToastService)
app.use(ConfirmationService)

const t = i18n.global.t as (key: string, params?: Record<string, unknown>) => string
const notifier = {
  add: (message: Parameters<typeof app.config.globalProperties.$toast.add>[0]) =>
    app.config.globalProperties.$toast.add(message),
}
const handleError = createGlobalErrorHandler(notifier, t)
const queryClient = createAppQueryClient(handleError)
app.use(VueQueryPlugin, { queryClient })

const store = useSessionStore(pinia)
const client = createApiClient({
  baseUrl: `${window.location.origin}${appEnv.apiBaseUrl}`,
  getAccessToken: () => store.accessToken,
  refreshSession: () => session.refreshAfterUnauthorized(),
})
const apis = createApis(client)

const session: SessionService = new SessionService({
  auth: apis.auth,
  store,
  storage: window.sessionStorage,
  visibility: documentVisibility(),
  onCleared: () => queryClient.clear(),
  onExpired: () => {
    const current = router.currentRoute.value
    const redirect = current.meta.public ? undefined : current.fullPath
    void router.replace({ name: 'login', query: redirect ? { redirect } : {} })
    notifier.add({ severity: 'info', summary: t('auth.sessionExpired'), life: 6000 })
  },
})

const router = createAppRouter({
  store,
  sessionReady: session.restore(),
  setTitle: (titleKey) => {
    document.title = `${t(titleKey)} · ${t('common.appName')}`
  },
})

provideApis(app, apis)
provideSession(app, session)
app.use(router)
app.config.errorHandler = (error) => handleError(error)
app.mount('#app')
