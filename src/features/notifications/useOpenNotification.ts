import { useRouter } from 'vue-router'
import type { NotificationResponse } from '@/api/types'
import { usePeriodList } from '@/shared/composables/usePeriodList'
import { useSessionStore } from '@/shared/session'
import { notificationTarget, payloadString } from './notificationTarget'
import { useMarkRead } from './queries/useNotifications'

/**
 * Membuka notifikasi: tandai dibaca (optimistis) lalu pindah ke tujuan menurut tipe. Tipe tanpa
 * tujuan, atau tujuan yang fiturnya belum ada, hanya ditandai dibaca.
 */
export function useOpenNotification(): (notification: NotificationResponse) => Promise<void> {
  const router = useRouter()
  const store = useSessionStore()
  const periodList = usePeriodList()
  const { one } = useMarkRead()

  const monthOfPeriod = (periodId: string) =>
    periodList.data.value?.content?.find((p) => p.id === periodId)?.startDate?.slice(0, 7) ?? null
  const isEnabled = (name: string) => {
    try {
      return !router.resolve({ name }).meta.placeholder
    } catch {
      return false
    }
  }

  return async (notification) => {
    if (notification.id && !notification.readAt) {
      one.mutate({ id: notification.id, wasUnread: true })
    }
    // Periode baru terbit mungkin belum ada di cache daftar periode.
    const periodId = payloadString(notification, 'periodId')
    if (periodId && !monthOfPeriod(periodId)) await periodList.refetch()
    const target = notificationTarget(notification, {
      role: store.role,
      monthOfPeriod,
      isEnabled,
    })
    if (target) await router.push(target)
  }
}
