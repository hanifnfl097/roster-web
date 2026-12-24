<script setup lang="ts">
import Button from 'primevue/button'
import Popover from 'primevue/popover'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import type { NotificationResponse } from '@/api/types'
import DateText from '@/shared/components/DateText.vue'
import { BELL_SIZE, useNotificationList, useUnreadCount } from '../queries/useNotifications'
import { useOpenNotification } from '../useOpenNotification'

/** Lonceng bilah atas: jumlah belum dibaca dan lima notifikasi terbaru (PRD frontend 14). */
const { t } = useI18n()
const unread = useUnreadCount()
const open = ref(false)
/** Daftar lonceng baru dimuat setelah menu pertama kali dibuka. */
const wanted = ref(false)
const latest = useNotificationList({ size: BELL_SIZE }, wanted)
const openNotification = useOpenNotification()
const popover = ref<InstanceType<typeof Popover> | null>(null)

const count = computed(() => unread.data.value ?? 0)
const label = computed(() =>
  count.value > 0 ? t('notifications.bellUnread', { n: count.value }) : t('notifications.bell'),
)
const items = computed(() => latest.data.value?.content ?? [])

function toggle(event: Event): void {
  wanted.value = true
  popover.value?.toggle(event)
}

async function choose(notification: NotificationResponse): Promise<void> {
  popover.value?.hide()
  await openNotification(notification)
}
</script>

<template>
  <div class="bell">
    <Button
      icon="pi pi-bell"
      text
      rounded
      severity="secondary"
      :badge="count > 0 ? String(count > 99 ? '99+' : count) : undefined"
      badge-severity="danger"
      :aria-label="label"
      aria-haspopup="true"
      :aria-expanded="open"
      data-testid="notification-bell"
      @click="toggle"
    />
    <Popover ref="popover" @show="open = true" @hide="open = false">
      <div class="menu" role="region" :aria-label="t('notifications.latest')">
        <p v-if="!latest.isFetching.value && items.length === 0" class="muted">
          {{ t('notifications.empty') }}
        </p>
        <ul v-else class="items">
          <li v-for="item in items" :key="item.id">
            <button
              type="button"
              class="item"
              :class="{ unread: !item.readAt }"
              data-testid="bell-item"
              @click="choose(item)"
            >
              <span class="title">{{ item.title }}</span>
              <span class="body">{{ item.body }}</span>
              <span v-if="item.createdAt" class="when"
                ><DateText :value="item.createdAt" format="day"
              /></span>
            </button>
          </li>
        </ul>
        <RouterLink :to="{ name: 'notifications' }" class="see-all" @click="popover?.hide()">
          {{ t('notifications.seeAll') }}
        </RouterLink>
      </div>
    </Popover>
  </div>
</template>

<style scoped>
.menu {
  display: grid;
  gap: var(--space-2);
  width: min(22rem, calc(100vw - 2rem));
}

.items {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  display: grid;
  gap: 2px;
  width: 100%;
  padding: var(--space-2);
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--c-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.item:hover,
.item:focus-visible {
  background: var(--c-neutral-bg);
}

.item.unread .title {
  font-weight: 700;
}

.item.unread::before {
  content: '';
}

.body {
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}

.when {
  color: var(--c-text-muted);
  font-size: var(--text-xs);
}

.see-all {
  justify-self: end;
  font-size: var(--text-sm);
}

.muted {
  margin: 0;
  color: var(--c-text-muted);
}
</style>
