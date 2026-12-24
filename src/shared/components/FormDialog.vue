<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ConfirmDialog from './ConfirmDialog.vue'
import VersionConflictDialog from './VersionConflictDialog.vue'

/**
 * Dialog formulir data master (PRD frontend 13): ringkasan galat di atas, tombol simpan mati selama
 * permintaan berjalan, konfirmasi sebelum menutup bila ada perubahan belum disimpan
 * (UnsavedChangesGuard), dan VersionConflictDialog pada 409 VERSION_CONFLICT.
 */
const props = withDefaults(
  defineProps<{
    header: string
    submitLabel: string
    dirty?: boolean
    saving?: boolean
    error?: string | null
    width?: string
  }>(),
  { dirty: false, saving: false, error: null, width: '34rem' },
)
const visible = defineModel<boolean>('visible', { required: true })
const conflict = defineModel<boolean>('conflict', { default: false })
const emit = defineEmits<{ submit: []; reload: [] }>()
const { t } = useI18n()
const confirmDiscard = ref(false)

function requestClose(): void {
  if (props.saving) return
  if (props.dirty) confirmDiscard.value = true
  else visible.value = false
}

function onVisible(next: boolean): void {
  if (next) visible.value = true
  else requestClose()
}

function discard(): void {
  confirmDiscard.value = false
  visible.value = false
}

function reload(): void {
  conflict.value = false
  emit('reload')
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    :header="header"
    :closable="!saving"
    :style="{ width }"
    :breakpoints="{ '575px': '95vw' }"
    @update:visible="onVisible"
  >
    <form class="form" novalidate @submit.prevent="emit('submit')">
      <Message v-if="error" severity="error" :closable="false" data-testid="form-error">
        {{ error }}
      </Message>
      <slot name="problems" />
      <slot />
      <button type="submit" hidden />
    </form>
    <template #footer>
      <Button
        :label="t('common.cancel')"
        severity="secondary"
        text
        :disabled="saving"
        @click="requestClose"
      />
      <Button :label="submitLabel" :loading="saving" @click="emit('submit')" />
    </template>
  </Dialog>
  <ConfirmDialog
    v-model:visible="confirmDiscard"
    :title="t('forms.discardTitle')"
    :confirm-label="t('forms.discardConfirm')"
    :cancel-label="t('forms.keepEditing')"
    danger
    @confirm="discard"
  >
    {{ t('forms.discardBody') }}
  </ConfirmDialog>
  <VersionConflictDialog v-model:visible="conflict" :can-reapply="false" @reload="reload" />
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-3);
}
</style>
