import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { CreateUserRequest, UpdateUserRequest, UserQuery } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { invalidateAfter, queryKeys } from '@/shared/query'

export function useUserList(filters: MaybeRefOrGetter<UserQuery>) {
  const { users } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.users(toValue(filters))),
    queryFn: () => users.list(toValue(filters)),
    placeholderData: keepPreviousData,
  })
}

/** Mutasi pengguna; kata sandi hanya lewat badan permintaan, tidak pernah disimpan di cache. */
export function useUserMutations() {
  const { users } = useApis()
  const client = useQueryClient()
  const meta = { localErrors: true }
  const onSuccess = () => invalidateAfter(client, 'userChanged')
  return {
    create: useMutation({
      mutationFn: (body: CreateUserRequest) => users.create(body),
      onSuccess,
      meta,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; version: number; patch: UpdateUserRequest }) =>
        users.update(v.id, v.version, v.patch),
      onSuccess,
      meta,
    }),
  }
}
