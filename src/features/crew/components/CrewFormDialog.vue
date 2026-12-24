<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import type { CrewMemberResponse, Position, RoleGroup } from '@/api/types'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import { useReferenceOptions } from '@/shared/composables/useReferenceData'
import { useNotify } from '@/shared/composables/useNotify'
import { POSITION_LABEL_KEYS } from '@/shared/util/domainLabels'
import { mapFormError } from '@/shared/util/formErrors'
import {
  CREW_LIMITS,
  CREW_STATUSES,
  CREW_STATUS_LABEL_KEYS,
  ROLE_GROUPS,
  ROLE_GROUP_LABEL_KEYS,
  groupOf,
  positionsFor,
} from '../model/crewRules'
import { useCrewMutations } from '../queries/useCrew'

/**
 * Tambah atau ubah kru (PRD frontend 13). Pilihan posisi mengikuti kelompok; backend tetap
 * penentu, dan VALIDATION_FAILED tampil di kolomnya.
 */
const props = defineProps<{ crew?: CrewMemberResponse | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ saved: [crew: CrewMemberResponse]; reload: [] }>()
const { t } = useI18n()
const notify = useNotify()
const { create, update } = useCrewMutations()
const refData = useReferenceOptions()
const editing = computed(() => Boolean(props.crew?.id))

const schema = toTypedSchema(
  z.object({
    employeeNo: z
      .string()
      .trim()
      .min(1, t('forms.required'))
      .max(CREW_LIMITS.employeeNo, t('forms.tooLong', { max: CREW_LIMITS.employeeNo })),
    fullName: z
      .string()
      .trim()
      .min(1, t('forms.required'))
      .max(CREW_LIMITS.fullName, t('forms.tooLong', { max: CREW_LIMITS.fullName })),
    roleGroup: z.enum(['COCKPIT', 'CABIN'], { message: t('forms.required') }),
    position: z.enum(['CAPTAIN', 'FIRST_OFFICER', 'PURSER', 'FLIGHT_ATTENDANT'], {
      message: t('forms.required'),
    }),
    baseAirportId: z.string().min(1, t('forms.required')),
    hiredOn: z.string().min(1, t('forms.required')),
    status: z.enum(['ACTIVE', 'INACTIVE']),
  }),
)
const FIELDS = [
  'employeeNo',
  'fullName',
  'roleGroup',
  'position',
  'baseAirportId',
  'hiredOn',
  'status',
] as const

const {
  defineField,
  errors: fieldErrors,
  handleSubmit,
  resetForm,
  setFieldError,
  meta,
} = useForm({
  validationSchema: schema,
})
const [employeeNo, employeeNoAttrs] = defineField('employeeNo')
const [fullName, fullNameAttrs] = defineField('fullName')
const [roleGroup] = defineField('roleGroup')
const [position] = defineField('position')
const [baseAirportId] = defineField('baseAirportId')
const [hiredOn, hiredOnAttrs] = defineField('hiredOn')
const [status] = defineField('status')
const formError = ref<string | null>(null)
const conflict = ref(false)

watch(
  visible,
  (open) => {
    if (!open) return
    formError.value = null
    const c = props.crew
    resetForm({
      values: {
        employeeNo: c?.employeeNo ?? '',
        fullName: c?.fullName ?? '',
        roleGroup: c?.roleGroup,
        position: c?.position,
        baseAirportId: c?.baseAirportId ?? '',
        hiredOn: c?.hiredOn ?? '',
        status: c?.status ?? 'ACTIVE',
      },
    })
  },
  { immediate: true },
)

// Posisi yang tidak sesuai kelompok baru dikosongkan agar pengguna memilih ulang.
watch(roleGroup, (group) => {
  if (position.value && groupOf(position.value) !== group) position.value = undefined
})

