<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import type { LeaveConflict } from '@/api/types'
import TimeText from '@/shared/components/TimeText.vue'
import { usePeriodList } from '@/shared/composables/usePeriodList'
import { POSITION_LABEL_KEYS } from '@/shared/util/domainLabels'
import { toWibDate } from '@/shared/util/time'
import { periodIdForDate } from '../model/leaveRules'

/** Penugasan yang bertabrakan dengan rentang cuti, dalam WIB; tautan roster untuk scheduler. */
const props = withDefaults(
  defineProps<{ conflicts: readonly LeaveConflict[]; linkToRoster?: boolean }>(),
  { linkToRoster: false },
)
const { t } = useI18n()
const periodList = usePeriodList()
const periods = computed(() => periodList.data.value?.content ?? [])

function rosterLink(conflict: LeaveConflict) {
  if (!props.linkToRoster || !conflict.spanStart || !conflict.pairingId) return null
  const periodId = periodIdForDate(periods.value, toWibDate(conflict.spanStart))
  return periodId
    ? { name: 'period-roster', params: { periodId }, query: { pairing: conflict.pairingId } }
    : null
}
const rows = computed(() =>
  props.conflicts.map((conflict, i) => ({
    key: conflict.assignmentId ?? `${conflict.pairingCode}-${i}`,
    conflict,
    link: rosterLink(conflict),
  })),
)
</script>

<template>
  <ul class="conflicts" data-testid="leave-conflicts">
    <li v-for="{ key, conflict, link } in rows" :key="key">
      <RouterLink v-if="link" :to="link" class="code">{{ conflict.pairingCode }}</RouterLink>
      <span v-else class="code">{{ conflict.pairingCode }}</span>
      <span v-if="conflict.position">{{ t(POSITION_LABEL_KEYS[conflict.position]) }}</span>
      <span v-if="conflict.spanStart && conflict.spanEnd" class="muted">
        <TimeText :value="conflict.spanStart" mode="datetime" /> –
        <TimeText :value="conflict.spanEnd" mode="datetime" />
      </span>
    </li>
  </ul>
</template>

<style scoped>
.conflicts {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.conflicts li {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.code {
  font-weight: 700;
}

a.code {
  color: var(--c-primary);
}

.muted {
  color: var(--c-text-muted);
}
</style>
