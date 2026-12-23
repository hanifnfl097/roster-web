<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import Button from 'primevue/button'
import { watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { MAX_PAGE_SIZE } from '@/api/types'
import EmptyState from '@/shared/components/EmptyState.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import { useApis } from '@/shared/composables/useApis'
import { queryKeys } from '@/shared/query'
import { pickRosterPeriod } from '../model/pickRosterPeriod'

/**
 * /roster tanpa periode: periode DRAFT terbaru, atau yang terbaru bila tidak ada DRAFT, atau
 * keadaan kosong bila belum ada periode (PRD frontend 8).
 */
const { t } = useI18n()
const router = useRouter()
const { periods } = useApis()
const filters = { size: MAX_PAGE_SIZE, sort: 'startDate,desc' }
const query = useQuery({
  queryKey: queryKeys.periods(filters),
  queryFn: () => periods.list(filters),
})

watch(
  () => query.data.value,
  (page) => {
    const target = page ? pickRosterPeriod(page.content ?? []) : null
    if (target?.id) void router.replace({ name: 'period-roster', params: { periodId: target.id } })
  },
  { immediate: true },
)
</script>

<template>
  <section class="page">
    <h1 tabindex="-1" data-page-heading>{{ t('pages.roster') }}</h1>
    <ErrorState v-if="query.error.value" :error="query.error.value" @retry="query.refetch()" />
    <EmptyState
      v-else-if="query.data.value && (query.data.value.content ?? []).length === 0"
      :title="t('rosterUi.noPeriods')"
      :body="t('rosterUi.noPeriodsBody')"
    />
    <LoadingSkeleton v-else :rows="4" />
    <Button
      v-if="query.data.value && (query.data.value.content ?? []).length === 0"
      :label="t('rosterUi.goToPeriods')"
      class="go"
      @click="router.push({ name: 'periods' })"
    />
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
}

.go {
  justify-self: start;
}
</style>
