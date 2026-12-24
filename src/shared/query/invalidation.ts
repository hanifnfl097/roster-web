import type { QueryClient } from '@tanstack/vue-query'

/**
 * Satu tabel pemetaan mutasi ke kunci kueri yang diinvalidasi (PRD frontend 17). Komposabel
 * mutasi memanggil invalidateAfter(); komponen tidak memanggil invalidateQueries sendiri.
 * Kunci adalah awalan: ['pairings'] mengenai daftar per periode dan detail pairing.
 */
export const INVALIDATION = {
  assignmentChanged: [
    ['pairings'],
    ['assignments'],
    ['period-summary'],
    ['violations'],
    ['candidates'],
    ['audit'],
  ],
  periodStatusChanged: [['roster-periods'], ['period-summary'], ['pairings'], ['notifications']],
  periodCreated: [['roster-periods']],
  notificationsRead: [['notifications']],
  periodReloaded: [
    ['roster-periods'],
    ['period-summary'],
    ['pairings'],
    ['assignments'],
    ['violations'],
    ['candidates'],
    ['absences'],
  ],
} as const satisfies Record<string, readonly (readonly string[])[]>

export type MutationKind = keyof typeof INVALIDATION

export async function invalidateAfter(client: QueryClient, kind: MutationKind): Promise<void> {
  await Promise.all(
    INVALIDATION[kind].map((queryKey) => client.invalidateQueries({ queryKey: [...queryKey] })),
  )
}
