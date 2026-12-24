<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ApiError, type ApiViolation } from '@/api/errors'
import ErrorState from '@/shared/components/ErrorState.vue'
import FormField from '@/shared/components/FormField.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import TimeText from '@/shared/components/TimeText.vue'
import ViolationList from '@/shared/components/ViolationList.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { useIdempotencyKey } from '@/shared/query'
import { describeError } from '@/shared/util/describeError'
import { POSITION_LABEL_KEYS } from '@/shared/util/domainLabels'
import { SWAP_NOTE_MAX, type SwapSource } from '../model/swapRules'
import { useSwapMutations, useSwapOptions } from '../queries/useSwaps'
import SwapAssignmentText from './SwapAssignmentText.vue'

/**
 * Ajukan tukar jadwal dalam tiga langkah (PRD frontend 15): penugasan sendiri, rekan dan
 * penugasan baliknya (dari GET /me/swap-options, kontrak v1.1.0), lalu tinjau dan kirim dengan
 * Idempotency-Key. 422 SWAP_ILLEGAL menampilkan pelanggaran dan dialog tetap terbuka.
 */
const props = defineProps<{ source: SwapSource | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const { t } = useI18n()
const notify = useNotify()
const { create } = useSwapMutations()
const idempotency = useIdempotencyKey()

const step = ref<1 | 2 | 3>(1)
const targetId = ref<string | null>(null)
const counterId = ref<string>('')
const reason = ref('')
const illegal = ref<{ message: string; violations: ApiViolation[] } | null>(null)
const formError = ref<string | null>(null)

const optionsFor = computed(() =>
  visible.value && props.source ? props.source.assignmentId : null,
)
const options = useSwapOptions(optionsFor)
const minNoticeOk = computed(() => options.data.value?.minNoticeOk !== false)
const candidates = computed(() => options.data.value?.candidates ?? [])
const candidateOptions = computed(() =>
  candidates.value.map((c) => ({
    value: c.crewMemberId ?? '',
    label: `${c.employeeNo ?? ''} ${c.fullName ?? ''}`.trim(),
  })),
)
const target = computed(() => candidates.value.find((c) => c.crewMemberId === targetId.value))
const counter = computed(
  () => target.value?.assignments?.find((a) => a.assignmentId === counterId.value) ?? null,
)

watch(visible, (open) => {
  if (open) {
    step.value = 1
    targetId.value = null
    counterId.value = ''
    reason.value = ''
    illegal.value = null
    formError.value = null
    idempotency.reset()
  }
})
watch(targetId, () => {
  counterId.value = ''
})

const reasonError = computed(() =>
  reason.value.trim().length > SWAP_NOTE_MAX
    ? t('swaps.reasonTooLong', { max: SWAP_NOTE_MAX })
    : null,
)
const canNext = computed(() => {
  if (step.value === 1) return props.source !== null
  if (step.value === 2) return minNoticeOk.value && targetId.value !== null
  return false
})

function next(): void {
  if (step.value === 1) step.value = 2
  else if (step.value === 2) step.value = 3
}
function back(): void {
  illegal.value = null
  formError.value = null
  if (step.value === 3) step.value = 2
  else if (step.value === 2) step.value = 1
}

async function submit(): Promise<void> {
  if (!props.source || !targetId.value || reasonError.value) return
  illegal.value = null
  formError.value = null
  const body = {
    requesterAssignmentId: props.source.assignmentId,
    targetCrewMemberId: targetId.value,
    counterAssignmentId: counterId.value || undefined,
    reason: reason.value.trim() || undefined,
  }
  try {
    await create.mutateAsync({ body, idempotencyKey: idempotency.keyFor(body) })
    idempotency.settle()
    notify.success(t('swaps.submitted', { name: target.value?.fullName ?? '' }))
    visible.value = false
  } catch (error) {
    idempotency.settle(error)
    if (!(error instanceof ApiError)) throw error
    const presentation = describeError(error)
    if (presentation.kind === 'violations') {
      illegal.value = { message: presentation.message, violations: presentation.violations }
    } else if (presentation.kind === 'fields') {
      formError.value = presentation.summary ?? t('errors.generic')
    } else {
      notify.error(error)
    }
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="t('swaps.requestTitle')"
    :closable="!create.isPending.value"
    :style="{ width: '34rem' }"
    :breakpoints="{ '575px': '95vw' }"
  >
    <div class="body" data-testid="swap-request-dialog">
      <p class="progress">{{ t('swaps.stepOf', { n: step, total: 3 }) }}</p>

      <section v-if="step === 1 && source" class="section">
        <h3>{{ t('swaps.ownHeading') }}</h3>
        <p class="own">
          <strong>{{ source.pairingCode }}</strong>
          <span v-if="source.position">{{ t(POSITION_LABEL_KEYS[source.position]) }}</span>
          <span class="muted">
            {{ t('swaps.reportAt') }} <TimeText :value="source.report" mode="datetime" />
          </span>
        </p>
        <p class="muted">{{ t('swaps.ownHelp') }}</p>
      </section>

      <section v-else-if="step === 2" class="section">
        <h3>{{ t('swaps.peerHeading') }}</h3>
        <ErrorState
          v-if="options.error.value"
          :error="options.error.value"
          @retry="options.refetch()"
        />
        <LoadingSkeleton v-else-if="options.isPending.value" :rows="3" />
        <Message v-else-if="!minNoticeOk" severity="warn" :closable="false">
          {{ t('swaps.minNotice') }}
        </Message>
        <Message v-else-if="candidates.length === 0" severity="info" :closable="false">
          {{ t('swaps.noCandidates') }}
        </Message>
        <template v-else>
          <FormField :label="t('swaps.peer')" input-id="swap-peer" required>
            <template #default>
              <Select
                v-model="targetId"
                input-id="swap-peer"
                :aria-label="t('swaps.peer')"
                :placeholder="t('swaps.peerPlaceholder')"
                :options="candidateOptions"
                option-label="label"
                option-value="value"
              />
            </template>
          </FormField>
          <fieldset v-if="target" class="counter">
            <legend>{{ t('swaps.counterHeading') }}</legend>
            <label class="choice">
              <input v-model="counterId" type="radio" name="swap-counter" value="" />
              <span>{{ t('swaps.noCounter') }}</span>
            </label>
            <label
              v-for="assignment in target.assignments ?? []"
              :key="assignment.assignmentId"
              class="choice"
            >
              <input
                v-model="counterId"
                type="radio"
                name="swap-counter"
                :value="assignment.assignmentId"
              />
              <SwapAssignmentText :assignment="assignment" :empty-text="''" />
            </label>
          </fieldset>
        </template>
      </section>

      <section v-else-if="step === 3 && source" class="section">
        <h3>{{ t('swaps.reviewHeading') }}</h3>
        <dl class="review">
          <dt>{{ t('swaps.youGive') }}</dt>
          <dd>{{ source.pairingCode }}</dd>
          <dt>{{ t('swaps.peer') }}</dt>
          <dd>{{ candidateOptions.find((c) => c.value === targetId)?.label }}</dd>
          <dt>{{ t('swaps.youTake') }}</dt>
          <dd><SwapAssignmentText :assignment="counter" :empty-text="t('swaps.nothing')" /></dd>
        </dl>
        <FormField
          :label="t('swaps.reason')"
          input-id="swap-reason"
          :error="reasonError"
          :help="t('swaps.reasonHelp', { max: SWAP_NOTE_MAX })"
        >
          <template #default="{ attrs, invalid }">
            <Textarea
              v-bind="attrs"
              v-model="reason"
              :aria-label="t('swaps.reason')"
              :invalid="invalid"
              :maxlength="SWAP_NOTE_MAX"
              rows="2"
              auto-resize
            />
          </template>
        </FormField>
        <Message v-if="formError" severity="error" :closable="false">{{ formError }}</Message>
        <div v-if="illegal" class="illegal" data-testid="swap-illegal">
          <Message severity="error" :closable="false">{{ illegal.message }}</Message>
          <ViolationList :violations="illegal.violations" />
        </div>
      </section>
    </div>
    <template #footer>
      <Button
        v-if="step > 1"
        :label="t('swaps.back')"
        severity="secondary"
        text
        :disabled="create.isPending.value"
        @click="back"
      />
      <Button
        v-else
        :label="t('common.cancel')"
        severity="secondary"
        text
        @click="visible = false"
      />
      <Button v-if="step < 3" :label="t('swaps.next')" :disabled="!canNext" @click="next" />
      <Button
        v-else
        :label="t('swaps.submit')"
        :loading="create.isPending.value"
        :disabled="!!reasonError"
        @click="submit"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.body,
.section {
  display: grid;
  gap: var(--space-3);
}

.section h3 {
  margin: 0;
  font-size: var(--text-base, 1rem);
}

.progress {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.own {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
}

.counter {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-3);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
}

.counter legend {
  padding: 0 var(--space-1);
  font-weight: 600;
}

.choice {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  cursor: pointer;
}

.review {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--space-1) var(--space-3);
  margin: 0;
}

.review dt {
  color: var(--c-text-muted);
}

.review dd {
  margin: 0;
}

.illegal {
  display: grid;
  gap: var(--space-2);
}

.muted {
  margin: 0;
  color: var(--c-text-muted);
}
</style>
