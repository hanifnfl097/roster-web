import type {
  AbsenceType,
  Position,
  ScheduleAbsence,
  ScheduleCrewmate,
  ScheduleLeg,
  ScheduleResponse,
} from '@/api/types'
import { dayOffsetWib, eachDayWib, toWibDate } from '@/shared/util/time'

export interface AgendaDuty {
  key: string
  /** Penugasan kru pada pairing ini (kontrak v1.1.0); kosong bila backend lama. */
  assignmentId: string | null
  periodId: string | null
  pairingId: string
  pairingCode: string
  position: Position | null
  dutyNo: number
  report: string
  release: string
  /** Hari kalender WIB antara lapor dan bebas tugas; 1 berarti bebas tugas esok hari. */
  releaseDayOffset: number
  fdpMinutes: number
  flightMinutes: number
  /** Rute berantai, misalnya CGK → SUB → CGK. */
  route: string
  legs: ScheduleLeg[]
  /** Rekan lain di pairing ini, urutan dari backend (kontrak v1.3.0); kosong bila backend lama. */
  crewmates: ScheduleCrewmate[]
}

export interface AgendaAbsence {
  key: string
  type: AbsenceType | null
  startDate: string
  endDate: string
}

export interface AgendaDay {
  date: string
  duties: AgendaDuty[]
  absences: AgendaAbsence[]
}

/** Bandara berantai dari leg berurutan; leg yang tidak bersambung tetap ditulis berurutan. */
export function chainRoute(legs: readonly ScheduleLeg[]): string {
  const stops: string[] = []
  for (const leg of legs) {
    const origin = leg.origin ?? '?'
    if (stops.at(-1) !== origin) stops.push(origin)
    stops.push(leg.destination ?? '?')
  }
  return stops.join(' → ')
}

function absenceOf(a: ScheduleAbsence, i: number): AgendaAbsence | null {
  if (!a.startDate || !a.endDate) return null
  return {
    key: `abs-${i}-${a.startDate}`,
    type: a.type ?? null,
    startDate: a.startDate,
    endDate: a.endDate,
  }
}

/**
 * Hari-hari agenda dalam WIB, urut tanggal (PRD frontend 14). Duty dikelompokkan menurut tanggal
 * lapor WIB; duty yang lewat tengah malam tetap di hari lapornya dengan releaseDayOffset 1.
 * Absensi muncul pada hari pertamanya yang ada di rentang jadwal. Hari tanpa kegiatan dilewati.
 */
export function buildAgenda(schedule: ScheduleResponse): AgendaDay[] {
  const days = new Map<string, AgendaDay>()
  const dayOf = (date: string): AgendaDay => {
    let day = days.get(date)
    if (!day) {
      day = { date, duties: [], absences: [] }
      days.set(date, day)
    }
    return day
  }
  for (const item of schedule.items ?? []) {
    for (const duty of item.duties ?? []) {
      if (!duty.report || !duty.release) continue
      const legs = [...(duty.legs ?? [])].sort((a, b) =>
        (a.departure ?? '').localeCompare(b.departure ?? ''),
      )
      dayOf(toWibDate(duty.report)).duties.push({
        key: `${item.pairingId ?? item.pairingCode}-${duty.dutyNo ?? 0}`,
        assignmentId: item.assignmentId ?? null,
        periodId: item.periodId ?? null,
        pairingId: item.pairingId ?? '',
        pairingCode: item.pairingCode ?? '',
        position: item.position ?? null,
        dutyNo: duty.dutyNo ?? 0,
        report: duty.report,
        release: duty.release,
        releaseDayOffset: dayOffsetWib(duty.report, duty.release),
        fdpMinutes: duty.fdpMinutes ?? 0,
        flightMinutes: duty.flightMinutes ?? 0,
        route: chainRoute(legs),
        legs,
        crewmates: item.crewmates ?? [],
      })
    }
  }
  const rangeStart = schedule.from ?? ''
  ;(schedule.absences ?? []).forEach((a, i) => {
    const absence = absenceOf(a, i)
    if (!absence) return
    const first = absence.startDate < rangeStart ? rangeStart : absence.startDate
    dayOf(first).absences.push(absence)
  })
  for (const day of days.values()) day.duties.sort((a, b) => a.report.localeCompare(b.report))
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date))
}

export interface CalendarCell {
  date: string
  inMonth: boolean
  duties: AgendaDuty[]
  absenceTypes: (AbsenceType | null)[]
}

/**
 * Kisi bulan Senin sampai Minggu dari data agenda yang sama (Agenda dan Kalender selalu
 * menampilkan data yang sama). Absensi menandai setiap harinya.
 */
export function buildCalendar(
  month: string,
  agenda: readonly AgendaDay[],
  weekdayOf: (date: string) => number,
  monthEnd: string,
): CalendarCell[][] {
  const first = `${month}-01`
  const leading = weekdayOf(first) - 1
  const trailing = 7 - weekdayOf(monthEnd)
  const duties = new Map(agenda.map((d) => [d.date, d.duties]))
  const absenceDays = new Map<string, (AbsenceType | null)[]>()
  for (const day of agenda) {
    for (const a of day.absences) {
      for (const date of eachDayWib(a.startDate, a.endDate)) {
        absenceDays.set(date, [...(absenceDays.get(date) ?? []), a.type])
      }
    }
  }
  const cells: (CalendarCell | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...eachDayWib(first, monthEnd).map((date) => ({
      date,
      inMonth: true,
      duties: duties.get(date) ?? [],
      absenceTypes: absenceDays.get(date) ?? [],
    })),
    ...Array.from({ length: trailing }, () => null),
  ]
  const weeks: CalendarCell[][] = []
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(
      cells
        .slice(i, i + 7)
        .map(
          (cell, j) =>
            cell ?? { date: `pad-${i + j}`, inMonth: false, duties: [], absenceTypes: [] },
        ),
    )
  }
  return weeks
}
