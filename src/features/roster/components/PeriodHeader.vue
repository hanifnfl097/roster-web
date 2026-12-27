<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api/errors'
import type { PeriodResponse, PeriodSummary, Violation } from '@/api/types'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import DateText from '@/shared/components/DateText.vue'
import ReasonDialog from '@/shared/components/ReasonDialog.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import VersionConflictDialog from '@/shared/components/VersionConflictDialog.vue'
import ViolationList from '@/shared/components/ViolationList.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { usePermissions } from '@/shared/composables/usePermissions'
import { useIdempotencyKey } from '@/shared/query'
import { describeError } from '@/shared/util/describeError'
import { usePeriodActions, usePeriodReload } from '../queries/useRosterMutations'

/** Panjang alasan buka kembali dari kontrak (PeriodReopenRequest.reason: 5 sampai 200). */
const REOPEN_MIN = 5
const REOPEN_MAX = 200

const props = defineProps<{
  period: PeriodResponse
  summary: PeriodSummary | null
  /** Tampilkan tombol Auto-suggest (fitur solver, FM3). */
  solverEnabled?: boolean
}>()
const emit = defineEmits<{ showErrors: []; recheck: []; showViolations: [] }>()
const { t } = useI18n()
const router = useRouter()
const { can } = usePermissions()
const notify = useNotify()
const reload = usePeriodReload()
const { publish, reopen, archive } = usePeriodActions()
const publishKey = useIdempotencyKey()

const status = computed(() => props.period.status)
const unfilled = computed(() => {
  const slots = props.summary?.slots
  return Math.max(0, (slots?.required ?? 0) - (slots?.filled ?? 0))
})

const publishOpen = ref(false)
const blockedOpen = ref(false)
const blocking = ref<Violation[]>([])
const reopenOpen = ref(false)
const archiveOpen = ref(false)
const conflictOpen = ref(false)

function openSolver(): void {
  if (props.period.id)
    void router.push({ name: 'period-solver', params: { periodId: props.period.id } })
}

function openPublish(): void {
  publishKey.reset()
  publishOpen.value = true
}

async function onActionError(error: unknown): Promise<void> {
  if (!(error instanceof ApiError)) {
    notify.error(error)
    return
  }
  const presentation = describeError(error)
  if (presentation.kind === 'violations') {
    blocking.value = presentation.violations
    publishOpen.value = false
    blockedOpen.value = true
    return
  }
  if (presentation.kind === 'version-conflict') {
    conflictOpen.value = true
    return
  }
  notify.error(error)
  if (presentation.kind === 'toast' && presentation.reload) await reload()
}

async function doPublish(): Promise<void> {
  const id = props.period.id
  if (!id) return
  const input = { id, version: props.period.version ?? 0 }
  try {
    await publish.mutateAsync({ ...input, idempotencyKey: publishKey.keyFor(input) })
    publishKey.settle()
    publishOpen.value = false
    notify.success(t('rosterUi.actions.published', { name: props.period.name }))
  } catch (error) {
    publishKey.settle(error)
    await onActionError(error)
  }
}

async function doReopen(reason: string): Promise<void> {
  if (!props.period.id) return
  try {
    await reopen.mutateAsync({ id: props.period.id, version: props.period.version ?? 0, reason })
    reopenOpen.value = false
    notify.success(t('rosterUi.actions.reopened', { name: props.period.name }))
  } catch (error) {
    reopenOpen.value = false
    await onActionError(error)
  }
}

async function doArchive(): Promise<void> {
  if (!props.period.id) return
  try {
    await archive.mutateAsync({ id: props.period.id, version: props.period.version ?? 0 })
    archiveOpen.value = false
    notify.success(t('rosterUi.actions.archived', { name: props.period.name }))
  } catch (error) {
    archiveOpen.value = false
    await onActionError(error)
  }
}

async function onConflictReload(): Promise<void> {
  conflictOpen.value = false
  await reload()
}

function showInRoster(): void {
  blockedOpen.value = false
  emit('showViolations')
}
</script>

