<script setup lang="ts">
import Button from 'primevue/button'
import Message from 'primevue/message'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useApis } from '@/shared/composables/useApis'
import { usePolling } from '@/shared/query'
import { useSessionStore } from '@/shared/session'
import { nowIso } from '@/shared/util/time'
import { usePeriodReload } from '../queries/useRosterMutations'

/** Interval polling perubahan rekan (PRD frontend 17: 30 detik). */
const POLL_MS = 30_000
/**
 * Banyaknya kejadian yang diperiksa per polling. PRD menulis size=1, tetapi satu kejadian tidak
 * dapat membedakan perubahan sendiri dari perubahan rekan (ADR 0002).
 */
const POLL_SIZE = 20

const props = defineProps<{ periodId: string }>()
const { t } = useI18n()
const { audit } = useApis()
const store = useSessionStore()
const reload = usePeriodReload()

const changed = ref(false)
let since = nowIso()

async function check(): Promise<void> {
  if (changed.value) return
  try {
    const page = await audit.list({ periodId: props.periodId, since, size: POLL_SIZE })
    const events = page.content ?? []
    for (const event of events) {
      if (event.occurredAt && event.occurredAt > since) since = event.occurredAt
    }
    if (events.some((e) => e.actorUserId && e.actorUserId !== store.user?.id)) changed.value = true
  } catch {
    // Polling latar belakang: kegagalan sementara diabaikan, dicoba lagi pada putaran berikutnya.
  }
}

usePolling(check, POLL_MS)

async function onReload(): Promise<void> {
  changed.value = false
  since = nowIso()
  await reload()
}
</script>

<template>
  <Message v-if="changed" severity="info" :closable="false" data-testid="collaborator-banner">
    <span class="banner">
      {{ t('rosterUi.collaborator.changed') }}
      <Button :label="t('rosterUi.collaborator.reload')" size="small" text @click="onReload" />
    </span>
  </Message>
</template>

<style scoped>
.banner {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
</style>
