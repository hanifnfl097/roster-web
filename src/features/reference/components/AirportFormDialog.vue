<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import InputText from 'primevue/inputtext'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import type { AirportResponse } from '@/api/types'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { mapFormError } from '@/shared/util/formErrors'
import { useReferenceMutations } from '../queries/useReference'

/** Tambah atau ubah bandara (PRD frontend 13); batas kolom dari kontrak AirportRequest. */
const props = defineProps<{ airport?: AirportResponse | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ reload: [] }>()
const { t } = useI18n()
const notify = useNotify()
const { createAirport, updateAirport } = useReferenceMutations()
const editing = computed(() => Boolean(props.airport?.id))

const schema = toTypedSchema(
  z.object({
    iataCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, t('reference.iataPattern')),
    icaoCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^([A-Z]{4})?$/, t('reference.icaoPattern')),
    name: z
      .string()
      .trim()
      .min(1, t('forms.required'))
      .max(120, t('forms.tooLong', { max: 120 })),
    city: z
      .string()
      .trim()
      .min(1, t('forms.required'))
      .max(80, t('forms.tooLong', { max: 80 })),
    timezone: z
      .string()
      .trim()
      .min(1, t('forms.required'))
      .max(64, t('forms.tooLong', { max: 64 })),
  }),
)
const FIELDS = ['iataCode', 'icaoCode', 'name', 'city', 'timezone'] as const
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
const [iataCode, iataAttrs] = defineField('iataCode')
const [icaoCode, icaoAttrs] = defineField('icaoCode')
const [name, nameAttrs] = defineField('name')
const [city, cityAttrs] = defineField('city')
const [timezone, timezoneAttrs] = defineField('timezone')
const formError = ref<string | null>(null)
const conflict = ref(false)

watch(
  visible,
  (open) => {
    if (!open) return
    formError.value = null
    const a = props.airport
    resetForm({
      values: {
        iataCode: a?.iataCode ?? '',
        icaoCode: a?.icaoCode ?? '',
        name: a?.name ?? '',
        city: a?.city ?? '',
        timezone: a?.timezone ?? 'Asia/Jakarta',
      },
    })
  },
  { immediate: true },
)

const saving = computed(() => createAirport.isPending.value || updateAirport.isPending.value)
const submit = handleSubmit(async (values) => {
  formError.value = null
  const body = { ...values, icaoCode: values.icaoCode || null }
  try {
    if (editing.value && props.airport?.id) {
      await updateAirport.mutateAsync({
        id: props.airport.id,
        version: props.airport.version ?? 0,
        body,
      })
    } else {
      await createAirport.mutateAsync(body)
    }
    notify.success(editing.value ? t('reference.airportUpdated') : t('reference.airportCreated'))
    visible.value = false
  } catch (error) {
    const outcome = mapFormError(error, FIELDS, setFieldError, t('errors.generic'))
    if (outcome.kind === 'summary') formError.value = outcome.message
    else if (outcome.kind === 'conflict') conflict.value = true
    else if (outcome.kind !== 'fields') notify.error(error)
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
    :header="editing ? t('reference.editAirport') : t('reference.addAirport')"
    :submit-label="editing ? t('forms.save') : t('forms.add')"
    :dirty="meta.dirty"
    :saving="saving"
    :error="formError"
    @submit="submit"
    @reload="reload"
  >
    <div class="grid">
      <FormField
        :label="t('reference.iata')"
        input-id="airport-iata"
        :error="fieldErrors.iataCode"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...iataAttrs }"
            v-model="iataCode"
            :invalid="invalid"
            maxlength="3"
          />
        </template>
      </FormField>
      <FormField :label="t('reference.icao')" input-id="airport-icao" :error="fieldErrors.icaoCode">
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...icaoAttrs }"
            v-model="icaoCode"
            :invalid="invalid"
            maxlength="4"
          />
        </template>
      </FormField>
    </div>
    <FormField
      :label="t('reference.airportName')"
      input-id="airport-name"
      :error="fieldErrors.name"
      required
    >
      <template #default="{ attrs, invalid }">
        <InputText
          v-bind="{ ...attrs, ...nameAttrs }"
          v-model="name"
          :invalid="invalid"
          maxlength="120"
        />
      </template>
    </FormField>
    <div class="grid">
      <FormField
        :label="t('reference.city')"
        input-id="airport-city"
        :error="fieldErrors.city"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...cityAttrs }"
            v-model="city"
            :invalid="invalid"
            maxlength="80"
          />
        </template>
      </FormField>
      <FormField
        :label="t('reference.timezone')"
        input-id="airport-timezone"
        :error="fieldErrors.timezone"
        :help="t('reference.timezoneHelp')"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...timezoneAttrs }"
            v-model="timezone"
            :invalid="invalid"
            maxlength="64"
          />
        </template>
      </FormField>
    </div>
  </FormDialog>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: var(--space-3);
}
</style>
