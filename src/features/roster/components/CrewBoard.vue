<script setup lang="ts">
import Checkbox from 'primevue/checkbox'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Position } from '@/api/types'
import {
  ABSENCE_LABEL_KEYS,
  ABSENCE_SHORT_KEYS,
  POSITION_LABEL_KEYS,
  POSITION_ORDER,
} from '@/shared/util/domainLabels'
import { dayHeaderWib, formatDate, isWeekendWib } from '@/shared/util/time'
import {
  filterBoard,
  type BoardCell,
  type BoardGroup,
  type BoardRow,
} from '../model/buildBoardMatrix'

const props = withDefaults(
  defineProps<{
    groups: readonly BoardGroup[]
    days: readonly string[]
    highlightedCrewId?: string | null
    absencesLoading?: boolean
  }>(),
  { highlightedCrewId: null, absencesLoading: false },
)
const emit = defineEmits<{ selectPairing: [pairingId: string]; selectCrew: [crewId: string] }>()
const { t } = useI18n()

const position = ref<Position | null>(null)
const violationsOnly = ref(false)
const search = ref('')
const positionOptions = computed(() =>
  POSITION_ORDER.map((p) => ({ value: p, label: t(POSITION_LABEL_KEYS[p]) })),
)
const visible = computed(() =>
  filterBoard(props.groups, {
    position: position.value,
    violationsOnly: violationsOnly.value,
    search: search.value,
  }),
)
const flatRows = computed<BoardRow[]>(() => visible.value.flatMap((g) => g.rows))
const headers = computed(() =>
  props.days.map((d) => ({ date: d, ...dayHeaderWib(d), weekend: isWeekendWib(d) })),
)

// Grid dengan satu titik fokus (roving tabindex) dan navigasi panah (PRD frontend 11).
const focus = ref({ row: 0, col: 0 })
const gridEl = ref<HTMLElement | null>(null)
function isFocused(row: number, col: number): boolean {
  return focus.value.row === row && focus.value.col === col
}
async function moveTo(row: number, col: number): Promise<void> {
  const maxRow = flatRows.value.length - 1
  const maxCol = props.days.length - 1
  focus.value = { row: Math.max(0, Math.min(maxRow, row)), col: Math.max(0, Math.min(maxCol, col)) }
  await nextTick()
  gridEl.value
    ?.querySelector<HTMLElement>(`[data-cell="${focus.value.row}-${focus.value.col}"]`)
    ?.focus()
}
function onKey(event: KeyboardEvent, row: number, col: number, cell: BoardCell): void {
  const moves: Record<string, [number, number]> = {
    ArrowUp: [row - 1, col],
    ArrowDown: [row + 1, col],
    ArrowLeft: [row, col - 1],
    ArrowRight: [row, col + 1],
    Home: [row, 0],
    End: [row, props.days.length - 1],
  }
  const target = moves[event.key]
  if (target) {
    event.preventDefault()
    void moveTo(target[0], target[1])
  } else if ((event.key === 'Enter' || event.key === ' ') && cell.kind === 'duty') {
    event.preventDefault()
    emit('selectPairing', cell.pairingId)
  }
}
function rowIndex(row: BoardRow): number {
  return flatRows.value.indexOf(row)
}

function cellText(cell: BoardCell): string {
  if (cell.kind === 'duty') return cell.label ?? ''
  if (cell.kind === 'absence') return t(ABSENCE_SHORT_KEYS[cell.absenceType])
  return ''
}
function cellLabel(row: BoardRow, cell: BoardCell): string {
  const base = { name: row.crew.fullName ?? '', date: formatDate(cell.date) }
  if (cell.kind === 'duty') {
    const sev =
      cell.severity === 'ERROR'
        ? t('rosterUi.board.cellError')
        : cell.severity === 'WARNING'
          ? t('rosterUi.board.cellWarning')
          : ''
    return `${t(cell.continued ? 'rosterUi.board.cellDutyContinued' : 'rosterUi.board.cellDuty', { ...base, code: cell.code })} ${sev}`.trim()
  }
  if (cell.kind === 'absence') {
    return t('rosterUi.board.cellAbsence', {
      ...base,
      type: t(ABSENCE_LABEL_KEYS[cell.absenceType]),
    })
  }
  return t('rosterUi.board.cellEmpty', base)
}
</script>

