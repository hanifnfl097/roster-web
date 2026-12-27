<script setup lang="ts">
import Chart from 'primevue/chart'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { CrewWorkload } from '@/api/types'
import { workloadBars } from '../model/workload'

/**
 * Satu grafik batang horizontal jam terbang per kru (PRD frontend 16). Satu seri, jadi satu warna
 * tanpa legenda (slot 1 palet tervalidasi, kontras 3:1 terhadap permukaan putih). Kanvas diberi
 * role img dan ringkasan; tabel di bawahnya adalah pengganti teks untuk pembaca layar.
 * PrimeVue Chart memuat chart.js secara dinamis, jadi pustaka itu hanya diunduh di halaman ini.
 */
const BAR = '#257de0'
const TEXT = '#545d69'
const GRID = '#e6e9ee'
const ROW_PX = 22

const props = defineProps<{ rows: readonly CrewWorkload[] }>()
const { t } = useI18n()
const bars = computed(() => workloadBars(props.rows))
const height = computed(() => `${Math.max(160, bars.value.labels.length * ROW_PX + 64)}px`)

const data = computed(() => ({
  labels: bars.value.labels,
  datasets: [
    {
      label: t('reports.flightHours'),
      data: bars.value.hours,
      backgroundColor: BAR,
      hoverBackgroundColor: '#1b64be',
      borderRadius: 4,
      borderSkipped: 'start',
      barPercentage: 0.8,
      categoryPercentage: 0.9,
    },
  ],
}))

const options = computed(() => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (item: { parsed: { x: number } }) =>
          t('reports.hoursValue', { hours: item.parsed.x.toLocaleString('id-ID') }),
      },
    },
  },
  scales: {
    x: {
      beginAtZero: true,
      title: { display: true, text: t('reports.axisHours'), color: TEXT },
      ticks: { color: TEXT },
      grid: { color: GRID },
      border: { display: false },
    },
    y: {
      ticks: { color: TEXT, autoSkip: false, font: { size: 11 } },
      grid: { display: false },
    },
  },
}))

const summary = computed(() => {
  const { labels, hours } = bars.value
  if (labels.length === 0) return t('reports.chartEmpty')
  return t('reports.chartSummary', {
    n: labels.length,
    top: labels[0] ?? '',
    topHours: (hours[0] ?? 0).toLocaleString('id-ID'),
    low: labels.at(-1) ?? '',
    lowHours: (hours.at(-1) ?? 0).toLocaleString('id-ID'),
  })
})
</script>

<template>
  <figure class="chart" data-testid="workload-chart">
    <figcaption class="caption">{{ t('reports.chartTitle') }}</figcaption>
    <div role="img" :aria-label="summary" class="canvas" :style="{ height }">
      <Chart type="bar" :data="data" :options="options" class="fill" />
    </div>
    <p class="hint">{{ t('reports.chartHint') }}</p>
  </figure>
</template>

<style scoped>
.chart {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-3);
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: #fff;
}

.caption {
  font-weight: 600;
}

.canvas {
  position: relative;
  width: 100%;
  overflow: hidden;
}

.fill {
  height: 100%;
}

/*
 * Lebar dikunci bersama tinggi (v1.4.2). Sebelum chart.js tiba, kanvas masih 300 x 150; bila hanya
 * tingginya yang ditarik setinggi wadah, lebarnya ikut membesar 2:1 dan sesaat melebarkan halaman.
 */
.fill :deep(canvas) {
  width: 100% !important;
  max-width: 100%;
  height: 100% !important;
}

.hint {
  margin: 0;
  color: var(--c-text-muted);
  font-size: var(--text-sm);
}
</style>
