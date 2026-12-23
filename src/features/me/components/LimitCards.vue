<script setup lang="ts">
import Message from 'primevue/message'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LimitsResponse } from '@/api/types'
import DateText from '@/shared/components/DateText.vue'
import DurationText from '@/shared/components/DurationText.vue'
import LimitMeter from '@/shared/components/LimitMeter.vue'
import { formatDate, lastDayTouchedWib } from '@/shared/util/time'

/**
 * Sisa batas jam terbang (PRD frontend 14): label dari API, terpakai dan sisa, jendela WIB.
 * Kru kabin (applicable=false) mendapat catatan, bukan kartu kosong.
 */
const props = defineProps<{ limits: LimitsResponse | undefined; asOf: string }>()
const { t } = useI18n()

const cards = computed(() =>
  (props.limits?.limits ?? []).map((limit) => ({
    key: limit.code ?? limit.label ?? '',
    label: limit.label ?? limit.code ?? '',
    used: limit.usedMinutes ?? 0,
    limit: limit.limitMinutes ?? 0,
    remaining: limit.remainingMinutes ?? 0,
    windowStart: limit.windowStart ?? null,
    windowLast: limit.windowEnd ? lastDayTouchedWib(limit.windowEnd) : null,
  })),
)
</script>

<template>
  <section class="limits" aria-labelledby="limits-title">
    <h2 id="limits-title" class="title">
      {{ t('me.limitsTitle', { date: formatDate(asOf) }) }}
    </h2>
    <Message
      v-if="limits && limits.applicable === false"
      severity="info"
      :closable="false"
      data-testid="cabin-note"
    >
      {{ t('me.cabinNote') }}
    </Message>
    <ul v-else class="cards">
      <li v-for="card in cards" :key="card.key" class="card" data-testid="limit-card">
        <h3 class="label">{{ card.label }}</h3>
        <LimitMeter :used="card.used / 60" :limit="card.limit / 60" :unit="t('me.hours')" />
        <dl class="numbers">
          <div>
            <dt>{{ t('me.used') }}</dt>
            <dd><DurationText :minutes="card.used" /></dd>
          </div>
          <div>
            <dt>{{ t('me.remaining') }}</dt>
            <dd class="remaining"><DurationText :minutes="card.remaining" /></dd>
          </div>
        </dl>
        <p v-if="card.windowStart && card.windowLast" class="window">
          {{ t('me.windowLabel') }}: <DateText :value="card.windowStart" /> –
          <DateText :value="card.windowLast" />
        </p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.limits {
  display: grid;
  gap: var(--space-3);
}

.title {
  margin: 0;
  font-size: var(--text-base);
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.card {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.label {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
}

.numbers {
  display: flex;
  gap: var(--space-6);
  margin: 0;
}

.numbers dt {
  color: var(--c-text-muted);
  font-size: var(--text-xs);
}

.numbers dd {
  margin: 0;
  font-weight: 600;
}

.remaining {
  font-size: var(--text-lg);
}

.window {
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-xs);
}

/* Ponsel: dua kolom ringkas agar agenda tetap dekat dengan bagian atas layar. */
@media (max-width: 767px) {
  .cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .card {
    gap: var(--space-1);
    padding: var(--space-2) var(--space-3);
  }

  .card :deep(.meter) {
    flex-wrap: wrap;
  }

  .card :deep(.track) {
    flex-basis: 100%;
  }

  .numbers {
    gap: var(--space-3);
  }

  .remaining {
    font-size: var(--text-base);
  }
}
</style>
