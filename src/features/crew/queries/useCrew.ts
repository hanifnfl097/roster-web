import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type {
  AbsenceRequest,
  CredentialRequest,
  CrewMemberRequest,
  CrewQuery,
  QualificationRequest,
} from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { invalidateAfter, queryKeys } from '@/shared/query'

/** Data layar kru (PRD frontend 13); satu kueri ter-cache per kebutuhan. */
export function useCrewList(filters: MaybeRefOrGetter<CrewQuery>) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.crew(toValue(filters))),
    queryFn: () => crew.list(toValue(filters)),
    placeholderData: keepPreviousData,
  })
}

export function useCrewMember(id: MaybeRefOrGetter<string>) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.crewMember(toValue(id))),
    queryFn: () => crew.get(toValue(id)),
  })
}

export function useQualifications(
  id: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.qualifications(toValue(id))),
    queryFn: () => crew.qualifications(toValue(id)),
    enabled: computed(() => toValue(enabled)),
  })
}

export function useCredentials(id: MaybeRefOrGetter<string>, enabled: MaybeRefOrGetter<boolean>) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.credentials(toValue(id))),
    queryFn: () => crew.credentials(toValue(id)),
    enabled: computed(() => toValue(enabled)),
  })
}

export function useCrewAbsences(
  id: MaybeRefOrGetter<string>,
  range: MaybeRefOrGetter<{ from?: string; to?: string }>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.absences(toValue(id), toValue(range))),
    queryFn: () => crew.absences(toValue(id), toValue(range)),
    enabled: computed(() => toValue(enabled)),
    placeholderData: keepPreviousData,
  })
}

export function useCrewSchedule(
  id: MaybeRefOrGetter<string>,
  range: MaybeRefOrGetter<{ from: string; to: string } | null>,
) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.crewSchedule(toValue(id), toValue(range) ?? {})),
    queryFn: () => crew.schedule(toValue(id), toValue(range) as { from: string; to: string }),
    enabled: computed(() => toValue(range) !== null),
    placeholderData: keepPreviousData,
  })
}

export function useCrewLimits(id: MaybeRefOrGetter<string>, asOf: MaybeRefOrGetter<string | null>) {
  const { crew } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.crewLimits(toValue(id), toValue(asOf) ?? '')),
    queryFn: () => crew.limits(toValue(id), toValue(asOf) ?? undefined),
    enabled: computed(() => toValue(asOf) !== null),
    placeholderData: keepPreviousData,
  })
}

/** Mutasi kru; galat ditangani formulirnya sendiri (meta.localErrors). */
export function useCrewMutations() {
  const { crew } = useApis()
  const client = useQueryClient()
  const meta = { localErrors: true }
  const after = (kind: Parameters<typeof invalidateAfter>[1]) => () => invalidateAfter(client, kind)
  return {
    create: useMutation({
      mutationFn: (body: CrewMemberRequest) => crew.create(body),
      onSuccess: after('crewChanged'),
      meta,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; version: number; body: CrewMemberRequest }) =>
        crew.update(v.id, v.version, v.body),
      onSuccess: after('crewChanged'),
      meta,
    }),
    addQualification: useMutation({
      mutationFn: (v: { crewId: string; body: QualificationRequest }) =>
        crew.addQualification(v.crewId, v.body),
      onSuccess: after('crewDetailsChanged'),
      meta,
    }),
    removeQualification: useMutation({
      mutationFn: (v: { crewId: string; id: string; version: number }) =>
        crew.removeQualification(v.crewId, v.id, v.version),
      onSuccess: after('crewDetailsChanged'),
      meta,
    }),
    addCredential: useMutation({
      mutationFn: (v: { crewId: string; body: CredentialRequest }) =>
        crew.addCredential(v.crewId, v.body),
      onSuccess: after('crewDetailsChanged'),
      meta,
    }),
    updateCredential: useMutation({
      mutationFn: (v: { crewId: string; id: string; version: number; body: CredentialRequest }) =>
        crew.updateCredential(v.crewId, v.id, v.version, v.body),
      onSuccess: after('crewDetailsChanged'),
      meta,
    }),
    addAbsence: useMutation({
      mutationFn: (v: { crewId: string; body: AbsenceRequest }) =>
        crew.addAbsence(v.crewId, v.body),
      onSuccess: after('absenceChanged'),
      meta,
    }),
    removeAbsence: useMutation({
      mutationFn: (v: { crewId: string; id: string; version: number }) =>
        crew.removeAbsence(v.crewId, v.id, v.version),
      onSuccess: after('absenceChanged'),
      meta,
    }),
  }
}
