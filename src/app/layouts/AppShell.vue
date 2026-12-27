<script setup lang="ts">
import { useOnline } from '@vueuse/core'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import { computed, nextTick, onErrorCaptured, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { NotificationBell } from '@/features/notifications'
import ErrorState from '@/shared/components/ErrorState.vue'
import PeriodPicker from '@/shared/components/PeriodPicker.vue'
import { useSession, useSessionStore } from '@/shared/session'
import { appEnv } from '@/shared/util/env'
import { ROLE_LABEL_KEYS } from '@/shared/util/permissions'
import { featureFlags as defaultFlags, type FeatureFlags } from '../featureFlags'
import { menuFor } from '../navigation'
import { useUiStore } from '../uiStore'

const props = withDefaults(defineProps<{ flags?: FeatureFlags }>(), { flags: () => defaultFlags })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useSessionStore()
const session = useSession()
const ui = useUiStore()
const online = useOnline()

const menu = computed(() => menuFor(store.role, props.flags))
const renderError = ref<unknown>(null)
const loggingOut = ref(false)
/** Laci menu di bawah 768 px (PRD frontend 9), menggantikan bilah samping. */
const menuOpen = ref(false)

onErrorCaptured((error) => {
  renderError.value = error
  return false
})

// Hanya jalur: perubahan query (panel, filter) tidak memindahkan fokus.
watch(
  () => route.path,
  async () => {
    renderError.value = null
    menuOpen.value = false
    await nextTick()
    document.querySelector<HTMLElement>('#main-content [data-page-heading]')?.focus()
  },
)

async function logout(): Promise<void> {
  loggingOut.value = true
  try {
    await session.logout()
    await router.replace({ name: 'login' })
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <div class="shell" :class="{ collapsed: ui.sidebarCollapsed }">
    <a class="skip-link" href="#main-content">{{ t('nav.skipToContent') }}</a>

    <aside class="sidebar">
      <div class="brand">
        <i class="pi pi-calendar-clock" aria-hidden="true" />
        <span v-if="!ui.sidebarCollapsed">{{ t('common.appName') }}</span>
      </div>
      <nav :aria-label="t('nav.main')">
        <ul>
          <li v-for="entry in menu" :key="entry.routeName">
            <RouterLink
              :to="{ name: entry.routeName }"
              class="nav-link"
              :title="ui.sidebarCollapsed ? t(entry.labelKey) : undefined"
              active-class="active"
            >
              <i :class="entry.icon" aria-hidden="true" />
              <span :class="{ 'sr-only': ui.sidebarCollapsed }">{{ t(entry.labelKey) }}</span>
            </RouterLink>
          </li>
        </ul>
      </nav>
      <Button
        class="collapse"
        text
        severity="secondary"
        :icon="ui.sidebarCollapsed ? 'pi pi-angle-double-right' : 'pi pi-angle-double-left'"
        :aria-label="ui.sidebarCollapsed ? t('nav.expand') : t('nav.collapse')"
        :aria-expanded="!ui.sidebarCollapsed"
        @click="ui.toggleSidebar()"
      />
    </aside>

    <header class="topbar">
      <div class="topbar-start">
        <Button
          class="menu-button"
          icon="pi pi-bars"
          text
          severity="secondary"
          :aria-label="t('nav.openMenu')"
          :aria-expanded="menuOpen"
          aria-controls="mobile-menu"
          @click="menuOpen = true"
        />
        <PeriodPicker v-if="typeof route.params.periodId === 'string'" />
      </div>
      <div class="topbar-end">
        <NotificationBell v-if="props.flags.notifications && store.user" />
        <span v-if="store.user" class="user" data-testid="current-user">
          <i class="pi pi-user" aria-hidden="true" />
          <span class="username">{{ store.user.username }}</span>
          <span v-if="store.role" class="role">{{ t(ROLE_LABEL_KEYS[store.role]) }}</span>
        </span>
        <Button
          :label="t('auth.logout')"
          :aria-label="t('auth.logout')"
          class="logout"
          icon="pi pi-sign-out"
          severity="secondary"
          outlined
          size="small"
          :loading="loggingOut"
          @click="logout"
        />
      </div>
    </header>

    <Drawer
      v-model:visible="menuOpen"
      position="left"
      :header="t('common.appName')"
      :aria-label="t('nav.main')"
      class="mobile-menu"
    >
      <nav id="mobile-menu" :aria-label="t('nav.main')">
        <ul>
          <li v-for="entry in menu" :key="entry.routeName">
            <RouterLink :to="{ name: entry.routeName }" class="nav-link" active-class="active">
              <i :class="entry.icon" aria-hidden="true" />
              <span>{{ t(entry.labelKey) }}</span>
            </RouterLink>
          </li>
        </ul>
      </nav>
    </Drawer>

    <div class="banners">
      <div v-if="!online" class="offline" role="status">{{ t('nav.offline') }}</div>
      <!-- PRD frontend, tata letak 768 sampai 1279 px; tampil lewat CSS saja (ADR 0002 butir 66). -->
      <p v-if="store.role === 'SCHEDULER' || store.role === 'ADMIN'" class="wide-hint" role="note">
        {{ t('nav.wideHint') }}
      </p>
    </div>

    <main id="main-content" class="content" tabindex="-1">
      <ErrorState v-if="renderError" :error="renderError" @retry="renderError = null" />
      <RouterView v-else />
    </main>

    <footer class="footer">{{ t('common.version', { version: appEnv.version }) }}</footer>
  </div>
</template>

<style scoped>
.shell {
  display: grid;
  /* minmax(0, 1fr): kolom konten tidak boleh melebar mengikuti tabel atau papan yang lebar; isi
     selebar itu menggulir di wadahnya sendiri (v1.4.1). */
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  grid-template-rows: var(--topbar-height) auto 1fr auto;
  grid-template-areas:
    'sidebar topbar'
    'sidebar banner'
    'sidebar content'
    'sidebar footer';
  min-height: 100vh;
}

.shell.collapsed {
  grid-template-columns: var(--sidebar-width-collapsed) minmax(0, 1fr);
}

.skip-link {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  z-index: 10;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius);
  background: var(--c-primary);
  color: var(--c-primary-contrast);
  transform: translateY(-200%);
}

.skip-link:focus {
  transform: none;
}

.sidebar {
  grid-area: sidebar;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-3);
  border-right: 1px solid var(--c-border);
  background: var(--c-surface);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--topbar-height);
  margin: calc(var(--space-3) * -1) 0 0;
  font-weight: 700;
}

