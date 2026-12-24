<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CredentialResponse } from '@/api/types'
import DateText from '@/shared/components/DateText.vue'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import { usePermissions } from '@/shared/composables/usePermissions'
import { CREDENTIAL_LABEL_KEYS, credentialTone } from '../model/crewRules'
import { useCredentials } from '../queries/useCrew'
import CredentialDialog from './CredentialDialog.vue'

/**
 * Tab Kredensial (PRD frontend 13): sisa hari dari daysUntilExpiry. Nada warna hanya tampilan;
 * pelanggaran kredensial ditentukan backend.
 */
const props = defineProps<{ crewId: string }>()
const { t } = useI18n()
const { can } = usePermissions()
const list = useCredentials(() => props.crewId, true)
const dialogOpen = ref(false)
const editing = ref<CredentialResponse | null>(null)

function openAdd(): void {
  editing.value = null
  dialogOpen.value = true
}
function openEdit(row: CredentialResponse): void {
  editing.value = row
  dialogOpen.value = true
}
function typeLabel(row: CredentialResponse): string {
  return row.type ? t(CREDENTIAL_LABEL_KEYS[row.type]) : ''
}
function daysText(days: number | undefined): string {
  if (days == null) return ''
  return days < 0 ? t('crew.expiredDays', { n: -days }) : t('crew.daysLeft', { n: days })
}
</script>

<template>
  <div class="tab">
    <div v-if="can('editCrewData')">
      <Button :label="t('crew.addCredential')" icon="pi pi-plus" @click="openAdd" />
    </div>
    <PagedTable
      :value="list.data.value ?? []"
      :label="t('crew.credentialsLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      @retry="list.refetch()"
    >
      <Column :header="t('crew.credentialTypeLabel')">
        <template #body="{ data }">{{ typeLabel(data) }}</template>
      </Column>
      <Column :header="t('crew.referenceNo')">
        <template #body="{ data }">{{ data.referenceNo ?? '–' }}</template>
      </Column>
      <Column :header="t('crew.validFrom')">
        <template #body="{ data }"><DateText :value="data.validFrom" /></template>
      </Column>
      <Column :header="t('crew.validUntil')">
        <template #body="{ data }"><DateText :value="data.validUntil" /></template>
      </Column>
      <Column :header="t('crew.remaining')">
        <template #body="{ data }">
          <span
            class="days"
            :class="`tone-${credentialTone(data.daysUntilExpiry)}`"
            data-testid="credential-days"
          >
            {{ daysText(data.daysUntilExpiry) }}
          </span>
        </template>
      </Column>
      <Column v-if="can('editCrewData')" :header="t('crew.actions')">
        <template #body="{ data }">
          <Button
            :label="t('crew.renew')"
            :aria-label="t('crew.renewFor', { type: typeLabel(data) })"
            text
            size="small"
            @click="openEdit(data)"
          />
        </template>
      </Column>
      <template #empty>
        <EmptyState :title="t('crew.credentialsEmpty')" />
      </template>
    </PagedTable>
    <CredentialDialog
      v-model:visible="dialogOpen"
      :crew-id="crewId"
      :credential="editing"
      @reload="list.refetch()"
    />
  </div>
</template>

<style scoped>
.tab {
  display: grid;
  gap: var(--space-3);
}

.days {
  padding: 0 var(--space-2);
  border-radius: var(--radius);
  font-weight: 600;
  white-space: nowrap;
}

.tone-success {
  color: var(--c-success-text);
}

.tone-warning {
  background: var(--c-warning-bg);
  color: var(--c-warning-text);
}

.tone-error {
  background: var(--c-error-bg);
  color: var(--c-error-text);
}
</style>