const groupOptions = computed(() =>
  ROLE_GROUPS.map((value) => ({ value, label: t(ROLE_GROUP_LABEL_KEYS[value]) })),
)
const positionOptions = computed(() =>
  positionsFor(roleGroup.value as RoleGroup | undefined).map((value: Position) => ({
    value,
    label: t(POSITION_LABEL_KEYS[value]),
  })),
)
const statusOptions = computed(() =>
  CREW_STATUSES.map((value) => ({ value, label: t(CREW_STATUS_LABEL_KEYS[value]) })),
)
const saving = computed(() => create.isPending.value || update.isPending.value)

const submit = handleSubmit(async (values) => {
  formError.value = null
  const body = { ...values, status: values.status }
  try {
    const saved =
      editing.value && props.crew?.id
        ? await update.mutateAsync({
            id: props.crew.id,
            version: props.crew.version ?? 0,
            body,
          })
        : await create.mutateAsync(body)
    notify.success(editing.value ? t('crew.updated') : t('crew.created'))
    visible.value = false
    emit('saved', saved)
  } catch (error) {
    const outcome = mapFormError(error, FIELDS, setFieldError, t('errors.generic'))
    if (outcome.kind === 'summary') formError.value = outcome.message
    else if (outcome.kind === 'conflict') conflict.value = true
    else if (outcome.kind === 'other') notify.error(outcome.error)
  }
})

function reload(): void {
  visible.value = false
  emit('reload')
}
</script>

<template>
  <FormDialog
    v-model:visible="visible"
    v-model:conflict="conflict"
    :header="editing ? t('crew.editTitle') : t('crew.createTitle')"
    :submit-label="t('forms.save')"
    :dirty="meta.dirty"
    :saving="saving"
    :error="formError"
    @submit="submit"
    @reload="reload"
  >
    <div class="grid">
      <FormField
        :label="t('crew.employeeNo')"
        input-id="crew-employee-no"
        :error="fieldErrors.employeeNo"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...employeeNoAttrs }"
            v-model="employeeNo"
            :invalid="invalid"
            :maxlength="CREW_LIMITS.employeeNo"
            autocomplete="off"
          />
        </template>
      </FormField>
      <FormField
        :label="t('crew.hiredOn')"
        input-id="crew-hired-on"
        :error="fieldErrors.hiredOn"
        required
      >
        <template #default="{ attrs, invalid }">
          <InputText
            v-bind="{ ...attrs, ...hiredOnAttrs }"
            v-model="hiredOn"
            type="date"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>
    <FormField
      :label="t('crew.fullName')"
      input-id="crew-full-name"
      :error="fieldErrors.fullName"
      required
    >
      <template #default="{ attrs, invalid }">
        <InputText
          v-bind="{ ...attrs, ...fullNameAttrs }"
          v-model="fullName"
          :invalid="invalid"
          :maxlength="CREW_LIMITS.fullName"
          autocomplete="off"
        />
      </template>
    </FormField>
    <div class="grid">
      <FormField
        :label="t('crew.group')"
        input-id="crew-group"
        :error="fieldErrors.roleGroup"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="roleGroup"
            input-id="crew-group"
            :aria-label="t('crew.group')"
            :options="groupOptions"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        :label="t('crew.position')"
        input-id="crew-position"
        :error="fieldErrors.position"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="position"
            input-id="crew-position"
            :aria-label="t('crew.position')"
            :options="positionOptions"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>
    <div class="grid">
      <FormField
        :label="t('crew.base')"
        input-id="crew-base"
        :error="fieldErrors.baseAirportId"
        required
      >
        <template #default="{ invalid }">
          <Select
            v-model="baseAirportId"
            input-id="crew-base"
            :aria-label="t('crew.base')"
            :options="refData.airportOptions.value"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
      <FormField
        v-if="editing"
        :label="t('crew.statusLabel')"
        input-id="crew-status"
        :error="fieldErrors.status"
        :help="t('crew.deactivateNote')"
      >
        <template #default="{ invalid }">
          <Select
            v-model="status"
            input-id="crew-status"
            :aria-label="t('crew.statusLabel')"
            :options="statusOptions"
            option-label="label"
            option-value="value"
            :invalid="invalid"
          />
        </template>
      </FormField>
    </div>
  </FormDialog>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: var(--space-3);
}
</style>
