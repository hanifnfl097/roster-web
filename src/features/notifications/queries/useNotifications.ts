import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import type { NotificationPage } from '@/api/types'
import { useApis } from '@/shared/composables/useApis'
import { invalidateAfter, queryKeys, usePolling } from '@/shared/query'
import { nowIso } from '@/shared/util/time'

/** Interval polling jumlah belum dibaca (PRD frontend 10: 60 detik selama tab terlihat). */
export const UNREAD_POLL_MS = 60_000
/** Banyaknya notifikasi di menu lonceng (PRD frontend 14). */
export const BELL_SIZE = 5

/**
 * Jumlah belum dibaca dari page.totalElements (size=1). Polling berhenti saat tab tersembunyi
 * dan mengambil sekali saat tab kembali terlihat; jumlah baru juga menyegarkan daftar lonceng.
 */
export function useUnreadCount() {
  const { notifications } = useApis()
  const client = useQueryClient()
  const query = useQuery({
    queryKey: queryKeys.unreadCount(),
    queryFn: async () => {
      const page = await notifications.list({ unread: true, size: 1 })
      return page.page?.totalElements ?? 0
    },
  })
  usePolling(async () => {
    const before = query.data.value
    await query.refetch()
    if (query.data.value !== before) {
      await client.invalidateQueries({ queryKey: ['notifications', 'list'] })
    }
  }, UNREAD_POLL_MS)
  return query
}

export function useNotificationList(
  filters: MaybeRefOrGetter<{ unread?: boolean; page?: number; size?: number }>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  const { notifications } = useApis()
  return useQuery({
    queryKey: computed(() => queryKeys.notifications(toValue(filters))),
    queryFn: () => notifications.list({ ...toValue(filters) }),
    enabled: computed(() => toValue(enabled)),
    placeholderData: keepPreviousData,
  })
}

function markInPage(page: NotificationPage | undefined, id: string | null, readAt: string) {
  if (!page?.content) return page
  return {
    ...page,
    content: page.content.map((n) =>
      id === null || n.id === id ? { ...n, readAt: n.readAt ?? readAt } : n,
    ),
  }
}

/**
 * Menandai dibaca dengan pembaruan optimistis (PRD frontend 14): hitungan belum dibaca dan
 * daftar di cache berubah segera, lalu dikembalikan bila server menolak.
 */
export function useMarkRead() {
  const { notifications } = useApis()
  const client = useQueryClient()

  function snapshot() {
    return {
      count: client.getQueryData<number>(queryKeys.unreadCount()),
      lists: client.getQueriesData<NotificationPage>({ queryKey: ['notifications', 'list'] }),
    }
  }
  function restore(previous: ReturnType<typeof snapshot> | undefined) {
    if (!previous) return
    client.setQueryData(queryKeys.unreadCount(), previous.count)
    for (const [key, data] of previous.lists) client.setQueryData(key, data)
  }
  function apply(id: string | null, wasUnread: boolean) {
    const readAt = nowIso()
    client.setQueryData<number>(queryKeys.unreadCount(), (count) =>
      count === undefined ? count : id === null ? 0 : Math.max(0, count - (wasUnread ? 1 : 0)),
    )
    client.setQueriesData<NotificationPage>({ queryKey: ['notifications', 'list'] }, (page) =>
      markInPage(page, id, readAt),
    )
  }

  const one = useMutation({
    mutationFn: ({ id }: { id: string; wasUnread: boolean }) => notifications.markRead(id),
    onMutate: async ({ id, wasUnread }) => {
      await client.cancelQueries({ queryKey: ['notifications'] })
      const previous = snapshot()
      apply(id, wasUnread)
      return previous
    },
    onError: (_error, _input, previous) => restore(previous),
    onSettled: () => invalidateAfter(client, 'notificationsRead'),
  })

  const all = useMutation({
    meta: { localErrors: true },
    mutationFn: () => notifications.markAllRead(),
    onMutate: async () => {
      await client.cancelQueries({ queryKey: ['notifications'] })
      const previous = snapshot()
      apply(null, true)
      return previous
    },
    onError: (_error, _input, previous) => restore(previous),
    onSettled: () => invalidateAfter(client, 'notificationsRead'),
  })

  return { one, all }
}
