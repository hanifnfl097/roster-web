/**
 * Menu yang rutenya belum selesai pada milestone berjalan tidak dirender (PRD frontend 8),
 * sehingga demo tidak menampilkan halaman setengah jadi. Diaktifkan per milestone.
 */
export type FeatureKey =
  | 'roster'
  | 'periods'
  | 'leave'
  | 'swaps'
  | 'crew'
  | 'flights'
  | 'reference'
  | 'users'
  | 'audit'
  | 'reports'
  | 'mySchedule'
  | 'myLeave'
  | 'mySwaps'
  | 'notifications'
  | 'solver'

export type FeatureFlags = Readonly<Record<FeatureKey, boolean>>

export const featureFlags: FeatureFlags = {
  roster: true,
  periods: true,
  leave: false,
  swaps: false,
  crew: false,
  flights: false,
  reference: false,
  users: false,
  audit: false,
  reports: false,
  mySchedule: false,
  myLeave: false,
  mySwaps: false,
  notifications: false,
  solver: false,
}
