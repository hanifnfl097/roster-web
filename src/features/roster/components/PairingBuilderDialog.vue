<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import type { PairingDetail, PairingResponse } from '@/api/types'
import EmptyState from '@/shared/components/EmptyState.vue'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import RuleProblems from '@/shared/components/RuleProblems.vue'
import TimeText from '@/shared/components/TimeText.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { useReferenceOptions } from '@/shared/composables/useReferenceData'
import { mapFormError, type FormErrorOutcome } from '@/shared/util/formErrors'
import {
  PAIRING_CODE_MAX,
  addToDuty,
  buildLegs,
  contains,
  dutiesFromLegs,
  legCount,
  moveToDuty,
  moveWithinDuty,
  removeLeg,
} from '../model/legBuilder'
import { useFreeFlights, usePairingMutations } from '../queries/usePairingMutations'

/**
 * Buat pairing atau ubah leg-nya (PRD frontend 13). Kiri: penerbangan yang belum masuk pairing;
 * kanan: leg per duty dengan tombol tambah, pindah duty, naik dan turun, keluarkan. 422
 * PAIRING_INVALID tampil sebagai daftar aturan dan pelanggaran, dan dialog tetap terbuka.
 */
const props = defineProps<{ periodId: string; pairing?: PairingDetail | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ saved: [pairing: PairingResponse]; reload: [] }>()
const { t } = useI18n()
const notify = useNotify()
const refData = useReferenceOptions()
const { create, replaceLegs } = usePairingMutations()
const editing = computed(() => Boolean(props.pairing?.id))
const free = useFreeFlights(() => props.periodId, visible)

interface FlightInfo {
  id: string
  flightNo: string
  route: string
  departure: string
  arrival: string
}

/** Info penerbangan dari daftar bebas dan dari leg pairing yang sedang diubah. */
const infoById = computed(() => {
  const map = new Map<string, FlightInfo>()
  for (const f of free.data.value ?? []) {
    if (!f.id) continue
    map.set(f.id, {
      id: f.id,
      flightNo: f.flightNo ?? '',
      route: `${refData.airportCode(f.originId)} → ${refData.airportCode(f.destinationId)}`,
      departure: f.schedDeparture ?? '',
      arrival: f.schedArrival ?? '',
    })
  }
  for (const leg of props.pairing?.legs ?? []) {
    const f = leg.flight
    if (!f?.id) continue
    map.set(f.id, {
      id: f.id,
      flightNo: f.flightNo ?? '',
      route: `${f.origin ?? ''} → ${f.destination ?? ''}`,
      departure: f.schedDeparture ?? '',
      arrival: f.schedArrival ?? '',
    })
  }
  return map
})

const duties = ref<string[][]>([])
const initialDuties = ref('')
const targetDuty = ref(0)
const problem = ref<Extract<FormErrorOutcome, { kind: 'violations' }> | null>(null)
const formError = ref<string | null>(null)
const conflict = ref(false)
const legsError = ref<string | null>(null)

const schema = toTypedSchema(
  z.object({
    code: z
      .string()
      .trim()
      .min(1, t('forms.required'))
      .max(PAIRING_CODE_MAX, t('forms.tooLong', { max: PAIRING_CODE_MAX })),
    aircraftTypeId: z.string().min(1, t('forms.required')),
    baseAirportId: z.string().min(1, t('forms.required')),
  }),
)
const FIELDS = ['code', 'aircraftTypeId', 'baseAirportId'] as const
const {
  defineField,
  errors: fieldErrors,
  handleSubmit,
  resetForm,
  setFieldError,
  meta,
} = useForm({
  validationSchema: schema,
})
const [code, codeAttrs] = defineField('code')
const [aircraftTypeId] = defineField('aircraftTypeId')
const [baseAirportId] = defineField('baseAirportId')

watch(
  visible,
  (open) => {
    if (!open) return
    const p = props.pairing
    duties.value = dutiesFromLegs(
      (p?.legs ?? [])
        .filter((l) => l.flight?.id)
        .map((l) => ({ flightId: l.flight?.id ?? '', dutyNo: l.dutyNo ?? 1, legNo: l.legNo ?? 1 })),
    )
    initialDuties.value = JSON.stringify(duties.value)
    targetDuty.value = 0
    problem.value = null
    formError.value = null
    legsError.value = null
    resetForm({
      values: {
        code: p?.code ?? '',
        aircraftTypeId: p?.aircraftTypeId ?? '',
        baseAirportId: p?.baseAirportId ?? '',
      },
    })
  },
  { immediate: true },
)

