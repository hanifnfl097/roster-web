<script setup lang="ts">
import Button from 'primevue/button'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <main class="status-page">
    <i class="pi pi-lock" aria-hidden="true" />
    <h1 tabindex="-1" data-page-heading>{{ t('pages.forbidden') }}</h1>
    <p>{{ t('pages.forbiddenBody') }}</p>
    <Button
      :label="t('common.backHome')"
      icon="pi pi-home"
      @click="router.push({ name: 'home' })"
    />
  </main>
</template>

<style scoped>
.status-page {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: var(--space-4);
  min-height: 100vh;
  padding: var(--space-4);
  text-align: center;
}

.status-page i {
  font-size: 2rem;
  color: var(--c-text-muted);
}

.status-page p {
  margin: 0;
}
</style>
