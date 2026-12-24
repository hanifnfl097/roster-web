<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { ABSENCE_LABEL_KEYS } from '@/shared/util/domainLabels'
import { mapFormError } from '@/shared/util/formErrors'
import { ABSENCE_TYPES, CREW_LIMITS } from '../model/crewRules'
import { useCrewMutations } from '../queries/useCrew'

/**
 * Tambah absensi manual (PRD frontend 13). DUPLICATE_RESOURCE berarti rentangnya tumpang tindih
 * dengan absensi lain; pesannya tampil di atas formulir.
 */
const props = defineProps<{ crewId: string }>()
const visible = defineModel<boolean>('visible', { required: true })
const { t } = useI18n()
const notify = useNotify()
const { addAbsence } = useCrewMutations()

const schema = toTypedSchema(
  z
    .object({
      type: z.enum(['ANNUAL_LEAVE', 'SICK', 'TRAINING', 'OTHER'], { message: t('forms.required') }),
      startDate: z.string().min(1, t('forms.required')),
      endDate: z.string().min(1, t('forms.required')),
      note: z
        .string()
        .trim()
        .max(CREW_LIMITS.note, t('forms.tooLong', { max: CREW_LIMITS.note })),
    })
    .refine((v) => v.endDate >= v.startDate, {
      message: t('forms.endBeforeStart'),
      path: ['endDate'],
    }),
)
const FIELDS = ['type', 'startDate', 'endDate', 'note'] as const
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
const [type] = defineField('type')
const [startDate, startAttrs] = defineField('startDate')
const [endDate, endAttrs] = defineField('endDate')
const [note, noteAttrs] = defineField('note')
const formError = ref<string | null>(null)

watch(
  visible,
  (open) => {
    if (!open) return
    formError.value = null
    resetForm({ values: { type: undefined, startDate: '', endDate: '', note: '' } })
  },
  { immediate: true },
)

const typeOptions = computed(() =>
  ABSENCE_TYPES.map((value) => ({ value, label: t(ABSENCE_LABEL_KEYS[value]) })),
)

const submit = handleSubmit(async (values) => {
  formError.value = null
  try {
    await addAbsence.mutateAsync({
      crewId: props.crewId,
      body: { ...values, note: values.note || null },
    })
    notify.success(t('crew.absenceAdded'))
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
    :header="t('crew.addAbsence')"
    :submit-label="t('forms.add')"
    :dirty="meta.dirty"
    :saving="addAbsence.isPending.value"
    :error="formError"
    @submit="submit"
  >
    <FormField
      :label="t('crew.absenceType')"
      input-id="absence-type"
      :error="fieldErrors.type"
      required
    >
      <template #default="{ invalid }">
        <Select
          v-model="type"
          input-id="absence-type"
          :aria-label="t('crew.absenceType')"
          :options="typeOptions"
          option-label="label"
          option-value="value"
          :invalid="invalid"
        />
      </template>
    </FormField>
    <div class="grid">
      <FormField
        :label="t('crew.startDate')"
        input-id="absence-start"
        :error="fieldErrors.startDate"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...startAttrs }"
            v-model="startDate"
            type="date"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('crew.endDate')"
        input-id="absence-end"
        :error="fieldErrors.endDate"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...endAttrs }"
            v-model="endDate"
            type="date"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>
    <FormField :label="t('crew.note')" input-id="absence-note" :error="fieldErrors.note">
      <template #default="{ attrs, invalid }">
        <Textarea
          v-bind="{ ...attrs, ...noteAttrs }"
          v-model="note"
          :aria-label="t('crew.note')"
          :invalid="invalid"
          :maxlength="CREW_LIMITS.note"
          rows="2"
          auto-resize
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