nav ul {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2.5rem;
  padding: 0 var(--space-3);
  border-radius: var(--radius);
  color: var(--c-text);
  text-decoration: none;
  transition: background var(--transition);
}

.nav-link:hover {
  background: var(--c-neutral-bg);
}

.nav-link.active {
  background: var(--c-info-bg);
  color: var(--c-info-text);
  font-weight: 600;
}

.collapse {
  margin-top: auto;
  align-self: flex-start;
}

.topbar {
  grid-area: topbar;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: 0 var(--space-6);
  border-bottom: 1px solid var(--c-border);
  background: var(--c-surface);
}

.topbar-start,
.topbar-end {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
}

.menu-button {
  display: none;
}

.user {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.role {
  padding: 0 var(--space-2);
  border-radius: var(--radius);
  background: var(--c-neutral-bg);
  color: var(--c-neutral-text);
  font-size: var(--text-xs);
  font-weight: 600;
}

.banners {
  grid-area: banner;
}

.offline {
  padding: var(--space-2) var(--space-6);
  background: var(--c-warning-bg);
  color: var(--c-warning-text);
}

.wide-hint {
  display: none;
  margin: 0;
  padding: var(--space-2) var(--space-6);
  background: var(--c-info-bg);
  color: var(--c-info-text);
}

@media (768px <= width < 1280px) {
  .wide-hint {
    display: block;
  }
}

.content {
  grid-area: content;
  min-width: 0;
  padding: var(--space-6);
  outline: none;
}

.footer {
  grid-area: footer;
  padding: var(--space-2) var(--space-6);
  color: var(--c-text-muted);
  font-size: var(--text-xs);
}

@media (max-width: 767px) {
  .shell,
  .shell.collapsed {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'topbar' 'banner' 'content' 'footer';
  }

  .sidebar {
    display: none;
  }

  .topbar,
  .content {
    padding-inline: var(--space-4);
  }

  .topbar {
    gap: var(--space-2);
  }

  .topbar-end {
    gap: var(--space-2);
  }

  .menu-button {
    display: inline-flex;
  }

  /* Nama pengguna tetap terbaca oleh pembaca layar; lencana peran tetap tampil. */
  .username {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .logout :deep(.p-button-label) {
    display: none;
  }
}
</style>
