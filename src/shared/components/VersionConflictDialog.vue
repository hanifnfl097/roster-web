<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { useI18n } from 'vue-i18n'

/**
 * Muncul pada 409 VERSION_CONFLICT (PRD frontend 17). Tidak pernah menyimpan: "Muat ulang"
 * membuang isian, "Terapkan" mengisi ulang isian di atas data terbaru agar pengguna menyimpan lagi.
 * Slot bawaan untuk ringkasan beda (isian Anda dan data sekarang).
 */
withDefaults(defineProps<{ loading?: boolean; canReapply?: boolean }>(), {
  loading: false,
  canReapply: true,
})
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ reload: []; reapply: [] }>()
const { t } = useI18n()
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :header="t('dialogs.conflictTitle')"
    :closable="false"
    :style="{ width: '32rem' }"
  >
    <div class="body">
      <p>{{ t('dialogs.conflictBody') }}</p>
      <slot />
    </div>
    <template #footer>
      <Button
        v-if="canReapply"
        :label="t('dialogs.conflictReapply')"
        severity="secondary"
        :disabled="loading"
        @click="emit('reapply')"
      />
      <Button :label="t('dialogs.conflictReload')" :loading="loading" @click="emit('reload')" />
    </template>
  </Dialog>
</template>

<style scoped>
.body {
  display: grid;
  gap: var(--space-2);
}

.body p {
  margin: 0;
}
</style>
