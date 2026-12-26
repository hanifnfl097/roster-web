<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import Select from 'primevue/select'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { UserQuery, UserResponse } from '@/api/types'
import EmptyState from '@/shared/components/EmptyState.vue'
import PagedTable from '@/shared/components/PagedTable.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import { useCrewDirectory } from '@/shared/composables/useCrewDirectory'
import { useRouteFilters } from '@/shared/composables/useRouteFilters'
import { ROLES, ROLE_LABEL_KEYS } from '@/shared/util/permissions'
import UserFormDialog from '../components/UserFormDialog.vue'
import { userState } from '../model/userRules'
import { useUserList } from '../queries/useUsers'

/** Pengguna (PRD frontend 13, khusus ADMIN): filter peran dan status aktif di URL. */
const PAGE_SIZE = 20
const ALL = 'ALL'
const ENABLED = ['true', 'false'] as const
const { t } = useI18n()
const directory = useCrewDirectory()
const filters = useRouteFilters()
const role = filters.param('role', { fallback: ALL, allowed: [ALL, ...ROLES] })
const enabled = filters.param('enabled', { fallback: ALL, allowed: [ALL, ...ENABLED] })

const query = computed<UserQuery>(() => ({
  role: role.value === ALL ? undefined : (role.value as UserQuery['role']),
  enabled: enabled.value === ALL ? undefined : enabled.value === 'true',
  page: filters.page.value,
  size: PAGE_SIZE,
  sort: 'username,asc',
}))
const list = useUserList(query)

const roleOptions = computed(() => [
  { value: ALL, label: t('users.allRoles') },
  ...ROLES.map((value) => ({ value, label: t(ROLE_LABEL_KEYS[value]) })),
])
const enabledOptions = computed(() => [
  { value: ALL, label: t('users.allStates') },
  { value: 'true', label: t('status.user.ENABLED') },
  { value: 'false', label: t('status.user.DISABLED') },
])

const formOpen = ref(false)
const editing = ref<UserResponse | null>(null)
function openForm(row: UserResponse | null): void {
  editing.value = row
  formOpen.value = true
}
function roleLabel(value: UserResponse['role']): string {
  return value ? t(ROLE_LABEL_KEYS[value]) : ''
}
</script>

<template>
  <section class="list-page">
    <header class="list-page-head">
      <h1 tabindex="-1" data-page-heading>{{ t('pages.users') }}</h1>
      <Button :label="t('users.add')" icon="pi pi-plus" @click="openForm(null)" />
    </header>
    <div class="list-filters">
      <span class="filter-field">
        <label id="users-role-label" for="users-role">{{ t('users.roleFilter') }}</label>
        <Select
          v-model="role"
          input-id="users-role"
          aria-labelledby="users-role-label"
          :options="roleOptions"
          option-label="label"
          option-value="value"
        />
      </span>
      <span class="filter-field">
        <label id="users-enabled-label" for="users-enabled">{{ t('users.stateFilter') }}</label>
        <Select
          v-model="enabled"
          input-id="users-enabled"
          aria-labelledby="users-enabled-label"
          :options="enabledOptions"
          option-label="label"
          option-value="value"
        />
      </span>
    </div>
    <PagedTable
      :value="list.data.value?.content ?? []"
      :label="t('users.tableLabel')"
      :loading="list.isFetching.value"
      :error="list.error.value"
      lazy
      :rows="PAGE_SIZE"
      :first="filters.page.value * PAGE_SIZE"
      :total-records="list.data.value?.page?.totalElements ?? 0"
      @page="filters.setPage($event.page)"
      @retry="list.refetch()"
    >
      <Column field="username" :header="t('users.username')" />
      <Column :header="t('users.role')">
        <template #body="{ data }">{{ roleLabel(data.role) }}</template>
      </Column>
      <Column :header="t('users.crewMember')">
        <template #body="{ data }">{{
          data.crewMemberId ? (directory.label(data.crewMemberId) ?? '') : '–'
        }}</template>
      </Column>
      <Column :header="t('users.state')">
        <template #body="{ data }"><StatusBadge kind="user" :value="userState(data)" /></template>
      </Column>
      <Column :header="t('users.actions')">
        <template #body="{ data }">
          <Button
            :label="t('users.edit')"
            :aria-label="t('users.editFor', { username: data.username })"
            text
            size="small"
            @click="openForm(data)"
          />
        </template>
      </Column>
      <template #empty><EmptyState :title="t('users.empty')" /></template>
    </PagedTable>
    <UserFormDialog v-model:visible="formOpen" :user="editing" @reload="list.refetch()" />
  </section>
</template>
