<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import type { FlightResponse } from '@/api/types'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import RuleProblems from '@/shared/components/RuleProblems.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { useReferenceOptions } from '@/shared/composables/useReferenceData'
import { mapFormError, type FormErrorOutcome } from '@/shared/util/formErrors'
import { utcIsoToWibParts, wibToUtcIso } from '@/shared/util/time'
import {
  FLIGHT_NO_MAX,
  FLIGHT_NO_PATTERN,
  FLIGHT_STATUSES,
  FLIGHT_STATUS_LABEL_KEYS,
} from '../model/flightRules'
import { useFlightMutations } from '../queries/useFlights'

/**
 * Tambah atau ubah penerbangan (PRD frontend 13). Jam diisi dalam WIB dan dikirim sebagai instan
 * UTC lewat util waktu. Mengubah penerbangan yang sudah masuk pairing bisa ditolak backend;
 * pesannya tampil apa adanya.
 */
const props = defineProps<{ periodId: string; flight?: FlightResponse | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ reload: [] }>()
const { t } = useI18n()
const notify = useNotify()
const { create, update } = useFlightMutations()
const refData = useReferenceOptions()
const editing = computed(() => Boolean(props.flight?.id))

const schema = toTypedSchema(
  z
    .object({
      flightNo: z
        .string()
        .trim()
        .toUpperCase()
        .min(1, t('forms.required'))
        .max(FLIGHT_NO_MAX, t('forms.tooLong', { max: FLIGHT_NO_MAX }))
        .regex(FLIGHT_NO_PATTERN, t('flights.flightNoPattern')),
      aircraftTypeId: z.string().min(1, t('forms.required')),
      originId: z.string().min(1, t('forms.required')),
      destinationId: z.string().min(1, t('forms.required')),
      depDate: z.string().min(1, t('forms.required')),
      depTime: z.string().min(1, t('forms.required')),
      arrDate: z.string().min(1, t('forms.required')),
      arrTime: z.string().min(1, t('forms.required')),
      status: z.enum(['SCHEDULED', 'CANCELLED']),
    })
    .refine((v) => v.originId !== v.destinationId, {
      message: t('flights.sameAirport'),
      path: ['destinationId'],
    })
    .refine((v) => `${v.arrDate}T${v.arrTime}` > `${v.depDate}T${v.depTime}`, {
      message: t('flights.arrivalBeforeDeparture'),
      path: ['arrTime'],
    }),
)
type Field =
  | 'flightNo'
  | 'aircraftTypeId'
  | 'originId'
  | 'destinationId'
  | 'depDate'
  | 'depTime'
  | 'arrDate'
  | 'arrTime'
  | 'status'
const FIELDS: readonly Field[] = [
  'flightNo',
  'aircraftTypeId',
  'originId',
  'destinationId',
  'depDate',
  'depTime',
  'arrDate',
  'arrTime',
  'status',
]
/** Kolom API schedDeparture dan schedArrival dipetakan ke kolom jam di formulir. */
const API_FIELD: Readonly<Record<string, Field>> = {
  schedDeparture: 'depTime',
  schedArrival: 'arrTime',
}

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
const [flightNo, flightNoAttrs] = defineField('flightNo')
const [aircraftTypeId] = defineField('aircraftTypeId')
const [originId] = defineField('originId')
const [destinationId] = defineField('destinationId')
const [depDate, depDateAttrs] = defineField('depDate')
const [depTime, depTimeAttrs] = defineField('depTime')
const [arrDate, arrDateAttrs] = defineField('arrDate')
const [arrTime, arrTimeAttrs] = defineField('arrTime')
const [status] = defineField('status')
const formError = ref<string | null>(null)
const problem = ref<Extract<FormErrorOutcome, { kind: 'violations' }> | null>(null)
const conflict = ref(false)

watch(
  visible,
  (open) => {
    if (!open) return
    formError.value = null
    problem.value = null
    const f = props.flight
    const dep = f?.schedDeparture ? utcIsoToWibParts(f.schedDeparture) : { date: '', time: '' }
    const arr = f?.schedArrival ? utcIsoToWibParts(f.schedArrival) : { date: '', time: '' }
    resetForm({
      values: {
        flightNo: f?.flightNo ?? '',
        aircraftTypeId: f?.aircraftTypeId ?? '',
        originId: f?.originId ?? '',
        destinationId: f?.destinationId ?? '',
        depDate: dep.date,
        depTime: dep.time,
        arrDate: arr.date,
        arrTime: arr.time,
        status: f?.status ?? 'SCHEDULED',
      },
    })
  },
  { immediate: true },
)

