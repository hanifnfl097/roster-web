<script setup lang="ts">
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ErrorState from '@/shared/components/ErrorState.vue'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import StatusBadge from '@/shared/components/StatusBadge.vue'
import { useRouteFilters } from '@/shared/composables/useRouteFilters'
import CrewAbsencesTab from '../components/CrewAbsencesTab.vue'
import CrewCredentialsTab from '../components/CrewCredentialsTab.vue'
import CrewProfileTab from '../components/CrewProfileTab.vue'
import CrewQualificationsTab from '../components/CrewQualificationsTab.vue'
import CrewScheduleTab from '../components/CrewScheduleTab.vue'
import { CREW_TABS, type CrewTab } from '../model/crewRules'
import { useCrewMember } from '../queries/useCrew'

/** Detail kru (PRD frontend 13): kepala nama dan status, lima tab di ?tab=. */
const props = defineProps<{ crewId: string }>()
const { t } = useI18n()
const filters = useRouteFilters()
const tabParam = filters.param('tab', { fallback: 'profile', allowed: CREW_TABS })
const tab = computed<CrewTab>({
  get: () => tabParam.value as CrewTab,
  set: (value) => (tabParam.value = value),
})
const member = useCrewMember(() => props.crewId)

const TAB_LABEL_KEYS: Readonly<Record<CrewTab, string>> = {
  profile: 'crew.tabs.profile',
  qualifications: 'crew.tabs.qualifications',
  credentials: 'crew.tabs.credentials',
  absences: 'crew.tabs.absences',
  schedule: 'crew.tabs.schedule',
}
</script>

<template>
  <section class="list-page">
    <RouterLink class="back" :to="{ name: 'crew' }">{{ t('crew.backToList') }}</RouterLink>
    <LoadingSkeleton v-if="member.isPending.value" :rows="4" />
    <ErrorState
      v-else-if="member.error.value"
      :error="member.error.value"
      @retry="member.refetch()"
    />
    <template v-else-if="member.data.value">
      <header class="head">
        <h1 tabindex="-1" data-page-heading>{{ member.data.value.fullName }}</h1>
        <span class="employee-no">{{ member.data.value.employeeNo }}</span>
        <StatusBadge kind="crew" :value="member.data.value.status" />
      </header>
      <Tabs v-model:value="tab" lazy>
        <TabList :aria-label="t('crew.tabsLabel')">
          <Tab v-for="key in CREW_TABS" :key="key" :value="key">{{ t(TAB_LABEL_KEYS[key]) }}</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="profile">
            <CrewProfileTab :member="member.data.value" @reload="member.refetch()" />
          </TabPanel>
          <TabPanel value="qualifications"><CrewQualificationsTab :crew-id="crewId" /></TabPanel>
          <TabPanel value="credentials"><CrewCredentialsTab :crew-id="crewId" /></TabPanel>
          <TabPanel value="absences"><CrewAbsencesTab :crew-id="crewId" /></TabPanel>
          <TabPanel value="schedule"><CrewScheduleTab :crew-id="crewId" /></TabPanel>
        </TabPanels>
      </Tabs>
    </template>
  </section>
</template>

<style scoped>
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.head h1 {
  margin: 0;
}

.employee-no {
  color: var(--c-text-muted);
  font-variant-numeric: tabular-nums;
}

.back {
  justify-self: start;
  font-size: var(--text-sm);
}
</style>
