<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { useI18n } from 'vue-i18n'

withDefaults(
  defineProps<{
    title: string
    /** Nama aksi pada tombol (bukan "Ya" atau "Tidak"). */
    confirmLabel: string
    cancelLabel?: string
    danger?: boolean
    loading?: boolean
  }>(),
  { cancelLabel: undefined, danger: false, loading: false },
)
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ confirm: [] }>()
const { t } = useI18n()
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="title"
    :closable="!loading"
    :style="{ width: '28rem' }"
  >
    <div class="body"><slot /></div>
    <template #footer>
      <Button
        :label="cancelLabel ?? t('common.cancel')"
        severity="secondary"
        text
        :disabled="loading"
        @click="visible = false"
      />
      <Button
        :label="confirmLabel"
        :severity="danger ? 'danger' : undefined"
        :loading="loading"
        @click="emit('confirm')"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.body {
  display: grid;
  gap: var(--space-2);
}
</style>
