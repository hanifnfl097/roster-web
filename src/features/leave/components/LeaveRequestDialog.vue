<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import { ApiError } from '@/api/errors'
import type { LeaveConflict } from '@/api/types'
import FormField from '@/shared/components/FormField.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { describeError } from '@/shared/util/describeError'
import { ABSENCE_LABEL_KEYS } from '@/shared/util/domainLabels'
import { LEAVE_NOTE_MAX, REQUESTABLE_LEAVE_TYPES } from '../model/leaveRules'
import { useLeaveMutations } from '../queries/useLeave'
import LeaveConflictList from './LeaveConflictList.vue'

/**
 * Ajukan cuti (PRD frontend 15). Bila respons memuat conflicts[], dialog beralih ke hasil yang
 * menyebut penugasan bertabrakan: pengajuan tetap tersimpan, ini peringatan.
 */
const visible = defineModel<boolean>('visible', { required: true })
const { t } = useI18n()
const notify = useNotify()
const { create } = useLeaveMutations()

const typeOptions = computed(() =>
  REQUESTABLE_LEAVE_TYPES.map((value) => ({ value, label: t(ABSENCE_LABEL_KEYS[value]) })),
)
const schema = toTypedSchema(
  z
    .object({
      type: z.enum(['ANNUAL_LEAVE', 'TRAINING', 'OTHER'], { message: t('leave.typeRequired') }),
      startDate: z.string().min(1, t('leave.dateRequired')),
      endDate: z.string().min(1, t('leave.dateRequired')),
      reason: z
        .string()
        .trim()
        .max(LEAVE_NOTE_MAX, t('leave.reasonTooLong', { max: LEAVE_NOTE_MAX })),
    })
    .refine((v) => v.endDate >= v.startDate, {
      message: t('leave.endBeforeStart'),
      path: ['endDate'],
    }),
)
const {
  defineField,
  errors: fieldErrors,
  handleSubmit,
  resetForm,
  setFieldError,
} = useForm({
  validationSchema: schema,
  initialValues: {
    type: 'ANNUAL_LEAVE' as const,
    startDate: '',
    endDate: '',
    reason: '',
  },
})
const [type] = defineField('type')
const [startDate, startAttrs] = defineField('startDate')
const [endDate, endAttrs] = defineField('endDate')
const [reason, reasonAttrs] = defineField('reason')
const formError = ref<string | null>(null)
const conflicts = ref<LeaveConflict[] | null>(null)

watch(visible, (open) => {
  if (open) {
    resetForm()
    formError.value = null
    conflicts.value = null
  }
})

const FIELDS = ['type', 'startDate', 'endDate', 'reason'] as const

const submit = handleSubmit(async (values) => {
  formError.value = null
  try {
    const saved = await create.mutateAsync({
      type: values.type,
      startDate: values.startDate,
      endDate: values.endDate,
      reason: values.reason || undefined,
    })
    notify.success(t('leave.submitted'))
    if (saved.conflicts && saved.conflicts.length > 0) conflicts.value = saved.conflicts
    else visible.value = false
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    const presentation = describeError(error)
    if (presentation.kind !== 'fields') {
      notify.error(error)
      return
    }
    let mapped = false
    for (const [field, issue] of Object.entries(presentation.fields)) {
      const known = FIELDS.find((name) => name === field)
      if (known) {
        setFieldError(known, issue)
        mapped = true
      }
    }
    if (!mapped) formError.value = presentation.summary ?? t('errors.generic')
  }
})
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="conflicts ? t('leave.conflictTitle') : t('leave.requestTitle')"
    :closable="!create.isPending.value"
    :style="{ width: '30rem' }"
    :breakpoints="{ '575px': '95vw' }"
  >
    <div v-if="conflicts" class="result" data-testid="leave-conflict-result">
      <Message severity="warn" :closable="false">{{ t('leave.conflictBody') }}</Message>
      <LeaveConflictList :conflicts="conflicts" />
    </div>
    <form v-else class="form" novalidate @submit.prevent="submit">
      <Message v-if="formError" severity="error" :closable="false">{{ formError }}</Message>
      <FormField :label="t('leave.type')" input-id="leave-type" :error="fieldErrors.type" required>
        <template #default="{ invalid }">
          <Select
            v-model="type"
            input-id="leave-type"
            :aria-label="t('leave.type')"
            :options="typeOptions"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <div class="dates">
        <FormField
          :label="t('leave.startDate')"
          input-id="leave-start"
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
          :label="t('leave.endDate')"
          input-id="leave-end"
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
      <FormField
        :label="t('leave.reason')"
        input-id="leave-reason"
        :error="fieldErrors.reason"
        :help="t('leave.reasonHelp', { max: LEAVE_NOTE_MAX })"
      >
        <template #default="{ attrs, invalid }">
          <Textarea
            v-bind="{ ...attrs, ...reasonAttrs }"
            v-model="reason"
            :aria-label="t('leave.reason')"
            :invalid="invalid"
            :maxlength="LEAVE_NOTE_MAX"
            rows="2"
            auto-resize
          />
        </template>
      </FormField>
      <button type="submit" hidden />
    </form>
    <template #footer>
      <Button v-if="conflicts" :label="t('leave.close')" @click="visible = false" />
      <template v-else>
        <Button
          :label="t('common.cancel')"
          severity="secondary"
          text
          :disabled="create.isPending.value"
          @click="visible = false"
        />
        <Button :label="t('leave.submit')" :loading="create.isPending.value" @click="submit" />
      </template>
    </template>
  </Dialog>
</template>

<style scoped>
.form,
.result {
  display: grid;
  gap: var(--space-4);
}

.dates {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: var(--space-3);
}
</style>