const available = computed(() =>
  (free.data.value ?? []).filter((f) => f.id && !contains(duties.value, f.id)),
)
const targetOptions = computed(() => [
  ...duties.value.map((_, index) => ({
    value: index,
    label: t('rosterUi.builder.duty', { n: index + 1 }),
  })),
  { value: duties.value.length, label: t('rosterUi.builder.newDuty') },
])
watch(
  () => duties.value.length,
  (count) => {
    if (targetDuty.value > count) targetDuty.value = count
  },
)
const dirty = computed(
  () => meta.value.dirty || JSON.stringify(duties.value) !== initialDuties.value,
)
const saving = computed(() => create.isPending.value || replaceLegs.isPending.value)

function label(flightId: string): string {
  const info = infoById.value.get(flightId)
  return info ? `${info.flightNo} ${info.route}` : flightId
}
function add(flightId: string): void {
  duties.value = addToDuty(duties.value, flightId, targetDuty.value)
  legsError.value = null
}
function remove(flightId: string): void {
  duties.value = removeLeg(duties.value, flightId)
}
function move(flightId: string, dutyIndex: number): void {
  duties.value = moveToDuty(duties.value, flightId, dutyIndex)
}
function shift(flightId: string, delta: -1 | 1): void {
  duties.value = moveWithinDuty(duties.value, flightId, delta)
}

const submit = handleSubmit(async (values) => {
  problem.value = null
  formError.value = null
  if (legCount(duties.value) === 0) {
    legsError.value = t('rosterUi.builder.legsRequired')
    return
  }
  const legs = buildLegs(duties.value)
  try {
    const saved =
      editing.value && props.pairing?.id
        ? await replaceLegs.mutateAsync({
            id: props.pairing.id,
            version: props.pairing.version ?? 0,
            legs,
          })
        : await create.mutateAsync({ ...values, periodId: props.periodId, legs })
    notify.success(
      editing.value
        ? t('rosterUi.builder.updated', { code: saved.code ?? '' })
        : t('rosterUi.builder.created', { code: saved.code ?? '' }),
    )
    visible.value = false
    emit('saved', saved)
  } catch (error) {
    const outcome = mapFormError(error, FIELDS, setFieldError, t('errors.generic'))
    if (outcome.kind === 'violations') problem.value = outcome
    else if (outcome.kind === 'summary') formError.value = outcome.message
    else if (outcome.kind === 'conflict') conflict.value = true
    else if (outcome.kind === 'other') notify.error(outcome.error)
  }
})

function reload(): void {
  visible.value = false
  emit('reload')
}
</script>

