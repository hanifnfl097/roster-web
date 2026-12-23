import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { AbsenceResponse, Position, ViolationQuery } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { fetchAllPages, queryKeys } from '@/shared/query'

/**
 * Data layar roster (PRD frontend 11): setiap kebutuhan satu kueri ter-cache. Layar hanya
 * menata hasilnya; tidak ada aturan yang dihitung di sini.
 */
export function usePeriod(periodId: MaybeRefOrGetter<string>) {
  const { periods } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.period(toValue(periodId))),
    queryFn: () => periods.get(toValue(periodId)),
  })
}

export function usePeriodSummary(periodId: MaybeRefOrGetter<string>) {
  const { periods } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.periodSummary(toValue(periodId))),
    queryFn: () => periods.summary(toValue(periodId)),
  })
}

export function usePeriodViolations(
  periodId: MaybeRefOrGetter<string>,
  filters: MaybeRefOrGetter<ViolationQuery> = {},
) {
  const { periods } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.violations(toValue(periodId), toValue(filters))),
    queryFn: () => periods.violations(toValue(periodId), toValue(filters)),
    placeholderData: keepPreviousData,
  })
}

export function usePeriodPairings(
  periodId: MaybeRefOrGetter<string>,
  unfilledOnly: MaybeRefOrGetter<boolean> = false,
) {
  const { pairings } = useApis()
  return useQuery({
    queryKey: computed(() =>
      queryKeys.pairings(toValue(periodId), { unfilled: toValue(unfilledOnly) }),
    ),
    queryFn: () =>
      fetchAllPages((page, size) =>
        pairings.list({
          periodId: toValue(periodId),
          unfilled: toValue(unfilledOnly) || undefined,
          page,
          size,
        }),
      ),
    placeholderData: keepPreviousData,
  })
}

export function usePeriodAssignments(
  periodId: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  const { assignments } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.assignments(toValue(periodId))),
    queryFn: () =>
      fetchAllPages((page, size) => assignments.list({ periodId: toValue(periodId), page, size })),
    enabled: computed(() => toValue(enabled)),
  })
}

export function usePeriodFlights(periodId: MaybeRefOrGetter<string>) {
  const { flights } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.flights(toValue(periodId))),
    queryFn: () =>
      fetchAllPages((page, size) => flights.list({ periodId: toValue(periodId), page, size })),
    staleTime: 60_000,
  })
}

export function useActiveCrew(enabled: MaybeRefOrGetter<boolean> = true) {
  const { crew } = useApis()
  return useQuery({
    queryKey: queryKeys.crew({ status: 'ACTIVE' }),
    queryFn: () => fetchAllPages((page, size) => crew.list({ status: 'ACTIVE', page, size })),
    enabled: computed(() => toValue(enabled)),
    staleTime: 60_000,
  })
}

/**
 * Kru aktif berposisi tertentu. Dipakai dialog Ganti bila posisi sudah penuh: kontrak candidates
 * mengembalikan daftar kosong untuk posisi penuh (ADR 0002 butir 21).
 */
export function useCrewByPosition(
  position: MaybeRefOrGetter<Position>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.crew({ status: 'ACTIVE', position: toValue(position) })),
    queryFn: () =>
      fetchAllPages((page, size) =>
        crew.list({ status: 'ACTIVE', position: toValue(position), page, size }),
      ),
    enabled: computed(() => toValue(enabled)),
    staleTime: 60_000,
  })
}

export function useAircraftTypes() {
  const { reference } = useApis()
  return useQuery({
    queryKey: queryKeys.aircraftTypes(),
    queryFn: () => fetchAllPages((page, size) => reference.aircraftTypes({ page, size })),
    staleTime: 5 * 60_000,
  })
}

export function useAirports() {
  const { reference } = useApis()
  return useQuery({
    queryKey: queryKeys.airports(),
    queryFn: () => fetchAllPages((page, size) => reference.airports({ page, size })),
    staleTime: 5 * 60_000,
  })
}

export function usePairingDetail(pairingId: MaybeRefOrGetter<string | null>) {
  const { pairings } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.pairing(toValue(pairingId) ?? 'none')),
    queryFn: () => pairings.get(toValue(pairingId) as string),
    enabled: computed(() => toValue(pairingId) !== null),
  })
}

export function useCandidates(
  pairingId: MaybeRefOrGetter<string>,
  position: MaybeRefOrGetter<Position>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  const { pairings } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.candidates(toValue(pairingId), toValue(position))),
    queryFn: () => pairings.candidates(toValue(pairingId), toValue(position)),
    enabled: computed(() => toValue(enabled)),
    staleTime: 0,
  })
}

/** Jumlah permintaan absensi yang berjalan bersamaan (satu endpoint per kru di kontrak). */
const ABSENCE_CONCURRENCY = 6

/**
 * Absensi semua kru papan dalam rentang periode, dimuat belakangan dan tidak memblokir papan
 * (PRD frontend 11). Kontrak hanya menyediakan absensi per kru.
 */
export function usePeriodAbsences(
  periodId: MaybeRefOrGetter<string>,
  crewIds: MaybeRefOrGetter<readonly string[]>,
  range: MaybeRefOrGetter<{ from?: string; to?: string }>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => ['absences', toValue(periodId), toValue(range)] as const),
    queryFn: async () => {
      const ids = [...toValue(crewIds)]
      const result = new Map<string, AbsenceResponse[]>()
      let next = 0
      const worker = async (): Promise<void> => {
        while (next < ids.length) {
          const id = ids[next++] as string
          result.set(id, await crew.absences(id, toValue(range)))
        }
      }
      await Promise.all(Array.from({ length: ABSENCE_CONCURRENCY }, worker))
      return result
    },
    enabled: computed(() => toValue(enabled) && toValue(crewIds).length > 0),
    staleTime: 60_000,
  })
}