<template>
  <div class="board-wrap">
    <div class="filters" role="group" :aria-label="t('rosterUi.board.filters')">
      <Select
        v-model="position"
        :options="positionOptions"
        option-label="label"
        option-value="value"
        show-clear
        :placeholder="t('rosterUi.board.position')"
        :aria-label="t('rosterUi.board.position')"
      />
      <span class="check">
        <Checkbox v-model="violationsOnly" binary input-id="board-violations-only" />
        <label for="board-violations-only">{{ t('rosterUi.board.violationsOnly') }}</label>
      </span>
      <InputText
        v-model="search"
        :placeholder="t('rosterUi.board.search')"
        :aria-label="t('rosterUi.board.search')"
      />
      <span v-if="absencesLoading" class="muted">{{ t('rosterUi.board.absencesLoading') }}</span>
    </div>

    <p v-if="flatRows.length === 0" class="muted">{{ t('rosterUi.board.empty') }}</p>
    <div v-else ref="gridEl" class="scroller">
      <table class="board" role="grid" :aria-label="t('rosterUi.board.label')">
        <thead>
          <tr>
            <th scope="col" class="sticky-col">{{ t('rosterUi.board.crew') }}</th>
            <th
              v-for="h in headers"
              :key="h.date"
              scope="col"
              class="day"
              :class="{ weekend: h.weekend }"
            >
              <span class="d">{{ h.day }}</span><span class="w">{{ h.weekday }}</span>
            </th>
            <th scope="col" class="end">{{ t('rosterUi.board.other') }}</th>
          </tr>
        </thead>
        <tbody v-for="group in visible" :key="group.position">
          <tr class="group-row">
            <th :colspan="days.length + 2" scope="rowgroup" class="group-title">
              {{ t(POSITION_LABEL_KEYS[group.position]) }}
              <span class="muted">({{ group.rows.length }})</span>
            </th>
          </tr>
          <tr
            v-for="row in group.rows"
            :key="row.crew.id"
            :class="{ highlighted: row.crew.id === highlightedCrewId }"
          >
            <th scope="row" class="sticky-col crew">
              <button type="button" class="crew-button" @click="emit('selectCrew', row.crew.id)">
                {{ row.crew.fullName }}
                <span class="muted">{{ row.crew.employeeNo }}</span>
              </button>
            </th>
            <td
              v-for="(cell, col) in row.cells"
              :key="cell.date"
              role="gridcell"
              class="cell"
              :class="[
                `kind-${cell.kind}`,
                {
                  weekend: headers[col]?.weekend,
                  continued: cell.kind === 'duty' && cell.continued,
                  interactive: cell.kind === 'duty',
                },
              ]"
              :data-cell="`${rowIndex(row)}-${col}`"
              :data-testid="cell.kind === 'duty' ? `board-cell-${cell.pairingId}` : undefined"
              :tabindex="isFocused(rowIndex(row), col) ? 0 : -1"
              :aria-label="cellLabel(row, cell)"
              @click="cell.kind === 'duty' && emit('selectPairing', cell.pairingId)"
              @focus="focus = { row: rowIndex(row), col }"
              @keydown="onKey($event, rowIndex(row), col, cell)"
            >
              {{ cellText(cell) }}
              <span
                v-if="cell.kind === 'duty' && cell.severity"
                class="dot"
                :class="cell.severity === 'ERROR' ? 'dot-error' : 'dot-warning'"
                aria-hidden="true"
              />
            </td>
            <td class="end">
              <span
                v-if="row.offCell.errors + row.offCell.warnings > 0"
                class="off"
                :class="row.offCell.errors > 0 ? 'off-error' : 'off-warning'"
                :title="
                  t('violations.counts', {
                    errors: row.offCell.errors,
                    warnings: row.offCell.warnings,
                  })
                "
              >
                <i class="pi pi-exclamation-circle" aria-hidden="true" />
                {{ row.offCell.errors + row.offCell.warnings }}
                <span class="sr-only">{{
                  t('violations.counts', {
                    errors: row.offCell.errors,
                    warnings: row.offCell.warnings,
                  })
                }}</span>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ul class="legend" :aria-label="t('rosterUi.board.legend')">
      <li><span class="swatch kind-duty" />{{ t('rosterUi.board.legendDuty') }}</li>
      <li><span class="swatch kind-duty continued" />{{ t('rosterUi.board.legendContinued') }}</li>
      <li><span class="swatch kind-absence" />{{ t('rosterUi.board.legendAbsence') }}</li>
      <li><span class="dot dot-error static" />{{ t('rosterUi.board.legendError') }}</li>
      <li><span class="dot dot-warning static" />{{ t('rosterUi.board.legendWarning') }}</li>
    </ul>
  </div>
