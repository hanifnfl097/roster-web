<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import EmptyState from '@/shared/components/EmptyState.vue'

const { t } = useI18n()
const route = useRoute()
</script>

<template>
  <section class="page">
    <h1 tabindex="-1" data-page-heading>{{ t(route.meta.titleKey) }}</h1>
    <EmptyState
      :title="t(route.meta.titleKey)"
      :body="t('common.notAvailableYet')"
      icon="pi pi-wrench"
    />
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-6);
}
</style>
