<script setup lang="ts">
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/errors'
import type { SwapRequestResponse } from '@/api/types'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import SwapCard from '../components/SwapCard.vue'
import { swapDirection } from '../model/swapRules'
import { useMySwaps, useSwapMutations } from '../queries/useSwaps'

/**
 * Tukar jadwal kru (PRD frontend 15): tab Masuk (rekan meminta saya) dan Keluar (permintaan
 * saya). Pengajuan baru dimulai dari tombol Tukar di kartu duty /me.
 */
type TabKey = 'incoming' | 'outgoing'
type Action = 'decline' | 'cancel'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const notify = useNotify()
const { actor } = usePermissions()
const list = useMySwaps()
const { accept, decline, cancel } = useSwapMutations()

const tab = computed<TabKey>({
  get: () => (route.query.tab === 'outgoing' ? 'outgoing' : 'incoming'),
  set: (value) =>
    void router.replace({
      query: { ...route.query, tab: value === 'incoming' ? undefined : value },
    }),
})
const all = computed(() => list.data.value ?? [])
const incoming = computed(() =>
  all.value.filter((s) => swapDirection(s, actor.value) === 'incoming'),
)
const outgoing = computed(() =>
  all.value.filter((s) => swapDirection(s, actor.value) === 'outgoing'),
)
const busy = computed(
  () => accept.isPending.value || decline.isPending.value || cancel.isPending.value,
)

const pending = ref<{ action: Action; swap: SwapRequestResponse } | null>(null)
const confirmOpen = computed({
  get: () => pending.value !== null,
  set: (open) => {
    if (!open) pending.value = null
  },
})

async function run(action: 'accept' | Action, swap: SwapRequestResponse): Promise<void> {
  if (!swap.id || swap.version == null) return
  const input = { id: swap.id, version: swap.version }
  try {
    if (action === 'accept') {
      await accept.mutateAsync(input)
      notify.success(t('swaps.accepted'))
    } else if (action === 'decline') {
      await decline.mutateAsync(input)
      notify.success(t('swaps.declined'))
    } else {
      await cancel.mutateAsync(input)
      notify.success(t('swaps.cancelled'))
    }
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    notify.error(error)
    await list.refetch()
  } finally {
    pending.value = null
  }
}

function confirm(): void {
  if (pending.value) void run(pending.value.action, pending.value.swap)
}
</script>

<template>
  <section class="page">
    <header class="page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.meSwaps') }}</h1>
      <p class="muted">{{ t('swaps.howToRequest') }}</p>
    </header>
    <ErrorState v-if="list.error.value" :error="list.error.value" @retry="list.refetch()" />
    <LoadingSkeleton v-else-if="list.isPending.value" :rows="3" />
    <Tabs v-else v-model:value="tab">
      <TabList :aria-label="t('swaps.tabsLabel')">
        <Tab value="incoming">{{ t('swaps.incoming', { n: incoming.length }) }}</Tab>
        <Tab value="outgoing">{{ t('swaps.outgoing', { n: outgoing.length }) }}</Tab>
      </TabList>
      <TabPanels>
        <TabPanel v-for="key in ['incoming', 'outgoing'] as const" :key="key" :value="key">
          <EmptyState
            v-if="(key === 'incoming' ? incoming : outgoing).length === 0"
            :title="key === 'incoming' ? t('swaps.emptyIncoming') : t('swaps.emptyOutgoing')"
          />
          <div v-else class="cards">
            <SwapCard
              v-for="swap in key === 'incoming' ? incoming : outgoing"
              :key="swap.id"
              :swap="swap"
              :actor="actor"
              :busy="busy"
              @accept="run('accept', swap)"
              @decline="pending = { action: 'decline', swap }"
              @cancel="pending = { action: 'cancel', swap }"
            />
          </div>
        </TabPanel>
      </TabPanels>
    </Tabs>
    <ConfirmDialog
      v-model:visible="confirmOpen"
      :title="pending?.action === 'decline' ? t('swaps.declineTitle') : t('swaps.cancelTitle')"
      :confirm-label="pending?.action === 'decline' ? t('swaps.decline') : t('swaps.cancelConfirm')"
      :loading="busy"
      danger
      @confirm="confirm"
    >
      <p>{{ pending?.action === 'decline' ? t('swaps.declineBody') : t('swaps.cancelBody') }}</p>
    </ConfirmDialog>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
  max-width: 48rem;
  min-width: 0;
}

.page-head {
  display: grid;
  gap: var(--space-1);
}

.page-head h1,
.page-head p {
  margin: 0;
}

.cards {
  display: grid;
  gap: var(--space-3);
}

.muted {
  color: var(--c-text-muted);
}

:deep(.p-tabpanels) {
  padding-inline: 0;
}
</style>
