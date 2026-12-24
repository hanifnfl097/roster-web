<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import Checkbox from 'primevue/checkbox'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { useForm } from 'vee-validate'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import type { Role, UserResponse } from '@/api/types'
import FormDialog from '@/shared/components/FormDialog.vue'
import FormField from '@/shared/components/FormField.vue'
import { useCrewDirectory } from '@/shared/composables/useCrewDirectory'
import { useNotify } from '@/shared/composables/useNotify'
import { mapFormError } from '@/shared/util/formErrors'
import { ROLES, ROLE_LABEL_KEYS } from '@/shared/util/permissions'
import { PASSWORD_MAX, PASSWORD_MIN, USERNAME_PATTERN, needsCrewMember } from '../model/userRules'
import { useUserMutations } from '../queries/useUsers'

/**
 * Tambah atau ubah pengguna (PRD frontend 13, khusus ADMIN). Kata sandi bertipe password dengan
 * autocomplete new-password, tidak pernah ditampilkan atau disimpan di klien. Saat mengubah,
 * kata sandi kosong berarti tidak diganti.
 */
const props = defineProps<{ user?: UserResponse | null }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ reload: [] }>()
const { t } = useI18n()
const notify = useNotify()
const { create, update } = useUserMutations()
const directory = useCrewDirectory()
const editing = computed(() => Boolean(props.user?.id))

const schema = computed(() =>
  toTypedSchema(
    z
      .object({
        username: z.string().trim().regex(USERNAME_PATTERN, t('users.usernamePattern')),
        password: editing.value
          ? z
              .string()
              .refine(
                (v) => v === '' || v.length >= PASSWORD_MIN,
                t('users.passwordTooShort', { min: PASSWORD_MIN }),
              )
              .refine((v) => v.length <= PASSWORD_MAX, t('forms.tooLong', { max: PASSWORD_MAX }))
          : z
              .string()
              .min(PASSWORD_MIN, t('users.passwordTooShort', { min: PASSWORD_MIN }))
              .max(PASSWORD_MAX, t('forms.tooLong', { max: PASSWORD_MAX })),
        role: z.enum(['ADMIN', 'SCHEDULER', 'CREW'], { message: t('forms.required') }),
        crewMemberId: z.string(),
        enabled: z.boolean(),
      })
      .refine((v) => !needsCrewMember(v.role) || v.crewMemberId !== '', {
        message: t('users.crewRequired'),
        path: ['crewMemberId'],
      }),
  ),
)
const FIELDS = ['username', 'password', 'role', 'crewMemberId', 'enabled'] as const
const {
  defineField,
  errors: fieldErrors,
  handleSubmit,
  resetForm,
  setFieldError,
  setFieldValue,
  meta,
} = useForm({
  validationSchema: schema,
})
const [username, usernameAttrs] = defineField('username')
const [password, passwordAttrs] = defineField('password')
const [role] = defineField('role')
const [crewMemberId] = defineField('crewMemberId')
const [enabled] = defineField('enabled')
const formError = ref<string | null>(null)
const conflict = ref(false)

watch(
  visible,
  (open) => {
    if (!open) return
    formError.value = null
    const u = props.user
    resetForm({
      values: {
        username: u?.username ?? '',
        password: '',
        role: u?.role,
        crewMemberId: u?.crewMemberId ?? '',
        enabled: u?.enabled ?? true,
      },
    })
  },
  { immediate: true },
)

watch(role, (next) => {
  if (!needsCrewMember(next as Role | undefined)) setFieldValue('crewMemberId', '')
})

const roleOptions = computed(() =>
  ROLES.map((value) => ({ value, label: t(ROLE_LABEL_KEYS[value]) })),
)
const crewOptions = computed(() =>
  (directory.query.data.value ?? []).map((c) => ({
    value: c.id ?? '',
    label: `${c.employeeNo ?? ''} ${c.fullName ?? ''}`.trim(),
  })),
)
const saving = computed(() => create.isPending.value || update.isPending.value)

const submit = handleSubmit(async (values) => {
  formError.value = null
  const crew = needsCrewMember(values.role) ? values.crewMemberId : null
  try {
    if (editing.value && props.user?.id) {
      await update.mutateAsync({
        id: props.user.id,
        version: props.user.version ?? 0,
        patch: {
          role: values.role,
          enabled: values.enabled,
          crewMemberId: crew,
          password: values.password || null,
        },
      })
    } else {
      await create.mutateAsync({
        username: values.username,
        password: values.password,
        role: values.role,
        crewMemberId: crew,
      })
    }
    notify.success(editing.value ? t('users.updated') : t('users.created'))
    visible.value = false
  } catch (error) {
    const outcome = mapFormError(error, FIELDS, setFieldError, t('errors.generic'))
    if (outcome.kind === 'summary') formError.value = outcome.message
    else if (outcome.kind === 'conflict') conflict.value = true
    else if (outcome.kind !== 'fields') notify.error(error)
  } finally {
    setFieldValue('password', '')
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
    :header="
      editing ? t('users.editTitle', { username: user?.username ?? '' }) : t('users.createTitle')
    "
    :submit-label="editing ? t('forms.save') : t('forms.add')"
    :dirty="meta.dirty"
    :saving="saving"
    :error="formError"
    @submit="submit"
    @reload="reload"
  >
    <FormField
      v-if="!editing"
      :label="t('users.username')"
      input-id="user-username"
      :error="fieldErrors.username"
      :help="t('users.usernameHelp')"
      required
    >
      <template #default="{ attrs, invalid }">
        <InputText
          v-bind="{ ...attrs, ...usernameAttrs }"
          v-model="username"
          :invalid="invalid"
          autocomplete="off"
          maxlength="60"
        />
      </template>
    </FormField>
    <FormField
      :label="editing ? t('users.newPassword') : t('users.password')"
      input-id="user-password"
      :error="fieldErrors.password"
      :help="
        editing
          ? t('users.newPasswordHelp', { min: PASSWORD_MIN })
          : t('users.passwordHelp', { min: PASSWORD_MIN })
      "
      :required="!editing"
    >
      <template #default="{ attrs, invalid }">
        <InputText
          v-bind="{ ...attrs, ...passwordAttrs }"
          v-model="password"
          type="password"
          autocomplete="new-password"
          :invalid="invalid"
          :maxlength="PASSWORD_MAX"
        />
      </template>
    </FormField>
    <FormField :label="t('users.role')" input-id="user-role" :error="fieldErrors.role" required>
      <template #default="{ invalid }">
        <Select
          v-model="role"
          input-id="user-role"
          :aria-label="t('users.role')"
          :options="roleOptions"
          option-label="label"
          option-value="value"
          :invalid="invalid"
        />
      </template>
    </FormField>
    <FormField
      v-if="needsCrewMember(role as Role | undefined)"
      :label="t('users.crewMember')"
      input-id="user-crew"
      :error="fieldErrors.crewMemberId"
      required
    >
      <template #default="{ invalid }">
        <Select
          v-model="crewMemberId"
          input-id="user-crew"
          :aria-label="t('users.crewMember')"
          :options="crewOptions"
          option-label="label"
          option-value="value"
          :loading="directory.query.isPending.value"
          :invalid="invalid"
          filter
          :pt="{ pcFilter: { root: { 'aria-label': t('users.crewSearch') } } }"
        />
      </template>
    </FormField>
    <div v-if="editing" class="check">
      <Checkbox v-model="enabled" input-id="user-enabled" binary />
      <label for="user-enabled">{{ t('users.enabled') }}</label>
    </div>
  </FormDialog>
</template>

<style scoped>
.check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
</style>
