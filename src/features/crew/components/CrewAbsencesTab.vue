<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AbsenceResponse } from '@/api/types'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import DateText from '@/shared/components/DateText.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { absenceLabelKey } from '@/shared/util/domainLabels'
import { isFromLeave } from '../model/crewRules'
import { useCrewAbsences, useCrewMutations } from '../queries/useCrew'
import AbsenceDialog from './AbsenceDialog.vue'

/**
 * Tab Absensi (PRD frontend 13): ADMIN dan SCHEDULER menambah dan menghapus absensi manual.
 * Absensi dari cuti yang disetujui tidak punya tombol hapus dan diberi keterangan.
 */
const props = defineProps<{ crewId: string }>()
const { t } = useI18n()
const notify = useNotify()
const { can } = usePermissions()
const from = ref('')
const to = ref('')
const range = computed(() => ({ from: from.value || undefined, to: to.value || undefined }))
const list = useCrewAbsences(() => props.crewId, range, true)
const { removeAbsence } = useCrewMutations()
const addOpen = ref(false)
const removing = ref<AbsenceResponse | null>(null)
const confirmOpen = ref(false)

function typeLabel(type: string | undefined): string {
  const key = absenceLabelKey(type)
  return key ? t(key) : ''
}
function askRemove(row: AbsenceResponse): void {
  removing.value = row
  confirmOpen.value = true
}
async function remove(): Promise<void> {
  const row = removing.value
  if (!row?.id) return
  try {
    await removeAbsence.mutateAsync({ crewId: props.crewId, id: row.id, version: row.version ?? 0 })
    notify.success(t('crew.absenceRemoved'))
  } catch (error) {
    notify.error(error)
    void list.refetch()
  } finally {
    confirmOpen.value = false
  }
}
</script>

<template>
  <div class="tab">
    <div class="list-filters">
      <div class="filter-field">
        <label for="absence-filter-from">{{ t('crew.from') }}</label>
        <InputText id="absence-filter-from" v-model="from" type="date" />
      </div>
      <div class="filter-field">
        <label for="absence-filter-to">{{ t('crew.to') }}</label>
        <InputText id="absence-filter-to" v-model="to" type="date" />
      </div>
      <Button
        v-if="can('editAbsences')"
        :label="t('crew.addAbsence')"
        icon="pi pi-plus"
        @click="addOpen = true"
      />
    </div>
    <PagedTable
      :value="list.data.value ?? []"
      :label="t('crew.absencesLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      @retry="list.refetch()"
    >
      <Column :header="t('crew.absenceType')">
        <template #body="{ data }">{{ typeLabel(data.type) }}</template>
      </Column>
      <Column :header="t('crew.startDate')">
        <template #body="{ data }"><DateText :value="data.startDate" /></template>
      </Column>
      <Column :header="t('crew.endDate')">
        <template #body="{ data }"><DateText :value="data.endDate" /></template>
      </Column>
      <Column :header="t('crew.note')">
        <template #body="{ data }">{{ data.note ?? '' }}</template>
      </Column>
      <Column v-if="can('editAbsences')" :header="t('crew.actions')">
        <template #body="{ data }">
          <span v-if="isFromLeave(data)" class="from-leave" data-testid="absence-from-leave">
            {{ t('crew.fromLeave') }}
          </span>
          <Button
            v-else
            :label="t('crew.remove')"
            :aria-label="t('crew.removeAbsenceFor', { type: typeLabel(data.type) })"
            severity="danger"
            text
            size="small"
            @click="askRemove(data)"
          />
        </template>
      </Column>
      <template #empty>
        <EmptyState :title="t('crew.absencesEmpty')" />
      </template>
    </PagedTable>
    <AbsenceDialog v-model:visible="addOpen" :crew-id="crewId" />
    <ConfirmDialog
      v-model:visible="confirmOpen"
      :title="t('crew.removeAbsenceTitle')"
      :confirm-label="t('crew.remove')"
      danger
      :loading="removeAbsence.isPending.value"
      @confirm="remove"
    >
      {{ t('crew.removeAbsenceBody') }}
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.tab {
  display: grid;
  gap: var(--space-3);
}

.from-leave {
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}
</style>
