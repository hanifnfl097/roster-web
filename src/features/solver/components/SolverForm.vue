<script setup lang="ts">
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import InputNumber from 'primevue/inputnumber'
import Slider from 'primevue/slider'
import { reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import FormField from '@/shared/components/FormField.vue'
import {
  DEFAULT_SOLVER_FORM,
  FAIRNESS_MAX,
  FAIRNESS_MIN,
  TIME_LIMIT_MAX,
  TIME_LIMIT_MIN,
  type SolverForm,
} from '../model/solverModel'

/** Formulir mulai solver (PRD frontend 16); rentang dan bawaan dari kontrak. */
withDefaults(defineProps<{ disabled?: boolean; loading?: boolean }>(), {
  disabled: false,
  loading: false,
})
const emit = defineEmits<{ start: [form: SolverForm] }>()
const { t } = useI18n()
const form = reactive<SolverForm>({ ...DEFAULT_SOLVER_FORM })
</script>

<template>
  <form
    class="form"
    novalidate
    data-testid="solver-form"
    @submit.prevent="emit('start', { ...form })"
  >
    <FormField
      :label="t('solver.timeLimit')"
      input-id="solver-time-limit"
      :help="t('solver.timeLimitHelp', { min: TIME_LIMIT_MIN, max: TIME_LIMIT_MAX })"
    >
      <template #default="{ attrs }">
        <InputNumber
          v-model="form.timeLimitSeconds"
          :input-id="attrs.id"
          :aria-describedby="attrs['aria-describedby']"
          :min="TIME_LIMIT_MIN"
          :max="TIME_LIMIT_MAX"
          :use-grouping="false"
          suffix=" s"
          :disabled="disabled"
        />
      </template>
    </FormField>
    <div class="check">
      <Checkbox v-model="form.lockExisting" input-id="solver-lock" binary :disabled="disabled" />
      <label for="solver-lock">{{ t('solver.lockExisting') }}</label>
    </div>
    <div class="slider">
      <span id="solver-fairness-label" class="label">
        {{ t('solver.fairness') }}
        <strong>{{ form.fairness }}</strong>
      </span>
      <Slider
        v-model="form.fairness"
        :min="FAIRNESS_MIN"
        :max="FAIRNESS_MAX"
        :step="1"
        :disabled="disabled"
        aria-labelledby="solver-fairness-label"
      />
      <small class="help">{{
        t('solver.fairnessHelp', { min: FAIRNESS_MIN, max: FAIRNESS_MAX })
      }}</small>
    </div>
    <Button
      type="submit"
      :label="t('solver.start')"
      icon="pi pi-bolt"
      :disabled="disabled"
      :loading="loading"
    />
  </form>
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-4);
  align-content: start;
}

.check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.slider {
  display: grid;
  gap: var(--space-2);
}

.label {
  font-weight: 600;
}

.help {
  color: var(--c-text-muted);
}
</style>
