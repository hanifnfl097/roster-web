<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { QualificationResponse } from '@/api/types'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import DateText from '@/shared/components/DateText.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { useReferenceOptions } from '@/shared/composables/useReferenceData'
import { useCrewMutations, useQualifications } from '../queries/useCrew'
import QualificationDialog from './QualificationDialog.vue'

/** Tab Kualifikasi (PRD frontend 13): type rating; ADMIN menambah dan menghapus. */
const props = defineProps<{ crewId: string }>()
const { t } = useI18n()
const notify = useNotify()
const { can } = usePermissions()
const refData = useReferenceOptions()
const list = useQualifications(() => props.crewId, true)
const { removeQualification } = useCrewMutations()
const addOpen = ref(false)
const removing = ref<QualificationResponse | null>(null)
const confirmOpen = ref(false)

function askRemove(row: QualificationResponse): void {
  removing.value = row
  confirmOpen.value = true
}

async function remove(): Promise<void> {
  const row = removing.value
  if (!row?.id) return
  try {
    await removeQualification.mutateAsync({
      crewId: props.crewId,
      id: row.id,
      version: row.version ?? 0,
    })
    notify.success(t('crew.qualificationRemoved'))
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
    <div v-if="can('editCrewData')">
      <Button :label="t('crew.addQualification')" icon="pi pi-plus" @click="addOpen = true" />
    </div>
    <PagedTable
      :value="list.data.value ?? []"
      :label="t('crew.qualificationsLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      @retry="list.refetch()"
    >
      <Column :header="t('crew.aircraftType')">
        <template #body="{ data }">{{ refData.typeCode(data.aircraftTypeId) }}</template>
      </Column>
      <Column :header="t('crew.validFrom')">
        <template #body="{ data }"><DateText :value="data.validFrom" /></template>
      </Column>
      <Column :header="t('crew.validUntil')">
        <template #body="{ data }">
          <DateText v-if="data.validUntil" :value="data.validUntil" />
          <span v-else>{{ t('crew.noExpiry') }}</span>
        </template>
      </Column>
      <Column v-if="can('editCrewData')" :header="t('crew.actions')">
        <template #body="{ data }">
          <Button
            :label="t('crew.remove')"
            :aria-label="
              t('crew.removeQualificationFor', { type: refData.typeCode(data.aircraftTypeId) })
            "
            severity="danger"
            text
            size="small"
            @click="askRemove(data)"
          />
        </template>
      </Column>
      <template #empty>
        <EmptyState :title="t('crew.qualificationsEmpty')" />
      </template>
    </PagedTable>
    <QualificationDialog v-model:visible="addOpen" :crew-id="crewId" />
    <ConfirmDialog
      v-model:visible="confirmOpen"
      :title="t('crew.removeQualificationTitle')"
      :confirm-label="t('crew.remove')"
      danger
      :loading="removeQualification.isPending.value"
      @confirm="remove"
    >
      {{ t('crew.removeQualificationBody', { type: refData.typeCode(removing?.aircraftTypeId) }) }}
    </ConfirmDialog>
  </div>
</template>

<style scoped>
.tab {
  display: grid;
  gap: var(--space-3);
}
</style>