<template>
  <FormDialog
    v-model:visible="visible"
    v-model:conflict="conflict"
    :header="
      editing
        ? t('rosterUi.builder.editTitle', { code: pairing?.code ?? '' })
        : t('rosterUi.builder.createTitle')
    "
    :submit-label="editing ? t('forms.save') : t('rosterUi.builder.create')"
    :dirty="dirty"
    :saving="saving"
    :error="formError"
    width="64rem"
    @submit="submit"
    @reload="reload"
  >
    <template #problems>
      <RuleProblems
        v-if="problem"
        :message="problem.message"
        :rules="problem.rules"
        :violations="problem.violations"
      />
    </template>
    <div v-if="!editing" class="fields">
      <FormField
        :label="t('rosterUi.builder.code')"
        input-id="pairing-code"
        :error="fieldErrors.code"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...codeAttrs }"
            v-model="code"
            :invalid="invalid"
            :maxlength="PAIRING_CODE_MAX"
            autocomplete="off"
          />
        </template>
      </FormField>
      <FormField
        :label="t('rosterUi.builder.aircraftType')"
        input-id="pairing-type"
        :error="fieldErrors.aircraftTypeId"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="aircraftTypeId"
            input-id="pairing-type"
            :aria-label="t('rosterUi.builder.aircraftType')"
            :options="refData.typeOptions.value"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('rosterUi.builder.base')"
        input-id="pairing-base"
        :error="fieldErrors.baseAirportId"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="baseAirportId"
            input-id="pairing-base"
            :aria-label="t('rosterUi.builder.base')"
            :options="refData.airportOptions.value"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>

    <div class="builder">
      <section class="column" :aria-labelledby="'builder-free-title'">
        <h3 id="builder-free-title">{{ t('rosterUi.builder.freeFlights') }}</h3>
        <div class="target">
          <label for="builder-target">{{ t('rosterUi.builder.addTo') }}</label>
          <Select
            v-model="targetDuty"
            input-id="builder-target"
            :aria-label="t('rosterUi.builder.addTo')"
            :options="targetOptions"
            option-label="label"
            option-value="value"
          />
        </div>
        <LoadingSkeleton v-if="free.isPending.value" :rows="4" />
        <EmptyState
          v-else-if="available.length === 0"
          :title="t('rosterUi.builder.noFreeFlights')"
        />
        <ul v-else class="flights" data-testid="builder-free">
          <li v-for="flight in available" :key="flight.id" class="flight">
            <span class="flight-text">
              <strong>{{ flight.flightNo }}</strong>
              {{ infoById.get(flight.id ?? '')?.route }}
              <span class="muted">
                <TimeText :value="flight.schedDeparture ?? ''" mode="datetime" /> –
                <TimeText :value="flight.schedArrival ?? ''" />
              </span>
            </span>
            <Button
              icon="pi pi-plus"
              :label="t('rosterUi.builder.add')"
              :aria-label="t('rosterUi.builder.addFlight', { flight: label(flight.id ?? '') })"
              size="small"
              text
              @click="add(flight.id ?? '')"
            />
          </li>
        </ul>
      </section>

      <section class="column" :aria-labelledby="'builder-legs-title'">
        <h3 id="builder-legs-title">{{ t('rosterUi.builder.legs', { n: legCount(duties) }) }}</h3>
        <p v-if="legsError" class="field-error" role="alert">{{ legsError }}</p>
        <EmptyState
          v-if="duties.length === 0"
          :title="t('rosterUi.builder.noLegs')"
          :body="t('rosterUi.builder.noLegsBody')"
        />
        <ol v-else class="duties" data-testid="builder-duties">
          <li v-for="(duty, dutyIndex) in duties" :key="dutyIndex" class="duty">
            <h4>{{ t('rosterUi.builder.duty', { n: dutyIndex + 1 }) }}</h4>
            <ol class="flights">
              <li
                v-for="(flightId, legIndex) in duty"
                :key="flightId"
                class="flight"
                data-testid="builder-leg"
              >
                <span class="flight-text">
                  <strong>{{ infoById.get(flightId)?.flightNo ?? flightId }}</strong>
                  {{ infoById.get(flightId)?.route }}
                  <span v-if="infoById.get(flightId)?.departure" class="muted">
                    <TimeText :value="infoById.get(flightId)?.departure ?? ''" mode="datetime" />
                  </span>
                </span>
                <span class="leg-actions">
                  <Button
                    icon="pi pi-arrow-up"
                    text
                    size="small"
                    :disabled="legIndex === 0"
                    :aria-label="t('rosterUi.builder.moveUp', { flight: label(flightId) })"
                    @click="shift(flightId, -1)"
                  />
                  <Button
                    icon="pi pi-arrow-down"
                    text
                    size="small"
                    :disabled="legIndex === duty.length - 1"
                    :aria-label="t('rosterUi.builder.moveDown', { flight: label(flightId) })"
                    @click="shift(flightId, 1)"
                  />
                  <Button
                    icon="pi pi-angle-double-up"
                    text
                    size="small"
                    :disabled="dutyIndex === 0"
                    :aria-label="t('rosterUi.builder.toPreviousDuty', { flight: label(flightId) })"
                    @click="move(flightId, dutyIndex - 1)"
                  />
                  <Button
                    icon="pi pi-angle-double-down"
                    text
                    size="small"
                    :aria-label="t('rosterUi.builder.toNextDuty', { flight: label(flightId) })"
                    @click="move(flightId, dutyIndex + 1)"
                  />
                  <Button
                    icon="pi pi-times"
                    text
                    size="small"
                    severity="danger"
                    :aria-label="t('rosterUi.builder.removeLeg', { flight: label(flightId) })"
                    @click="remove(flightId)"
                  />
                </span>
              </li>
            </ol>
          </li>
        </ol>
      </section>
    </div>
  </FormDialog>
</template>

<style scoped>
.fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: var(--space-3);
}

.builder {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(22rem, 1fr));
  gap: var(--space-4);
}

.column {
  display: grid;
  align-content: start;
  gap: var(--space-2);
  min-width: 0;
}

.column h3,
.duty h4 {
  margin: 0;
}

.target {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
}

.flights,
.duties {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.duties {
  gap: var(--space-3);
}

.duty {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-2);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
}

.flight {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1) 0;
  border-bottom: 1px solid var(--c-border);
}

.flight-text {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  font-size: var(--text-sm);
}

.muted {
  color: var(--c-text-muted);
}

.leg-actions {
  display: flex;
  flex-shrink: 0;
}

.field-error {
  margin: 0;
  color: var(--c-error-text);
}
</style>
