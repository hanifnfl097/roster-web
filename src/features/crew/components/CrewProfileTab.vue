<script setup lang="ts">
import Button from 'primevue/button'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CrewMemberResponse } from '@/api/types'
import DateText from '@/shared/components/DateText.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import { usePermissions } from '@/shared/composables/usePermissions'
import { useReferenceOptions } from '@/shared/composables/useReferenceData'
import { positionLabelKey } from '@/shared/util/domainLabels'
import { ROLE_GROUP_LABEL_KEYS } from '../model/crewRules'
import CrewFormDialog from './CrewFormDialog.vue'

/** Tab Profil (PRD frontend 13): tampilan baca, dan formulir ubah untuk ADMIN. */
defineProps<{ member: CrewMemberResponse }>()
const emit = defineEmits<{ reload: [] }>()
const { t } = useI18n()
const { can } = usePermissions()
const refData = useReferenceOptions()
const editOpen = ref(false)

function positionLabel(value: string | undefined): string {
  const key = positionLabelKey(value)
  return key ? t(key) : ''
}
</script>

<template>
  <div class="tab">
    <dl class="facts">
      <dt>{{ t('crew.employeeNo') }}</dt>
      <dd>{{ member.employeeNo }}</dd>
      <dt>{{ t('crew.fullName') }}</dt>
      <dd>{{ member.fullName }}</dd>
      <dt>{{ t('crew.group') }}</dt>
      <dd>{{ member.roleGroup ? t(ROLE_GROUP_LABEL_KEYS[member.roleGroup]) : '' }}</dd>
      <dt>{{ t('crew.position') }}</dt>
      <dd>{{ positionLabel(member.position) }}</dd>
      <dt>{{ t('crew.base') }}</dt>
      <dd>{{ refData.airportCode(member.baseAirportId) }}</dd>
      <dt>{{ t('crew.hiredOn') }}</dt>
      <dd><DateText v-if="member.hiredOn" :value="member.hiredOn" /></dd>
      <dt>{{ t('crew.statusLabel') }}</dt>
      <dd><StatusBadge kind="crew" :value="member.status" /></dd>
    </dl>
    <p class="note">{{ t('crew.deactivateNote') }}</p>
    <div v-if="can('editCrewData')">
      <Button :label="t('crew.editProfile')" icon="pi pi-pencil" @click="editOpen = true" />
    </div>
    <CrewFormDialog v-model:visible="editOpen" :crew="member" @reload="emit('reload')" />
  </div>
</template>

<style scoped>
.tab {
  display: grid;
  gap: var(--space-3);
}

.facts {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--space-2) var(--space-4);
  margin: 0;
}

dt {
  color: var(--c-text-muted);
}

dd {
  margin: 0;
}

.note {
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}
</style>
