<script setup lang="ts">
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Paginator from 'primevue/paginator'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import DateText from '@/shared/components/DateText.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import TimeText from '@/shared/components/TimeText.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { useMarkRead, useNotificationList } from '../queries/useNotifications'
import { useOpenNotification } from '../useOpenNotification'

/**
 * Semua notifikasi, terbaru dulu (PRD frontend 14). Berupa daftar berpaging, bukan tabel, agar
 * terbaca tanpa gulir mendatar di ponsel (ADR 0002 butir 28). Filter dan halaman ada di URL.
 */
const PAGE_SIZE = 20

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const notify = useNotify()
const { all } = useMarkRead()
const openNotification = useOpenNotification()

const unreadOnly = computed(() => route.query.unread === 'true')
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value > 0 ? value : 0
})
const list = useNotificationList(() => ({
  ...(unreadOnly.value ? { unread: true } : {}),
  page: page.value,
  size: PAGE_SIZE,
}))
const items = computed(() => list.data.value?.content ?? [])
const total = computed(() => list.data.value?.page?.totalElements ?? 0)
const hasUnread = computed(() => items.value.some((n) => !n.readAt))

function setQuery(patch: Record<string, string | undefined>): void {
  const query = Object.fromEntries(
    Object.entries({ ...route.query, ...patch }).filter(([, value]) => value != null),
  )
  void router.replace({ query })
}

function onUnreadOnly(value: boolean): void {
  setQuery({ unread: value ? 'true' : undefined, page: undefined })
}

function onPage(event: { page: number }): void {
  setQuery({ page: event.page > 0 ? String(event.page) : undefined })
}

async function markAll(): Promise<void> {
  try {
    await all.mutateAsync()
    notify.success(t('notifications.markedAll'))
  } catch (error) {
    notify.error(error)
  }
}
</script>

<template>
  <section class="page">
    <header class="page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.notifications') }}</h1>
      <Button
        :label="t('notifications.markAll')"
        icon="pi pi-check"
        severity="secondary"
        outlined
        size="small"
        :disabled="!hasUnread && !unreadOnly"
        :loading="all.isPending.value"
        @click="markAll"
      />
    </header>
    <div class="filters">
      <Checkbox
        :model-value="unreadOnly"
        binary
        input-id="unread-only"
        @update:model-value="onUnreadOnly"
      />
      <label for="unread-only">{{ t('notifications.unreadOnly') }}</label>
    </div>

    <ErrorState v-if="list.error.value" :error="list.error.value" @retry="list.refetch()" />
    <LoadingSkeleton v-else-if="list.isPending.value" :rows="4" />
    <EmptyState
      v-else-if="items.length === 0"
      icon="pi pi-bell"
      :title="unreadOnly ? t('notifications.emptyUnread') : t('notifications.empty')"
    />
    <template v-else>
      <ul class="list" :aria-label="t('notifications.listLabel')">
        <li v-for="item in items" :key="item.id">
          <button
            type="button"
            class="item"
            :class="{ unread: !item.readAt }"
            data-testid="notification-item"
            @click="openNotification(item)"
          >
            <span class="head">
              <span class="title">{{ item.title }}</span>
              <span v-if="!item.readAt" class="badge">{{ t('notifications.unread') }}</span>
            </span>
            <span class="body">{{ item.body }}</span>
            <span v-if="item.createdAt" class="when">
              <DateText :value="item.createdAt" /> <TimeText :value="item.createdAt" />
            </span>
          </button>
        </li>
      </ul>
      <Paginator
        v-if="total > PAGE_SIZE"
        :rows="PAGE_SIZE"
        :first="page * PAGE_SIZE"
        :total-records="total"
        template="PrevPageLink CurrentPageReport NextPageLink"
        current-page-report-template="{currentPage} / {totalPages}"
        @page="onPage"
      />
    </template>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
  max-width: 48rem;
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.page-head h1 {
  margin: 0;
}

.filters {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  display: grid;
  gap: var(--space-1);
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
  color: var(--c-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.item:hover,
.item:focus-visible {
  border-color: var(--c-primary);
}

.item.unread {
  border-left: 4px solid var(--c-primary);
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.title {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.unread .title {
  font-weight: 700;
}

.badge {
  padding: 0 var(--space-2);
  border-radius: var(--radius);
  background: var(--c-info-bg);
  color: var(--c-info-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.body {
  color: var(--c-text);
  overflow-wrap: anywhere;
}

.when {
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}
</style>
