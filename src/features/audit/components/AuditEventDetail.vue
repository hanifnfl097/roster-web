<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import { diffDocs } from '../model/auditModel'
import { useAuditEvent } from '../queries/useAudit'

/**
 * Rincian satu kejadian (PRD frontend 16): before dan after sebagai pasangan kunci dan nilai, kunci
 * yang berubah ditandai. JSON mentah hanya di bagian yang dilipat.
 */
const props = defineProps<{ eventId: string }>()
const { t } = useI18n()
const detail = useAuditEvent(() => props.eventId)
const rows = computed(() =>
  detail.data.value ? diffDocs(detail.data.value.before, detail.data.value.after) : [],
)
const raw = computed(() =>
  JSON.stringify({ before: detail.data.value?.before, after: detail.data.value?.after }, null, 2),
)
</script>

<template>
  <div class="detail" data-testid="audit-detail">
    <ErrorState v-if="detail.error.value" :error="detail.error.value" @retry="detail.refetch()" />
    <LoadingSkeleton v-else-if="!detail.data.value" :rows="3" />
    <template v-else>
      <p v-if="rows.length === 0" class="muted">{{ t('audit.noDocument') }}</p>
      <table v-else class="diff" :aria-label="t('audit.diffLabel')">
        <thead>
          <tr>
            <th scope="col">{{ t('audit.field') }}</th>
            <th scope="col">{{ t('audit.before') }}</th>
            <th scope="col">{{ t('audit.after') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.key" :class="{ changed: row.changed }">
            <th scope="row" class="key">
              {{ row.key }}
              <span v-if="row.changed" class="changed-tag">{{ t('audit.changed') }}</span>
            </th>
            <td>{{ row.before ?? '–' }}</td>
            <td>{{ row.after ?? '–' }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="detail.data.value.requestId" class="muted">
        {{ t('audit.requestId', { id: detail.data.value.requestId }) }}
      </p>
      <details class="raw">
        <summary>{{ t('audit.rawJson') }}</summary>
        <pre tabindex="0">{{ raw }}</pre>
      </details>
    </template>
  </div>
</template>

<style scoped>
.detail {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
}

.diff {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
}

.diff th,
.diff td {
  padding: var(--space-1) var(--space-2);
  border-bottom: 1px solid var(--c-border);
  text-align: left;
  vertical-align: top;
  overflow-wrap: anywhere;
}

.key {
  font-family: var(--font-mono, monospace);
  font-weight: 500;
}

.changed {
  background: var(--c-warning-bg, #fff7e6);
}

.changed-tag {
  margin-left: var(--space-1);
  font-family: inherit;
  font-size: var(--text-xs, 0.75rem);
  font-weight: 600;
}

.muted {
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}

.raw pre {
  max-height: 20rem;
  overflow: auto;
  font-size: var(--text-xs, 0.75rem);
  white-space: pre-wrap;
}
</style>