<template>
  <header class="period-header">
    <div class="title-row">
      <div>
        <h1 tabindex="-1" data-page-heading>{{ period.name }}</h1>
        <p class="range">
          <DateText v-if="period.startDate" :value="period.startDate" /> –
          <DateText v-if="period.endDate" :value="period.endDate" />
          <StatusBadge kind="period" :value="period.status" />
        </p>
      </div>
      <div class="actions">
        <Button
          :label="t('rosterUi.actions.recheck')"
          icon="pi pi-refresh"
          severity="secondary"
          outlined
          @click="emit('recheck')"
        />
        <Button
          v-if="solverEnabled && can('runSolver') && status === 'DRAFT'"
          :label="t('rosterUi.actions.autoSuggest')"
          icon="pi pi-bolt"
          severity="secondary"
          outlined
          @click="openSolver"
        />
        <Button
          v-if="can('publishPeriod') && status === 'DRAFT'"
          :label="t('rosterUi.actions.publish')"
          icon="pi pi-send"
          @click="openPublish"
        />
        <Button
          v-if="can('reopenPeriod') && status === 'PUBLISHED'"
          :label="t('rosterUi.actions.reopen')"
          icon="pi pi-undo"
          severity="secondary"
          @click="reopenOpen = true"
        />
        <Button
          v-if="can('archivePeriod') && status === 'PUBLISHED'"
          :label="t('rosterUi.actions.archive')"
          icon="pi pi-box"
          severity="secondary"
          outlined
          @click="archiveOpen = true"
        />
      </div>
    </div>

    <dl v-if="summary" class="stats">
      <div class="stat">
        <dt>{{ t('rosterUi.summary.pairings') }}</dt>
        <dd class="tabular" data-testid="stat-pairings">{{ summary.pairings ?? 0 }}</dd>
      </div>
      <div class="stat">
        <dt>{{ t('rosterUi.summary.slots') }}</dt>
        <dd class="tabular" data-testid="stat-slots">
          {{
            t('rosterUi.summary.slotsValue', {
              filled: summary.slots?.filled ?? 0,
              required: summary.slots?.required ?? 0,
            })
          }}
        </dd>
      </div>
      <div class="stat" :class="{ 'tone-error': (summary.errors ?? 0) > 0 }">
        <dt>{{ t('rosterUi.summary.errors') }}</dt>
        <dd>
          <button
            type="button"
            class="stat-button tabular"
            data-testid="stat-errors"
            :aria-label="t('rosterUi.summary.errorsAria', { n: summary.errors ?? 0 })"
            @click="emit('showErrors')"
          >
            {{ summary.errors ?? 0 }}
          </button>
        </dd>
      </div>
      <div class="stat" :class="{ 'tone-warning': (summary.warnings ?? 0) > 0 }">
        <dt>{{ t('rosterUi.summary.warnings') }}</dt>
        <dd class="tabular" data-testid="stat-warnings">{{ summary.warnings ?? 0 }}</dd>
      </div>
    </dl>

    <ConfirmDialog
      v-model:visible="publishOpen"
      :title="t('rosterUi.actions.publishTitle', { name: period.name })"
      :confirm-label="t('rosterUi.actions.publish')"
      :loading="publish.isPending.value"
      @confirm="doPublish"
    >
      <p>
        {{
          t('rosterUi.actions.publishSummary', {
            errors: summary?.errors ?? 0,
            warnings: summary?.warnings ?? 0,
            unfilled,
          })
        }}
      </p>
      <p>{{ t('rosterUi.actions.publishConsequence') }}</p>
      <p class="muted">{{ t('rosterUi.actions.publishGuide') }}</p>
    </ConfirmDialog>

    <Dialog
      v-model:visible="blockedOpen"
      modal
      :header="t('rosterUi.actions.blockedTitle')"
      :style="{ width: '44rem', maxWidth: '96vw' }"
    >
      <div class="blocked" data-testid="publish-blocked">
        <p>{{ t('rosterUi.actions.blockedBody', { n: blocking.length }) }}</p>
        <ViolationList :violations="blocking" groupable />
      </div>
      <template #footer>
        <Button
          :label="t('rosterUi.actions.close')"
          severity="secondary"
          text
          @click="blockedOpen = false"
        />
        <Button :label="t('rosterUi.actions.showInRoster')" @click="showInRoster" />
      </template>
    </Dialog>

    <ReasonDialog
      v-model:visible="reopenOpen"
      :title="t('rosterUi.actions.reopenTitle', { name: period.name })"
      :confirm-label="t('rosterUi.actions.reopen')"
      :min="REOPEN_MIN"
      :max="REOPEN_MAX"
      :loading="reopen.isPending.value"
      @confirm="doReopen"
    >
      <p>{{ t('rosterUi.actions.reopenBody') }}</p>
    </ReasonDialog>

    <ConfirmDialog
      v-model:visible="archiveOpen"
      :title="t('rosterUi.actions.archiveTitle', { name: period.name })"
      :confirm-label="t('rosterUi.actions.archive')"
      :loading="archive.isPending.value"
      @confirm="doArchive"
    >
      <p>{{ t('rosterUi.actions.archiveBody') }}</p>
    </ConfirmDialog>

    <VersionConflictDialog
      v-model:visible="conflictOpen"
      :can-reapply="false"
      @reload="onConflictReload"
    />
  </header>
</template>

<style scoped>
.period-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.title-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-3);
}

h1 {
  margin: 0;
}

.range {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: var(--space-1) 0 0;
  color: var(--c-text-muted);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-2);
}

.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(8rem, 12rem));
  gap: var(--space-3);
  margin: 0;
}

/* Ponsel dan tablet (v1.4.1): empat kartu tidak muat sebaris, jadi 2 x 2. */
@media (max-width: 1023px) {
  .stats {
    grid-template-columns: repeat(2, minmax(0, 12rem));
  }
}

.stat {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.stat dt {
  font-size: var(--text-xs);
  color: var(--c-text-muted);
}

.stat dd {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
}

/* Angka satu digit tetap punya target cukup besar (WCAG 2.5.8; audit UI v1.1.1). */
.stat-button {
  min-width: var(--touch-target);
  min-height: 2rem;
  text-align: left;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  text-decoration: underline dotted;
}

.tone-error {
  border-color: var(--c-error);
  background: var(--c-error-bg);
  color: var(--c-error-text);
}

.tone-warning {
  border-color: var(--c-warning);
  background: var(--c-warning-bg);
  color: var(--c-warning-text);
}

.blocked {
  display: grid;
  gap: var(--space-3);
}

.muted {
  color: var(--c-text-muted);
}
</style>
