<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import Select from 'primevue/select'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useApis } from '@/shared/composables/useApis'
import { queryKeys } from '@/shared/query'
import { MAX_PAGE_SIZE } from '@/api/types'

/** Memilih periode dan menulis periodId ke rute yang sedang dibuka (PRD frontend 9). */
const { periods } = useApis()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const query = useQuery({
  queryKey: queryKeys.periods({ size: MAX_PAGE_SIZE, sort: 'startDate,desc' }),
  queryFn: () => periods.list({ size: MAX_PAGE_SIZE, sort: 'startDate,desc' }),
})
const options = computed(() =>
  (query.data.value?.content ?? []).map((p) => ({ value: p.id, label: p.name })),
)
const selected = computed({
  get: () => (typeof route.params.periodId === 'string' ? route.params.periodId : null),
  set: (periodId) => {
    if (periodId && route.name) void router.push({ name: route.name, params: { periodId } })
  },
})
</script>

<template>
  <div class="picker">
    <label for="period-picker" class="label">{{ t('dialogs.periodPicker') }}</label>
    <Select
      v-model="selected"
      input-id="period-picker"
      :aria-label="t('dialogs.periodPicker')"
      :options="options"
      option-label="label"
      option-value="value"
      :placeholder="t('dialogs.periodPickerPlaceholder')"
      :loading="query.isPending.value"
      class="select"
    />
  </div>
</template>

<style scoped>
.picker {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.label {
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.select {
  min-width: 12rem;
}
</style>
