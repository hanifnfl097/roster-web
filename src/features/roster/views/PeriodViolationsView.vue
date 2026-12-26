<script setup lang="ts">
import Select from 'primevue/select'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import type { Severity, Violation } from '@/api/types'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import ViolationList from '@/shared/components/ViolationList.vue'
import { isUuid } from '@/shared/util/uuid'
import { usePeriod, usePeriodViolations } from '../queries/useRosterQueries'

const props = defineProps<{ periodId: string }>()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const SEVERITIES: readonly Severity[] = ['ERROR', 'WARNING']
const CODE_PATTERN = /^[A-Z0-9_]{1,64}$/

// Filter di URL; nilai tidak valid dibuang diam-diam (PRD frontend 8).
const severity = computed<Severity | null>(() => {
  const v = route.query.severity
  return typeof v === 'string' && (SEVERITIES as readonly string[]).includes(v)
    ? (v as Severity)
    : null
})
const code = computed(() => {
  const v = route.query.code
  return typeof v === 'string' && CODE_PATTERN.test(v) ? v : null
})
const crewId = computed(() => {
  const v = route.query.crew
  return typeof v === 'string' && isUuid(v) ? v : null
})

const period = usePeriod(() => props.periodId)
const all = usePeriodViolations(() => props.periodId)
const filtered = usePeriodViolations(
  () => props.periodId,
  computed(() => ({
    severity: severity.value ?? undefined,
    code: code.value ?? undefined,
    crewMemberId: crewId.value ?? undefined,
  })),
)

const severityOptions = computed(() => [
  { value: 'ERROR', label: t('status.severity.ERROR') },
  { value: 'WARNING', label: t('status.severity.WARNING') },
])
const codeOptions = computed(() =>
  [...new Set((all.data.value?.violations ?? []).flatMap((v) => (v.code ? [v.code] : [])))]
    .sort()
    .map((value) => ({ value, label: value })),
)
const crewOptions = computed(() => {
  const seen = new Map<string, string>()
  for (const v of all.data.value?.violations ?? []) {
    if (v.crew?.id) seen.set(v.crew.id, `${v.crew.fullName ?? ''} (${v.crew.employeeNo ?? ''})`)
  }
  return [...seen.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label))
})

function setQuery(patch: LocationQueryRaw): void {
  const query = Object.fromEntries(
    Object.entries({ ...route.query, ...patch }).filter(([, value]) => value != null),
  )
  void router.replace({ query })
}

function open(violation: Violation): void {
  void router.push({
    name: 'period-roster',
    params: { periodId: props.periodId },
    query: {
      pairing: violation.pairingIds?.[0] ?? undefined,
      crew: violation.crew?.id ?? undefined,
    },
  })
}
</script>

<template>
  <section class="page">
    <header class="head">
      <div>
        <h1 tabindex="-1" data-page-heading>{{ t('pages.periodViolations') }}</h1>
        <p class="muted">{{ period.data.value?.name }}</p>
      </div>
      <RouterLink :to="{ name: 'period-roster', params: { periodId } }" class="link">
        {{ t('rosterUi.backToRoster') }}
      </RouterLink>
    </header>

    <div class="filters" role="group" :aria-label="t('rosterUi.list.filters')">
      <span class="filter-field">
        <label id="violations-severity-label" for="violations-severity">{{
          t('rosterUi.violations.severity')
        }}</label>
        <Select
          :model-value="severity"
          input-id="violations-severity"
          aria-labelledby="violations-severity-label"
          :options="severityOptions"
          option-label="label"
          option-value="value"
          show-clear
          :placeholder="t('rosterUi.list.all')"
          @update:model-value="setQuery({ severity: $event ?? undefined })"
        />
      </span>
      <span class="filter-field">
        <label id="violations-code-label" for="violations-code">{{
          t('rosterUi.violations.code')
        }}</label>
        <Select
          :model-value="code"
          input-id="violations-code"
          aria-labelledby="violations-code-label"
          :options="codeOptions"
          option-label="label"
          option-value="value"
          show-clear
          filter
          :placeholder="t('rosterUi.list.all')"
          @update:model-value="setQuery({ code: $event ?? undefined })"
        />
      </span>
      <span class="filter-field">
        <label id="violations-crew-label" for="violations-crew">{{
          t('rosterUi.violations.crew')
        }}</label>
        <Select
          :model-value="crewId"
          input-id="violations-crew"
          aria-labelledby="violations-crew-label"
          :options="crewOptions"
          option-label="label"
          option-value="value"
          show-clear
          filter
          :placeholder="t('rosterUi.list.all')"
          @update:model-value="setQuery({ crew: $event ?? undefined })"
        />
      </span>
      <span v-if="filtered.data.value" class="muted tabular">{{
        t('violations.counts', {
          errors: filtered.data.value.errors ?? 0,
          warnings: filtered.data.value.warnings ?? 0,
        })
      }}</span>
    </div>

    <ErrorState
      v-if="filtered.error.value"
      :error="filtered.error.value"
      @retry="filtered.refetch()"
    />
    <LoadingSkeleton v-else-if="!filtered.data.value" :rows="6" />
    <ViolationList
      v-else
      :violations="filtered.data.value.violations ?? []"
      groupable
      interactive
      @select="open"
    />
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-3);
}

.head h1 {
  margin: 0;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-3);
}

.link {
  color: var(--c-primary);
  font-weight: 600;
}

.muted {
  margin: 0;
  color: var(--c-text-muted);
}
</style>
