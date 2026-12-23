<script setup lang="ts">
import Skeleton from 'primevue/skeleton'
import { useI18n } from 'vue-i18n'

withDefaults(defineProps<{ rows?: number }>(), { rows: 3 })
const { t } = useI18n()
</script>

<template>
  <div class="skeleton" role="status" aria-busy="true">
    <span class="sr-only">{{ t('common.loading') }}</span>
    <Skeleton v-for="row in rows" :key="row" height="1.25rem" class="row" />
  </div>
</template>

<style scoped>
.skeleton {
  display: grid;
  gap: var(--space-2);
}
</style>
