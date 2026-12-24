<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import InputText from 'primevue/inputtext'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import type { AircraftTypeResponse } from '@/api/types'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { mapFormError } from '@/shared/util/formErrors'
import { useReferenceMutations } from '../queries/useReference'

/** Tambah atau ubah tipe pesawat (kode dan nama); komplemen diubah di dialog sendiri. */
const props = defineProps<{ aircraftType?: AircraftTypeResponse | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ reload: [] }>()
const { t } = useI18n()
const notify = useNotify()
const { createAircraftType, updateAircraftType } = useReferenceMutations()
const editing = computed(() => Boolean(props.aircraftType?.id))

const schema = toTypedSchema(
  z.object({
    code: z
      .string()
      .trim()
      .min(1, t('forms.required'))
      .max(10, t('forms.tooLong', { max: 10 })),
    name: z
      .string()
      .trim()
      .min(1, t('forms.required'))
      .max(80, t('forms.tooLong', { max: 80 })),
  }),
)
const FIELDS = ['code', 'name'] as const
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
const [name, nameAttrs] = defineField('name')
const formError = ref<string | null>(null)
const conflict = ref(false)

watch(
  visible,
  (open) => {
    if (!open) return
    formError.value = null
    resetForm({
      values: { code: props.aircraftType?.code ?? '', name: props.aircraftType?.name ?? '' },
    })
  },
  { immediate: true },
)

const saving = computed(
  () => createAircraftType.isPending.value || updateAircraftType.isPending.value,
)
const submit = handleSubmit(async (values) => {
  formError.value = null
  try {
    if (editing.value && props.aircraftType?.id) {
      await updateAircraftType.mutateAsync({
        id: props.aircraftType.id,
        version: props.aircraftType.version ?? 0,
        body: values,
      })
    } else {
      await createAircraftType.mutateAsync(values)
    }
    notify.success(editing.value ? t('reference.typeUpdated') : t('reference.typeCreated'))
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
    :header="editing ? t('reference.editType') : t('reference.addType')"
    :submit-label="editing ? t('forms.save') : t('forms.add')"
    :dirty="meta.dirty"
    :saving="saving"
    :error="formError"
    @submit="submit"
    @reload="reload"
  >
    <FormField
      :label="t('reference.typeCode')"
      input-id="type-code"
      :error="fieldErrors.code"
      required
    >
      <template #default="{ attrs, invalid }">
        <InputText
          v-bind="{ ...attrs, ...codeAttrs }"
          v-model="code"
          :invalid="invalid"
          maxlength="10"
        />
      </template>
    </FormField>
    <FormField
      :label="t('reference.typeName')"
      input-id="type-name"
      :error="fieldErrors.name"
      required
    >
      <template #default="{ attrs, invalid }">
        <InputText
          v-bind="{ ...attrs, ...nameAttrs }"
          v-model="name"
          :invalid="invalid"
          maxlength="80"
        />
      </template>
    </FormField>
  </FormDialog>
</template>