const statusOptions = computed(() =>
  FLIGHT_STATUSES.map((value) => ({ value, label: t(FLIGHT_STATUS_LABEL_KEYS[value]) })),
)
const saving = computed(() => create.isPending.value || update.isPending.value)

const submit = handleSubmit(async (values) => {
  formError.value = null
  problem.value = null
  const body = {
    flightNo: values.flightNo,
    aircraftTypeId: values.aircraftTypeId,
    originId: values.originId,
    destinationId: values.destinationId,
    schedDeparture: wibToUtcIso(values.depDate, values.depTime),
    schedArrival: wibToUtcIso(values.arrDate, values.arrTime),
    status: values.status,
  }
  try {
    if (editing.value && props.flight?.id) {
      await update.mutateAsync({ id: props.flight.id, version: props.flight.version ?? 0, body })
    } else {
      await create.mutateAsync({ ...body, periodId: props.periodId })
    }
    notify.success(editing.value ? t('flights.updated') : t('flights.created'))
    visible.value = false
  } catch (error) {
    const outcome = mapFormError(
      error,
      [...FIELDS, ...Object.keys(API_FIELD)] as readonly string[],
      (field, message) => setFieldError(API_FIELD[field] ?? (field as Field), message),
      t('errors.generic'),
    )
    if (outcome.kind === 'summary') formError.value = outcome.message
    else if (outcome.kind === 'violations') problem.value = outcome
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
    :header="editing ? t('flights.editTitle') : t('flights.createTitle')"
    :submit-label="editing ? t('forms.save') : t('forms.add')"
    :dirty="meta.dirty"
    :saving="saving"
    :error="formError"
    width="38rem"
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
    <div class="grid">
      <FormField
        :label="t('flights.flightNo')"
        input-id="flight-no"
        :error="fieldErrors.flightNo"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...flightNoAttrs }"
            v-model="flightNo"
            :invalid="invalid"
            :maxlength="FLIGHT_NO_MAX"
            autocomplete="off"
          />
        </template>
      </FormField>
      <FormField
        :label="t('flights.aircraftType')"
        input-id="flight-type"
        :error="fieldErrors.aircraftTypeId"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="aircraftTypeId"
            input-id="flight-type"
            :aria-label="t('flights.aircraftType')"
            :options="refData.typeOptions.value"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>
    <div class="grid">
      <FormField
        :label="t('flights.origin')"
        input-id="flight-origin"
        :error="fieldErrors.originId"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="originId"
            input-id="flight-origin"
            :aria-label="t('flights.origin')"
            :options="refData.airportOptions.value"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('flights.destination')"
        input-id="flight-destination"
        :error="fieldErrors.destinationId"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="destinationId"
            input-id="flight-destination"
            :aria-label="t('flights.destination')"
            :options="refData.airportOptions.value"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>
    <div class="grid">
      <FormField
        :label="t('flights.depDate')"
        input-id="flight-dep-date"
        :error="fieldErrors.depDate"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...depDateAttrs }"
            v-model="depDate"
            type="date"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('flights.depTime')"
        input-id="flight-dep-time"
        :error="fieldErrors.depTime"
        :help="t('flights.wibHelp')"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...depTimeAttrs }"
            v-model="depTime"
            type="time"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>
    <div class="grid">
      <FormField
        :label="t('flights.arrDate')"
        input-id="flight-arr-date"
        :error="fieldErrors.arrDate"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...arrDateAttrs }"
            v-model="arrDate"
            type="date"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('flights.arrTime')"
        input-id="flight-arr-time"
        :error="fieldErrors.arrTime"
        :help="t('flights.wibHelp')"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...arrTimeAttrs }"
            v-model="arrTime"
            type="time"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>
    <FormField
      v-if="editing"
      :label="t('flights.statusLabel')"
      input-id="flight-status"
      :error="fieldErrors.status"
    >
      <template #default="{ invalid }">
        <Select
          v-model="status"
          input-id="flight-status"
          :aria-label="t('flights.statusLabel')"
          :options="statusOptions"
          option-label="label"
          option-value="value"
          :invalid="invalid"
        />
      </template>
    </FormField>
  </FormDialog>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: var(--space-3);
}
</style>
