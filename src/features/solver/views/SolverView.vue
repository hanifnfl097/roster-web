<script setup lang="ts">
import Message from 'primevue/message'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/errors'
import type { SolverAcceptRequest, SolverAcceptResponse } from '@/api/types'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import { useCrewDirectory } from '@/shared/composables/useCrewDirectory'
import { useNotify } from '@/shared/composables/useNotify'
import { useIdempotencyKey } from '@/shared/query'
import { describeError } from '@/shared/util/describeError'
import AcceptResultDialog from '../components/AcceptResultDialog.vue'
import SolverForm from '../components/SolverForm.vue'
import SolverHistory from '../components/SolverHistory.vue'
import SolverStatusPanel from '../components/SolverStatusPanel.vue'
import SuggestionTable from '../components/SuggestionTable.vue'
import {
  activeRunOf,
  isActiveRun,
  normalizeSolverForm,
  solverOutcome,
  type SolverForm as SolverFormValues,
} from '../model/solverModel'
import {
  useSolverHistory,
  useSolverMutations,
  useSolverPeriod,
  useSolverRun,
  useSolverSuggestions,
} from '../queries/useSolver'

/**
 * Auto-suggest (PRD frontend 16): mulai, tunggu sambil polling, tinjau usulan, terima. Usulan
 * tidak menyentuh roster sampai diterima. Run yang dibuka disimpan di query ?run=.
 */
const props = defineProps<{ periodId: string }>()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const notify = useNotify()
const directory = useCrewDirectory()
const startKey = useIdempotencyKey()

const period = useSolverPeriod(() => props.periodId)
const history = useSolverHistory(() => props.periodId)
const { start, cancel, accept } = useSolverMutations()

const runs = computed(() => history.data.value ?? [])
const runId = computed<string | null>({
  get: () => {
    const value = route.query.run
    if (typeof value === 'string' && value.length > 0) return value
    return runs.value[0]?.id ?? null
  },
  set: (value) => void router.replace({ query: { ...route.query, run: value ?? undefined } }),
})
const run = useSolverRun(runId)
const current = computed(() => run.data.value ?? null)
const outcome = computed(() => solverOutcome(current.value))
const suggestions = useSolverSuggestions(() => (outcome.value?.hasSuggestions ? runId.value : null))

const editable = computed(() => period.data.value?.status === 'DRAFT')
const running = computed(
  () => isActiveRun(current.value?.status) || activeRunOf(runs.value) !== null,
)
const activeNotice = ref(false)
const accepted = ref<string[]>([])
const selected = ref<string[]>([])
const pendingBanner = computed(
  () =>
    outcome.value?.hasSuggestions === true &&
    runId.value !== null &&
    !accepted.value.includes(runId.value),
)

watch(runId, () => {
  selected.value = []
})
// Run selesai: riwayat ikut diperbarui (status dan jumlah usulan).
watch(
  () => current.value?.status,
  (status, previous) => {
    if (previous && isActiveRun(previous) && !isActiveRun(status)) void history.refetch()
  },
)

async function onStart(form: SolverFormValues): Promise<void> {
  activeNotice.value = false
  const body = normalizeSolverForm(form)
  try {
    const created = await start.mutateAsync({
      periodId: props.periodId,
      body,
      idempotencyKey: startKey.keyFor({ periodId: props.periodId, body }),
    })
    startKey.settle()
    if (created.id) runId.value = created.id
  } catch (error) {
    startKey.settle(error)
    if (!(error instanceof ApiError)) throw error
    if (describeError(error).kind === 'solver-active') {
      activeNotice.value = true
      const refreshed = await history.refetch()
      const active = activeRunOf(refreshed.data ?? [])
      if (active?.id) runId.value = active.id
    } else {
      notify.error(error)
      if (error.code === 'PERIOD_NOT_EDITABLE') await period.refetch()
    }
  }
}

const confirmCancel = ref(false)
async function onCancel(): Promise<void> {
  if (!runId.value) return
  try {
    await cancel.mutateAsync(runId.value)
    await run.refetch()
  } catch (error) {
    notify.error(error)
    await run.refetch()
  } finally {
    confirmCancel.value = false
  }
}

const confirmAll = ref(false)
const result = ref<SolverAcceptResponse | null>(null)
const resultOpen = ref(false)
const suggestionList = computed(() => suggestions.data.value?.suggestions ?? [])

async function doAccept(body: SolverAcceptRequest): Promise<void> {
  const id = runId.value
  if (!id) return
  try {
    result.value = await accept.mutateAsync({ runId: id, body })
    accepted.value = [...accepted.value, id]
    selected.value = []
    resultOpen.value = true
  } catch (error) {
    notify.error(error)
    if (error instanceof ApiError && error.code === 'PERIOD_NOT_EDITABLE') await period.refetch()
  } finally {
    confirmAll.value = false
  }
}

