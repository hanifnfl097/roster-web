<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { useForm } from 'vee-validate'
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { z } from 'zod'
import { ApiError } from '@/api/errors'
import FormField from '@/shared/components/FormField.vue'
import { useSession } from '@/shared/session'
import { describeError } from '@/shared/util/describeError'
import { appEnv } from '@/shared/util/env'
import { afterLoginTarget } from '@/shared/util/homeRoute'

const props = withDefaults(defineProps<{ demoHints?: boolean }>(), { demoHints: appEnv.demoHints })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const session = useSession()

const schema = toTypedSchema(
  z.object({
    username: z.string().trim().min(1, t('auth.login.usernameRequired')),
    password: z.string().min(1, t('auth.login.passwordRequired')),
  }),
)
const {
  defineField,
  errors: fieldErrors,
  handleSubmit,
  setFieldError,
  setFieldValue,
} = useForm({
  validationSchema: schema,
  initialValues: { username: '', password: '' },
})
const [username, usernameAttrs] = defineField('username')
const [password, passwordAttrs] = defineField('password')

const submitting = ref(false)
const showPassword = ref(false)
const formError = ref<string | null>(null)
const requestId = ref<string | null>(null)
const canRetry = ref(false)
const waitSeconds = ref(0)
let waitTimer: ReturnType<typeof setInterval> | null = null

const usernameInput = useTemplateRef<{ $el: HTMLElement }>('usernameInput')

onMounted(() => {
  usernameInput.value?.$el.focus()
})

onBeforeUnmount(() => stopWait())

function stopWait(): void {
  if (waitTimer) clearInterval(waitTimer)
  waitTimer = null
}

function startWait(seconds: number): void {
  stopWait()
  waitSeconds.value = seconds
  waitTimer = setInterval(() => {
    waitSeconds.value = Math.max(0, waitSeconds.value - 1)
    if (waitSeconds.value === 0) {
      stopWait()
      formError.value = null
    } else {
      formError.value = t('auth.login.rateLimited', { seconds: waitSeconds.value })
    }
  }, 1000)
}

function showFailure(error: unknown): void {
  if (!(error instanceof ApiError)) {
    formError.value = t('errors.unexpected')
    return
  }
  const presentation = describeError(error)
  requestId.value = null
  switch (presentation.kind) {
    case 'inline':
      formError.value = presentation.message || t('errors.generic')
      return
    case 'fields': {
      let mapped = false
      for (const [field, issue] of Object.entries(presentation.fields)) {
        if (field === 'username' || field === 'password') {
          setFieldError(field, issue)
          mapped = true
        }
      }
      formError.value = mapped ? null : (presentation.summary ?? t('errors.generic'))
      return
    }
    case 'rate-limited': {
      const seconds = presentation.retryAfterSeconds
      if (seconds && seconds > 0) {
        formError.value = t('auth.login.rateLimited', { seconds })
        startWait(seconds)
      } else {
        formError.value = t('auth.login.rateLimitedNoWait')
      }
      return
    }
    case 'unavailable':
      formError.value = presentation.network ? t('auth.login.network') : t(presentation.messageKey)
      requestId.value = presentation.requestId
      canRetry.value = true
      return
    case 'toast':
      formError.value = presentation.message ?? t(presentation.messageKey ?? 'errors.generic')
      requestId.value = presentation.requestId
      return
    default:
      formError.value = error.message || t('errors.generic')
  }
}

const submit = handleSubmit(async (values) => {
  if (submitting.value || waitSeconds.value > 0) return
  submitting.value = true
  formError.value = null
  canRetry.value = false
  try {
    const user = await session.login(values.username, values.password)
    await router.replace(afterLoginTarget(route.query.redirect, user.role ?? null))
  } catch (error) {
    showFailure(error)
  } finally {
    submitting.value = false
  }
})

function fillUsername(value: string): void {
  setFieldValue('username', value)
}
</script>

