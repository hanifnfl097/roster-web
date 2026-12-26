<script setup lang="ts">
import Button from 'primevue/button'
import { inject } from 'vue'
import { useI18n } from 'vue-i18n'
import DurationText from '@/shared/components/DurationText.vue'
import TimeText from '@/shared/components/TimeText.vue'
import { POSITION_LABEL_KEYS } from '@/shared/util/domainLabels'
import type { AgendaDuty } from '../model/buildAgenda'
import { SWAP_ACTION } from '../model/swapAction'

/** Kartu satu duty: kode, posisi, lapor dan bebas tugas, rute, leg, lencana waktu (PRD 14). */
defineProps<{ duty: AgendaDuty }>()
const { t } = useI18n()
const swap = inject(SWAP_ACTION, null)
</script>

<template>
  <article class="duty" data-testid="duty-card">
    <header class="head">
      <span class="code">{{ duty.pairingCode }}</span>
      <span v-if="duty.position" class="position">{{ t(POSITION_LABEL_KEYS[duty.position]) }}</span>
      <span class="muted">{{ t('me.duty', { n: duty.dutyNo }) }}</span>
    </header>
    <p class="times">
      <span>{{ t('me.report') }} <TimeText :value="duty.report" /></span>
      <span>
        {{ t('me.release') }} <TimeText :value="duty.release" />
        <span v-if="duty.releaseDayOffset > 0" class="next-day">{{ t('me.nextDay') }}</span>
      </span>
    </p>
    <p class="route">{{ duty.route }}</p>
    <ul class="legs">
      <li v-for="leg in duty.legs" :key="`${leg.flightNo}-${leg.departure}`">
        <span class="flight-no">{{ leg.flightNo }}</span>
        <span>{{ leg.origin }}–{{ leg.destination }}</span>
        <span class="muted">
          <TimeText v-if="leg.departure" :value="leg.departure" /> –
          <TimeText v-if="leg.arrival" :value="leg.arrival" />
        </span>
      </li>
    </ul>
    <section v-if="duty.crewmates.length" class="crewmates">
      <p class="crewmates-title" aria-hidden="true">{{ t('me.crewmates') }}</p>
      <ul :aria-label="t('me.crewmates')">
        <li v-for="mate in duty.crewmates" :key="mate.employeeNo">
          <template v-if="mate.position">
            <span class="mate-position">{{ t(POSITION_LABEL_KEYS[mate.position]) }}</span> ·
          </template>
          {{ mate.fullName }} · <span class="muted">{{ mate.employeeNo }}</span>
        </li>
      </ul>
    </section>
    <p class="badges">
      <span class="badge">{{ t('me.fdp') }} <DurationText :minutes="duty.fdpMinutes" /></span>
      <span class="badge">{{ t('me.flight') }} <DurationText :minutes="duty.flightMinutes" /></span>
    </p>
    <div v-if="swap?.canSwap(duty)" class="swap">
      <Button
        :label="t('me.swap')"
        :aria-label="t('me.swapPairing', { code: duty.pairingCode })"
        icon="pi pi-sync"
        size="small"
        severity="secondary"
        outlined
        @click="swap.open(duty)"
      />
    </div>
  </article>
</template>

<style scoped>
.duty {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--c-border);
  border-left: 4px solid var(--c-primary);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2);
}

.code {
  font-weight: 700;
}

.position {
  font-size: var(--text-sm);
}

.times {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin: 0;
  font-weight: 600;
}

.next-day {
  color: var(--c-warning-text);
  font-size: var(--text-xs);
}

.route {
  margin: 0;
  overflow-wrap: anywhere;
}

.legs {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  font-size: var(--text-sm);
  list-style: none;
}

.legs li {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.flight-no {
  font-weight: 600;
}

.crewmates {
  display: grid;
  gap: 2px;
}

.crewmates-title {
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.crewmates ul {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  font-size: var(--text-sm);
  list-style: none;
}

.crewmates li {
  overflow-wrap: anywhere;
}

.mate-position {
  font-weight: 600;
}

.badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
}

.badge {
  padding: 0 var(--space-2);
  border-radius: var(--radius);
  background: var(--c-neutral-bg);
  color: var(--c-neutral-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.muted {
  color: var(--c-text-muted);
}

.swap {
  display: flex;
  justify-content: flex-end;
}
</style>
