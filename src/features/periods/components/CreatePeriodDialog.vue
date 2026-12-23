<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { useForm } from 'vee-validate'
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import { ApiError } from '@/api/errors'
import type { PeriodRequest, PeriodResponse } from '@/api/types'
import FormField from '@/shared/components/FormField.vue'
import { useApis } from '@/shared/composables/useApis'
import { useNotify } from '@/shared/composables/useNotify'
import { invalidateAfter } from '@/shared/query'
import { describeError } from '@/shared/util/describeError'

/** Panjang nama dari kontrak (PeriodRequest.name maxLength). */
const NAME_MAX = 60

const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ created: [period: PeriodResponse] }>()
const { t } = useI18n()
const { periods } = useApis()
const client = useQueryClient()
const notify = useNotify()

const schema = toTypedSchema(
  z
    .object({
      name: z
        .string()
        .trim()
        .min(1, t('periods.nameRequired'))
        .max(NAME_MAX, t('periods.nameTooLong', { max: NAME_MAX })),
      startDate: z.string().min(1, t('periods.dateRequired')),
      endDate: z.string().min(1, t('periods.dateRequired')),
    })
    .refine((v) => v.endDate >= v.startDate, {
      message: t('periods.endBeforeStart'),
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
  initialValues: { name: '', startDate: '', endDate: '' },
})
const [name, nameAttrs] = defineField('name')
const [startDate, startAttrs] = defineField('startDate')
const [endDate, endAttrs] = defineField('endDate')
const formError = ref<string | null>(null)

watch(visible, (open) => {
  if (open) {
    resetForm()
    formError.value = null
  }
})

const create = useMutation({
  mutationFn: (body: PeriodRequest) => periods.create(body),
  meta: { localErrors: true },
  onSuccess: () => invalidateAfter(client, 'periodCreated'),
})

const submit = handleSubmit(async (values) => {
  formError.value = null
  try {
    const period = await create.mutateAsync(values)
    notify.success(t('periods.created', { name: period.name ?? values.name }))
    visible.value = false
    emit('created', period)
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    const presentation = describeError(error)
    if (presentation.kind !== 'fields') {
      notify.error(error)
      return
    }
    let mapped = false
    for (const [field, issue] of Object.entries(presentation.fields)) {
      if (field === 'name' || field === 'startDate' || field === 'endDate') {
        setFieldError(field, issue)
        mapped = true
      }
    }
    // Rentang tumpang tindih (DUPLICATE_RESOURCE) tampil di bawah kolom tanggal (PRD 11).
    if (!mapped) {
      if (error.code === 'DUPLICATE_RESOURCE') setFieldError('endDate', error.message)
      else formError.value = presentation.summary ?? t('errors.generic')
    }
  }
})
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="t('periods.createTitle')"
    :closable="!create.isPending.value"
    :style="{ width: '30rem' }"
  >
    <form class="form" novalidate @submit.prevent="submit">
      <Message v-if="formError" severity="error" :closable="false">{{ formError }}</Message>
      <FormField
        :label="t('periods.name')"
        input-id="period-name"
        :error="fieldErrors.name"
        :help="t('periods.nameHelp')"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...nameAttrs }"
            v-model="name"
            :invalid="invalid"
            :maxlength="NAME_MAX"
            autocomplete="off"
          />
        </template>
      </FormField>
      <div class="dates">
        <FormField
          :label="t('periods.startDate')"
          input-id="period-start"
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
          :label="t('periods.endDate')"
          input-id="period-end"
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
      <button type="submit" hidden />
    </form>
    <template #footer>
      <Button
        :label="t('common.cancel')"
        severity="secondary"
        text
        :disabled="create.isPending.value"
        @click="visible = false"
      />
      <Button
        :label="t('periods.createSubmit')"
        :loading="create.isPending.value"
        @click="submit"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-4);
}

.dates {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
}
</style>
