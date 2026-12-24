<script setup lang="ts">
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AircraftTypeResponse } from '@/api/types'
import FormDialog from '@/shared/components/FormDialog.vue'
import { useNotify } from '@/shared/composables/useNotify'
import { POSITION_LABEL_KEYS, POSITION_ORDER } from '@/shared/util/domainLabels'
import { mapFormError } from '@/shared/util/formErrors'
import {
  COMPLEMENT_MAX,
  complementProblem,
  toComplements,
  toRows,
  type ComplementProblem,
  type ComplementRow,
} from '../model/complements'
import { useReferenceMutations } from '../queries/useReference'

/**
 * Ubah komplemen (PRD frontend 13): baris posisi dan jumlah, dikirim utuh lewat
 * PUT /aircraft-types/{id}/complements (mengganti seluruh komplemen).
 */
const props = defineProps<{ aircraftType: AircraftTypeResponse | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ reload: [] }>()
const { t } = useI18n()
const notify = useNotify()
const { setComplements } = useReferenceMutations()
const rows = ref<ComplementRow[]>([])
const initial = ref('')
const formError = ref<string | null>(null)
const conflict = ref(false)
const touched = ref(false)

watch(
  visible,
  (open) => {
    if (!open) return
    rows.value = toRows(props.aircraftType?.complements)
    initial.value = JSON.stringify(rows.value)
    formError.value = null
    touched.value = false
  },
  { immediate: true },
)

const dirty = computed(() => JSON.stringify(rows.value) !== initial.value)
const problem = computed(() => complementProblem(rows.value))
const PROBLEM_KEYS: Readonly<Record<ComplementProblem, string>> = {
  empty: 'reference.complementEmpty',
  missingPosition: 'reference.complementMissingPosition',
  invalidCount: 'reference.complementInvalidCount',
  duplicatePosition: 'reference.complementDuplicate',
}
const positionOptions = computed(() =>
  POSITION_ORDER.map((value) => ({ value, label: t(POSITION_LABEL_KEYS[value]) })),
)

function addRow(): void {
  rows.value.push({ position: null, requiredCount: 1 })
}
function removeRow(index: number): void {
  rows.value.splice(index, 1)
}

async function submit(): Promise<void> {
  touched.value = true
  formError.value = null
  const type = props.aircraftType
  if (problem.value || !type?.id) return
  try {
    await setComplements.mutateAsync({
      id: type.id,
      version: type.version ?? 0,
      complements: toComplements(rows.value),
    })
    notify.success(t('reference.complementSaved'))
    visible.value = false
  } catch (error) {
    const outcome = mapFormError(error, [] as const, () => undefined, t('errors.generic'))
    if (outcome.kind === 'summary') formError.value = outcome.message
    else if (outcome.kind === 'conflict') conflict.value = true
    else notify.error(error)
  }
}

function reload(): void {
  visible.value = false
  emit('reload')
}
</script>

<template>
  <FormDialog
    v-model:visible="visible"
    v-model:conflict="conflict"
    :header="t('reference.complementTitle', { code: aircraftType?.code ?? '' })"
    :submit-label="t('forms.save')"
    :dirty="dirty"
    :saving="setComplements.isPending.value"
    :error="formError ?? (touched && problem ? t(PROBLEM_KEYS[problem]) : null)"
    @submit="submit"
    @reload="reload"
  >
    <ul class="rows" :aria-label="t('reference.complementRows')">
      <li v-for="(row, index) in rows" :key="index" class="row" data-testid="complement-row">
        <Select
          v-model="row.position"
          :input-id="`complement-position-${index}`"
          :aria-label="t('reference.complementPosition', { n: index + 1 })"
          :options="positionOptions"
          option-label="label"
          option-value="value"
          :placeholder="t('reference.choosePosition')"
        />
        <InputNumber
          v-model="row.requiredCount"
          :input-id="`complement-count-${index}`"
          :aria-label="t('reference.complementCount', { n: index + 1 })"
          :min="1"
          :max="COMPLEMENT_MAX"
          show-buttons
          :use-grouping="false"
        />
        <Button
          icon="pi pi-trash"
          severity="danger"
          text
          :aria-label="t('reference.removeComplementRow', { n: index + 1 })"
          @click="removeRow(index)"
        />
      </li>
    </ul>
    <div>
      <Button :label="t('reference.addComplementRow')" icon="pi pi-plus" text @click="addRow" />
    </div>
  </FormDialog>
</template>

<style scoped>
.rows {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.row {
  display: grid;
  grid-template-columns: 1fr 9rem auto;
  align-items: center;
  gap: var(--space-2);
}
</style>