function crewLabel(id: string | undefined): string {
  return directory.label(id) ?? t('solver.unknownCrew')
}
</script>

<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1 tabindex="-1" data-page-heading>{{ t('pages.periodSolver') }}</h1>
        <p v-if="period.data.value" class="period">
          {{ period.data.value.name }}
          <StatusBadge kind="period" :value="period.data.value.status" />
        </p>
      </div>
      <RouterLink :to="{ name: 'period-roster', params: { periodId } }" class="link">
        {{ t('solver.backToRoster') }}
      </RouterLink>
    </header>

    <ErrorState v-if="period.error.value" :error="period.error.value" @retry="period.refetch()" />
    <LoadingSkeleton v-else-if="period.isPending.value" :rows="4" />
    <template v-else>
      <Message v-if="!editable" severity="warn" :closable="false">
        {{ t('solver.notDraft') }}
      </Message>
      <Message v-if="pendingBanner" severity="info" :closable="false" data-testid="solver-banner">
        {{ t('solver.notApplied') }}
      </Message>
      <Message v-if="activeNotice" severity="info" :closable="false">
        {{ t('solver.alreadyRunning') }}
      </Message>

      <div class="layout">
        <aside class="side">
          <section class="card">
            <h2>{{ t('solver.formHeading') }}</h2>
            <SolverForm
              :disabled="!editable || running"
              :loading="start.isPending.value"
              @start="onStart"
            />
          </section>
          <section class="card">
            <ErrorState
              v-if="history.error.value"
              :error="history.error.value"
              @retry="history.refetch()"
            />
            <SolverHistory v-else :runs="runs" :current-id="runId" @open="runId = $event" />
          </section>
        </aside>

        <div class="main">
          <section v-if="!runId" class="card">
            <p class="muted">{{ t('solver.noRun') }}</p>
          </section>
          <section v-else class="card">
            <ErrorState v-if="run.error.value" :error="run.error.value" @retry="run.refetch()" />
            <LoadingSkeleton v-else-if="!current" :rows="3" />
            <SolverStatusPanel
              v-else
              :run="current"
              :cancelling="cancel.isPending.value"
              @cancel="confirmCancel = true"
            />
          </section>

          <section v-if="outcome?.hasSuggestions" class="card">
            <h2>{{ t('solver.suggestionsHeading') }}</h2>
            <ErrorState
              v-if="suggestions.error.value"
              :error="suggestions.error.value"
              @retry="suggestions.refetch()"
            />
            <LoadingSkeleton v-else-if="suggestions.isPending.value" :rows="5" />
            <SuggestionTable
              v-else
              v-model:selected="selected"
              :suggestions="suggestionList"
              :violations="suggestions.data.value?.violations ?? []"
              :crew-label="crewLabel"
              :disabled="!editable || !pendingBanner"
              :accepting="accept.isPending.value"
              @accept-all="confirmAll = true"
              @accept-selected="doAccept({ mode: 'SELECTED', suggestionIds: selected })"
            />
          </section>
        </div>
      </div>
    </template>

    <ConfirmDialog
      v-model:visible="confirmCancel"
      :title="t('solver.cancelTitle')"
      :confirm-label="t('solver.cancel')"
      :loading="cancel.isPending.value"
      danger
      @confirm="onCancel"
    >
      <p>{{ t('solver.cancelBody') }}</p>
    </ConfirmDialog>
    <ConfirmDialog
      v-model:visible="confirmAll"
      :title="t('solver.acceptAllTitle')"
      :confirm-label="t('solver.acceptAll')"
      :loading="accept.isPending.value"
      @confirm="doAccept({ mode: 'ALL' })"
    >
      <p>{{ t('solver.acceptAllBody', { n: suggestionList.length }) }}</p>
    </ConfirmDialog>
    <AcceptResultDialog
      v-model:visible="resultOpen"
      :result="result"
      :suggestions="suggestionList"
    />
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
  min-width: 0;
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.page-head h1 {
  margin: 0;
}

.period {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: var(--space-1) 0 0;
  color: var(--c-text-muted);
}

.link {
  color: var(--c-primary);
  font-weight: 600;
}

.layout {
  display: grid;
  grid-template-columns: minmax(16rem, 20rem) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

@media (max-width: 960px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

.side,
.main {
  display: grid;
  gap: var(--space-4);
  min-width: 0;
}

.card {
  display: grid;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-4);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.card h2 {
  margin: 0;
  font-size: var(--text-lg, 1.125rem);
}

.muted {
  margin: 0;
  color: var(--c-text-muted);
}
</style>
