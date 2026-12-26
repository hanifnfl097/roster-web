<script setup lang="ts">
import Select from 'primevue/select'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LeaveStatus } from '@/api/types'
import { STATUS_LABELS } from '@/shared/util/statusLabels'

/** Filter status cuti; null berarti semua status (ditampilkan sebagai pilihan "Semua status"). */
const model = defineModel<LeaveStatus | null>({ required: true })
const { t } = useI18n()
const ALL = 'ALL'
const options = computed(() => [
  { value: ALL, label: t('leave.allStatuses') },
  ...Object.entries(STATUS_LABELS.leave).map(([value, label]) => ({
    value,
    label: t(label.labelKey),
  })),
])
const selected = computed<string>({
  get: () => model.value ?? ALL,
  set: (value) => {
    model.value = value === ALL ? null : (value as LeaveStatus)
  },
})
</script>

<template>
  <span class="filter-field">
    <label id="leave-status-filter-label" for="leave-status-filter">{{
      t('leave.statusFilter')
    }}</label>
    <Select
      v-model="selected"
      input-id="leave-status-filter"
      aria-labelledby="leave-status-filter-label"
      :options="options"
      option-label="label"
      option-value="value"
    />
  </span>
</template>
