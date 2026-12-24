<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { useForm } from 'vee-validate'
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import { useReferenceOptions } from '@/shared/composables/useReferenceData'
import { useNotify } from '@/shared/composables/useNotify'
import { mapFormError } from '@/shared/util/formErrors'
import { useCrewMutations } from '../queries/useCrew'

/** Tambah type rating (PRD frontend 13); berlaku sampai boleh kosong. */
const props = defineProps<{ crewId: string }>()
const visible = defineModel<boolean>('visible', { required: true })
const { t } = useI18n()
const notify = useNotify()
const { addQualification } = useCrewMutations()
const refData = useReferenceOptions()

const schema = toTypedSchema(
  z
    .object({
      aircraftTypeId: z.string().min(1, t('forms.required')),
      validFrom: z.string().min(1, t('forms.required')),
      validUntil: z.string(),
    })
    .refine((v) => !v.validUntil || v.validUntil >= v.validFrom, {
      message: t('forms.endBeforeStart'),
      path: ['validUntil'],
    }),
)
const FIELDS = ['aircraftTypeId', 'validFrom', 'validUntil'] as const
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
const [aircraftTypeId] = defineField('aircraftTypeId')
const [validFrom, validFromAttrs] = defineField('validFrom')
const [validUntil, validUntilAttrs] = defineField('validUntil')
const formError = ref<string | null>(null)

watch(
  visible,
  (open) => {
    if (!open) return
    formError.value = null
    resetForm({ values: { aircraftTypeId: '', validFrom: '', validUntil: '' } })
  },
  { immediate: true },
)

const submit = handleSubmit(async (values) => {
  formError.value = null
  try {
    await addQualification.mutateAsync({
      crewId: props.crewId,
      body: {
        aircraftTypeId: values.aircraftTypeId,
        validFrom: values.validFrom,
        validUntil: values.validUntil || null,
      },
    })
    notify.success(t('crew.qualificationAdded'))
    visible.value = false
  } catch (error) {
    const outcome = mapFormError(error, FIELDS, setFieldError, t('errors.generic'))
    if (outcome.kind === 'summary') formError.value = outcome.message
    else if (outcome.kind !== 'fields') notify.error(error)
  }
})
</script>

<template>
  <FormDialog
    v-model:visible="visible"
    :header="t('crew.addQualification')"
    :submit-label="t('forms.add')"
    :dirty="meta.dirty"
    :saving="addQualification.isPending.value"
    :error="formError"
    @submit="submit"
  >
    <FormField
      :label="t('crew.aircraftType')"
      input-id="qual-type"
      :error="fieldErrors.aircraftTypeId"
      required
    >
      <template #default="{ invalid }">
        <Select
          v-model="aircraftTypeId"
          input-id="qual-type"
          :aria-label="t('crew.aircraftType')"
          :options="refData.typeOptions.value"
          option-label="label"
          option-value="value"
          :invalid="invalid"
        />
      </template>
    </FormField>
    <div class="grid">
      <FormField
        :label="t('crew.validFrom')"
        input-id="qual-from"
        :error="fieldErrors.validFrom"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...validFromAttrs }"
            v-model="validFrom"
            type="date"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('crew.validUntil')"
        input-id="qual-until"
        :error="fieldErrors.validUntil"
        :help="t('crew.validUntilOptional')"
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...validUntilAttrs }"
            v-model="validUntil"
            type="date"
            :invalid="invalid"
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
