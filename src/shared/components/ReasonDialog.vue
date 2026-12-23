<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import FormField from './FormField.vue'

/** Dialog satu kolom alasan wajib; panjang mengikuti kontrak (PRD frontend 9). */
const props = withDefaults(
  defineProps<{
    title: string
    confirmLabel: string
    label?: string
    min?: number
    max?: number
    danger?: boolean
    loading?: boolean
  }>(),
  { label: undefined, min: 5, max: 200, danger: false, loading: false },
)
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ confirm: [reason: string] }>()
const { t } = useI18n()

const reason = ref('')
const touched = ref(false)
watch(visible, (open) => {
  if (open) {
    reason.value = ''
    touched.value = false
  }
})

const schema = computed(() =>
  z
    .string()
    .trim()
    .min(props.min, t('dialogs.reasonTooShort', { min: props.min }))
    .max(props.max, t('dialogs.reasonTooLong', { max: props.max })),
)
const error = computed(() => {
  const result = schema.value.safeParse(reason.value)
  return result.success ? null : (result.error.issues[0]?.message ?? null)
})

function submit(): void {
  touched.value = true
  if (error.value === null) emit('confirm', reason.value.trim())
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="title"
    :closable="!loading"
    :style="{ width: '30rem' }"
  >
    <form class="body" @submit.prevent="submit">
      <slot />
      <FormField
        :label="label ?? t('dialogs.reasonLabel')"
        input-id="reason-input"
        :error="touched ? error : null"
        :help="t('dialogs.reasonHelp', { min, max })"
        required
      >
        <template #default="{ attrs, invalid }">
          <Textarea
            v-bind="attrs"
            v-model="reason"
            :aria-label="label ?? t('dialogs.reasonLabel')"
            :invalid="invalid"
            :maxlength="max"
            rows="3"
            auto-resize
          />
        </template>
      </FormField>
    </form>
    <template #footer>
      <Button
        :label="t('common.cancel')"
        severity="secondary"
        text
        :disabled="loading"
        @click="visible = false"
      />
      <Button
        :label="confirmLabel"
        :severity="danger ? 'danger' : undefined"
        :loading="loading"
        @click="submit"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.body {
  display: grid;
  gap: var(--space-3);
}
</style>