<template>
  <main class="login-page">
    <div class="card">
      <p class="demo-banner">
        <i class="pi pi-info-circle" aria-hidden="true" /> {{ t('common.demoBanner') }}
      </p>
      <h1 tabindex="-1" data-page-heading>{{ t('auth.login.title') }}</h1>
      <p class="subtitle">{{ t('auth.login.subtitle') }}</p>

      <div aria-live="polite" class="live">
        <Message v-if="formError" severity="error" :closable="false" data-testid="login-error">
          <span>{{ formError }}</span>
          <span v-if="requestId" class="request-id">{{
            t('common.requestId', { id: requestId })
          }}</span>
        </Message>
      </div>

      <form novalidate class="form" @submit.prevent="submit">
        <FormField
          v-slot="{ attrs, invalid }"
          :label="t('auth.login.username')"
          input-id="login-username"
          :error="fieldErrors.username"
          required
        >
          <InputText
            ref="usernameInput"
            v-model="username"
            v-bind="{ ...usernameAttrs, ...attrs }"
            name="username"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            :invalid="invalid"
            fluid
          />
        </FormField>

        <FormField
          v-slot="{ attrs, invalid }"
          :label="t('auth.login.password')"
          input-id="login-password"
          :error="fieldErrors.password"
          required
        >
          <div class="password">
            <InputText
              v-model="password"
              v-bind="{ ...passwordAttrs, ...attrs }"
              name="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              :invalid="invalid"
              fluid
            />
            <Button
              type="button"
              text
              severity="secondary"
              :icon="showPassword ? 'pi pi-eye-slash' : 'pi pi-eye'"
              :aria-label="
                showPassword ? t('auth.login.hidePassword') : t('auth.login.showPassword')
              "
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            />
          </div>
        </FormField>

        <Button
          type="submit"
          :label="submitting ? t('auth.login.submitting') : t('auth.login.submit')"
          :loading="submitting"
          :disabled="submitting || waitSeconds > 0"
          fluid
        />
        <Button
          v-if="canRetry && !submitting"
          type="button"
          :label="t('common.retry')"
          severity="secondary"
          outlined
          fluid
          @click="submit"
        />
      </form>

      <section
        v-if="props.demoHints"
        class="demo-hints"
        :aria-label="t('auth.login.demoHintsTitle')"
      >
        <h2>{{ t('auth.login.demoHintsTitle') }}</h2>
        <div class="hint-buttons">
          <Button
            type="button"
            size="small"
            outlined
            :label="t('auth.login.fillAdmin')"
            @click="fillUsername('admin')"
          />
          <Button
            type="button"
            size="small"
            outlined
            :label="t('auth.login.fillScheduler')"
            @click="fillUsername('scheduler1')"
          />
          <Button
            type="button"
            size="small"
            outlined
            :label="t('auth.login.fillCrew')"
            @click="fillUsername('ad-1001')"
          />
        </div>
        <p class="note">{{ t('auth.login.demoHintsNote') }}</p>
      </section>
    </div>
  </main>
</template>

<style scoped>
.login-page {
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: var(--space-4);
}

.card {
  display: grid;
  gap: var(--space-4);
  width: min(100%, 24rem);
  padding: var(--space-6);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.demo-banner {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius);
  background: var(--c-info-bg);
  color: var(--c-info-text);
  font-size: var(--text-xs);
}

.subtitle {
  margin: calc(var(--space-3) * -1) 0 0;
  color: var(--c-text-muted);
}

.live:empty {
  display: none;
}

.request-id {
  display: block;
  font-size: var(--text-xs);
}

.form {
  display: grid;
  gap: var(--space-4);
}

.password {
  display: flex;
  gap: var(--space-1);
}

.demo-hints {
  display: grid;
  gap: var(--space-2);
  padding-top: var(--space-4);
  border-top: 1px solid var(--c-border);
}

.demo-hints h2 {
  font-size: var(--text-sm);
}

.hint-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.note {
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-xs);
}
</style>
