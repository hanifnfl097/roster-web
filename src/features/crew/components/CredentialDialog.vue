<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import type { CredentialResponse } from '@/api/types'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import DateField from '@/shared/components/DateField.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { mapFormError } from '@/shared/util/formErrors'
import { CREDENTIAL_LABEL_KEYS, CREDENTIAL_TYPES, CREW_LIMITS } from '../model/crewRules'
import { useCrewMutations } from '../queries/useCrew'

/** Tambah kredensial atau perbarui (misalnya perpanjangan) dengan If-Match (PRD frontend 13). */
const props = defineProps<{ crewId: string; credential?: CredentialResponse | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ reload: [] }>()
const { t } = useI18n()
const notify = useNotify()
const { addCredential, updateCredential } = useCrewMutations()
const editing = computed(() => Boolean(props.credential?.id))

const schema = toTypedSchema(
  z
    .object({
      type: z.enum(['LICENSE', 'MEDICAL', 'RECURRENT_TRAINING', 'SEP_TRAINING'], {
        message: t('forms.required'),
      }),
      referenceNo: z
        .string()
        .trim()
        .max(CREW_LIMITS.referenceNo, t('forms.tooLong', { max: CREW_LIMITS.referenceNo })),
      validFrom: z.string().min(1, t('forms.required')),
      validUntil: z.string().min(1, t('forms.required')),
    })
    .refine((v) => v.validUntil >= v.validFrom, {
      message: t('forms.endBeforeStart'),
      path: ['validUntil'],
    }),
)
const FIELDS = ['type', 'referenceNo', 'validFrom', 'validUntil'] as const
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
const [referenceNo, referenceAttrs] = defineField('referenceNo')
const [validFrom, validFromAttrs] = defineField('validFrom')
const [validUntil, validUntilAttrs] = defineField('validUntil')
const formError = ref<string | null>(null)
const conflict = ref(false)

watch(
  visible,
  (open) => {
    if (!open) return
    formError.value = null
    const c = props.credential
    resetForm({
      values: {
        type: c?.type,
        referenceNo: c?.referenceNo ?? '',
        validFrom: c?.validFrom ?? '',
        validUntil: c?.validUntil ?? '',
      },
    })
  },
  { immediate: true },
)

const typeOptions = computed(() =>
  CREDENTIAL_TYPES.map((value) => ({ value, label: t(CREDENTIAL_LABEL_KEYS[value]) })),
)
const saving = computed(() => addCredential.isPending.value || updateCredential.isPending.value)

const submit = handleSubmit(async (values) => {
  formError.value = null
  const body = { ...values, referenceNo: values.referenceNo || null }
  try {
    if (editing.value && props.credential?.id) {
      await updateCredential.mutateAsync({
        crewId: props.crewId,
        id: props.credential.id,
        version: props.credential.version ?? 0,
        body,
      })
    } else {
      await addCredential.mutateAsync({ crewId: props.crewId, body })
    }
    notify.success(editing.value ? t('crew.credentialUpdated') : t('crew.credentialAdded'))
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
    :header="editing ? t('crew.editCredential') : t('crew.addCredential')"
    :submit-label="editing ? t('forms.save') : t('forms.add')"
    :dirty="meta.dirty"
    :saving="saving"
    :error="formError"
    @submit="submit"
    @reload="reload"
  >
    <div class="grid">
      <FormField
        :label="t('crew.credentialTypeLabel')"
        input-id="cred-type"
        :error="fieldErrors.type"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="type"
            input-id="cred-type"
            :aria-label="t('crew.credentialTypeLabel')"
            :options="typeOptions"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('crew.referenceNo')"
        input-id="cred-ref"
        :error="fieldErrors.referenceNo"
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...referenceAttrs }"
            v-model="referenceNo"
            :invalid="invalid"
            :maxlength="CREW_LIMITS.referenceNo"
            autocomplete="off"
          />
        </template>
      </FormField>
    </div>
    <div class="grid">
      <FormField
        :label="t('crew.validFrom')"
        input-id="cred-from"
        :error="fieldErrors.validFrom"
        required
      >
        <template #default="{ attrs, invalid }">
          <DateField
            v-bind="{ ...attrs, ...validFromAttrs }"
            v-model="validFrom"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('crew.validUntil')"
        input-id="cred-until"
        :error="fieldErrors.validUntil"
        required
      >
        <template #default="{ attrs, invalid }">
          <DateField
            v-bind="{ ...attrs, ...validUntilAttrs }"
            v-model="validUntil"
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