</template>

<style scoped>
.board-wrap {
  display: grid;
  gap: var(--space-3);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.check {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
}

.scroller {
  max-height: 70vh;
  overflow: auto;
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
  background: var(--c-surface);
}

.board {
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--text-xs);
}

thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--c-surface);
  border-bottom: 1px solid var(--c-border);
}

.sticky-col {
  position: sticky;
  left: 0;
  z-index: 1;
  min-width: 12rem;
  background: var(--c-surface);
  border-right: 1px solid var(--c-border);
  text-align: left;
}

thead .sticky-col {
  z-index: 3;
}

.day {
  min-width: 2.4rem;
  padding: var(--space-1) 0;
  text-align: center;
}

.day .d {
  display: block;
  font-weight: 600;
}

.day .w {
  display: block;
  color: var(--c-text-muted);
}

.weekend {
  background: var(--c-muted-bg);
}

.group-title {
  position: sticky;
  left: 0;
  padding: var(--space-2);
  background: var(--c-neutral-bg);
  text-align: left;
  font-size: var(--text-sm);
}

.crew-button {
  display: grid;
  width: 100%;
  padding: var(--space-1) var(--space-2);
  border: 0;
  background: none;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.cell {
  position: relative;
  height: 2rem;
  padding: 0 2px;
  border-bottom: 1px solid var(--c-border);
  border-right: 1px solid var(--c-neutral-bg);
  text-align: center;
  font-weight: 600;
}

.cell:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: -2px;
}

.kind-duty {
  background: var(--c-info-bg);
  color: var(--c-info-text);
}

.kind-duty.continued {
  background: repeating-linear-gradient(
    135deg,
    var(--c-info-bg),
    var(--c-info-bg) 4px,
    var(--c-surface) 4px,
    var(--c-surface) 6px
  );
}

.kind-absence {
  background: var(--c-neutral-bg);
  color: var(--c-neutral-text);
}

.interactive {
  cursor: pointer;
}

.highlighted .sticky-col,
.highlighted .cell {
  box-shadow:
    inset 0 2px 0 var(--c-primary),
    inset 0 -2px 0 var(--c-primary);
}

.dot {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.dot.static {
  position: static;
  display: inline-block;
  margin-right: var(--space-1);
}

.dot-error {
  background: var(--c-error);
}

.dot-warning {
  background: var(--c-warning);
}

.end {
  min-width: 3rem;
  padding: 0 var(--space-2);
  text-align: center;
}

.off-error {
  color: var(--c-error-text);
}

.off-warning {
  color: var(--c-warning-text);
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--text-sm);
  color: var(--c-text-muted);
}

.legend li {
  display: inline-flex;
  align-items: center;
}

.swatch {
  display: inline-block;
  width: 1rem;
  height: 1rem;
  margin-right: var(--space-1);
  border: 1px solid var(--c-border);
}

.muted {
  color: var(--c-text-muted);
  font-weight: 400;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
