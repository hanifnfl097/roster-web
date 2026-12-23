import type { RouteLocationNormalized, RouteRecordRaw } from 'vue-router'
import type { Role } from '@/shared/util/permissions'
import { LoginView } from '@/features/auth'
import { featureFlags } from '../featureFlags'

declare module 'vue-router' {
  interface RouteMeta {
    /** Kunci i18n judul halaman (judul dokumen dan h1). */
    titleKey: string
    /** Rute tanpa sesi: login dan halaman galat. */
    public?: boolean
    /** Peran yang boleh membuka rute; kosong = semua peran yang sudah masuk. */
    roles?: readonly Role[]
  }
}

const SA: readonly Role[] = ['SCHEDULER', 'ADMIN']
const S: readonly Role[] = ['SCHEDULER']
const A: readonly Role[] = ['ADMIN']
const C: readonly Role[] = ['CREW']

const Placeholder = () => import('../views/PlaceholderView.vue')
const AppShell = () => import('../layouts/AppShell.vue')
const roster = () => import('@/features/roster')
const periods = () => import('@/features/periods')
const periodIdProp = (route: RouteLocationNormalized) => ({
  periodId: String(route.params.periodId),
})

/** Peta rute PRD frontend 8. Halaman yang belum dikerjakan memakai PlaceholderView. */
export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { titleKey: 'pages.login', public: true },
  },
  {
    path: '/forbidden',
    name: 'forbidden',
    component: () => import('../views/ForbiddenView.vue'),
    meta: { titleKey: 'pages.forbidden', public: true },
  },
  {
    path: '/404',
    name: 'not-found',
    component: () => import('../views/NotFoundView.vue'),
    meta: { titleKey: 'pages.notFound', public: true },
  },
  {
    path: '/',
    component: AppShell,
    meta: { titleKey: 'common.appName' },
    children: [
      { path: '', name: 'home', component: Placeholder, meta: { titleKey: 'common.appName' } },
      {
        path: 'roster',
        name: 'roster',
        component: () => roster().then((m) => m.RosterShortcutView),
        meta: { titleKey: 'pages.roster', roles: SA },
      },
      {
        path: 'periods',
        name: 'periods',
        component: () => periods().then((m) => m.PeriodsView),
        meta: { titleKey: 'pages.periods', roles: SA },
      },
      {
        path: 'periods/:periodId/roster',
        name: 'period-roster',
        component: () => roster().then((m) => m.RosterView),
        props: (route) => ({ ...periodIdProp(route), solverEnabled: featureFlags.solver }),
        meta: { titleKey: 'pages.periodRoster', roles: SA },
      },
      {
        path: 'periods/:periodId/violations',
        name: 'period-violations',
        component: () => roster().then((m) => m.PeriodViolationsView),
        props: periodIdProp,
        meta: { titleKey: 'pages.periodViolations', roles: SA },
      },
      {
        path: 'periods/:periodId/solver',
        name: 'period-solver',
        component: Placeholder,
        meta: { titleKey: 'pages.periodSolver', roles: S },
      },
      { path: 'me', name: 'me', component: Placeholder, meta: { titleKey: 'pages.me', roles: C } },
      {
        path: 'me/leave',
        name: 'me-leave',
        component: Placeholder,
        meta: { titleKey: 'pages.meLeave', roles: C },
      },
      {
        path: 'me/swaps',
        name: 'me-swaps',
        component: Placeholder,
        meta: { titleKey: 'pages.meSwaps', roles: C },
      },
      {
        path: 'leave',
        name: 'leave',
        component: Placeholder,
        meta: { titleKey: 'pages.leave', roles: S },
      },
      {
        path: 'swaps',
        name: 'swaps',
        component: Placeholder,
        meta: { titleKey: 'pages.swaps', roles: S },
      },
      {
        path: 'crew',
        name: 'crew',
        component: Placeholder,
        meta: { titleKey: 'pages.crew', roles: SA },
      },
      {
        path: 'crew/:crewId',
        name: 'crew-detail',
        component: Placeholder,
        meta: { titleKey: 'pages.crewDetail', roles: SA },
      },
      {
        path: 'flights',
        name: 'flights',
        component: Placeholder,
        meta: { titleKey: 'pages.flights', roles: SA },
      },
      {
        path: 'reference',
        name: 'reference',
        component: Placeholder,
        meta: { titleKey: 'pages.reference', roles: SA },
      },
      {
        path: 'users',
        name: 'users',
        component: Placeholder,
        meta: { titleKey: 'pages.users', roles: A },
      },
      {
        path: 'audit',
        name: 'audit',
        component: Placeholder,
        meta: { titleKey: 'pages.audit', roles: SA },
      },
      {
        path: 'reports/workload',
        name: 'reports-workload',
        component: Placeholder,
        meta: { titleKey: 'pages.reportsWorkload', roles: SA },
      },
      {
        path: 'notifications',
        name: 'notifications',
        component: Placeholder,
        meta: { titleKey: 'pages.notifications' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'unknown',
    component: () => import('../views/NotFoundView.vue'),
    meta: { titleKey: 'pages.notFound', public: true },
  },
]
