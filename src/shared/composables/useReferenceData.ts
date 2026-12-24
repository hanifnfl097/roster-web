import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'
import type { AircraftTypeResponse, AirportResponse } from '@/api/types'
import { fetchAllPages, queryKeys } from '@/shared/query'
import { useApis } from './useApis'

/** Semua tipe pesawat dalam satu kueri ter-cache (roster, penerbangan, pairing, kru). */
export function useAircraftTypes() {
  const { reference } = useApis()
  return useQuery({
    queryKey: queryKeys.aircraftTypes(),
    queryFn: () => fetchAllPages((page, size) => reference.aircraftTypes({ page, size })),
    staleTime: 5 * 60_000,
  })
}

/** Semua bandara dalam satu kueri ter-cache. */
export function useAirports() {
  const { reference } = useApis()
  return useQuery({
    queryKey: queryKeys.airports(),
    queryFn: () => fetchAllPages((page, size) => reference.airports({ page, size })),
    staleTime: 5 * 60_000,
  })
}

/** Label dan pilihan Select untuk bandara dan tipe pesawat, dari kueri di atas. */
export function useReferenceOptions() {
  const airports = useAirports()
  const aircraftTypes = useAircraftTypes()
  const airportById = computed(
    () => new Map((airports.data.value ?? []).map((a) => [a.id ?? '', a] as const)),
  )
  const typeById = computed(
    () => new Map((aircraftTypes.data.value ?? []).map((a) => [a.id ?? '', a] as const)),
  )
  return {
    airports,
    aircraftTypes,
    airportOptions: computed(() => (airports.data.value ?? []).map(airportOption)),
    typeOptions: computed(() => (aircraftTypes.data.value ?? []).map(typeOption)),
    airportCode: (id: string | null | undefined) =>
      (id && airportById.value.get(id)?.iataCode) || '',
    typeCode: (id: string | null | undefined) => (id && typeById.value.get(id)?.code) || '',
  }
}

function airportOption(a: AirportResponse): { value: string; label: string } {
  return { value: a.id ?? '', label: `${a.iataCode ?? ''} ${a.name ?? ''}`.trim() }
}

function typeOption(a: AircraftTypeResponse): { value: string; label: string } {
  return { value: a.id ?? '', label: `${a.code ?? ''} ${a.name ?? ''}`.trim() }
}
