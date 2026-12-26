/**
 * Satu-satunya modul yang boleh memakai date-fns, @date-fns/tz, dan Date mentah (PRD 18).
 * API mengirim instan UTC (ISO 8601 berakhiran Z) dan tanggal murni YYYY-MM-DD.
 * Semua tampilan memakai zona Asia/Jakarta (WIB), apa pun zona peramban.
 */
import { TZDate, tz } from '@date-fns/tz'
import {
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  isWeekend,
  startOfMonth,
  subMilliseconds,
} from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { now } from './clock'

export const DISPLAY_ZONE = 'Asia/Jakarta'

const inWib = tz(DISPLAY_ZONE)
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_ONLY = /^(\d{2}):(\d{2})$/
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

/** Instan ISO atau tanggal murni (dibaca sebagai awal hari WIB). */
export type DateInput = string

function parseDateOnly(value: string): TZDate | null {
  const match = DATE_ONLY.exec(value)
  if (!match) return null
  const [, y, m, d] = match
  return new TZDate(Number(y), Number(m) - 1, Number(d), DISPLAY_ZONE)
}

function toDate(value: DateInput): Date {
  const dateOnly = parseDateOnly(value)
  if (dateOnly) return dateOnly
  if (!INSTANT.test(value)) throw new RangeError(`Bukan instan ISO: ${value}`)
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) throw new RangeError(`Bukan instan ISO: ${value}`)
  return parsed
}

function fmt(value: DateInput, pattern: string): string {
  return format(toDate(value), pattern, { locale: localeId, in: inWib })
}

/** 1 Feb 2027 */
export function formatDate(value: DateInput): string {
  return fmt(value, 'd MMM yyyy')
}

/** 05:30 (24 jam, WIB) */
export function formatTime(value: DateInput): string {
  return fmt(value, 'HH:mm')
}

/** 1 Feb 2027 05:30 */
export function formatDateTime(value: DateInput): string {
  return fmt(value, 'd MMM yyyy HH:mm')
}

/** Sen, 1 Feb */
export function formatDay(value: DateInput): string {
  return fmt(value, 'EEE, d MMM')
}

/** Februari 2027 */
export function formatMonth(value: DateInput): string {
  return fmt(value, 'MMMM yyyy')
}

/** Tanggal kalender WIB (YYYY-MM-DD) dari sebuah instan atau tanggal. */
export function toWibDate(value: DateInput): string {
  return fmt(value, 'yyyy-MM-dd')
}

/** Tanggal pertama bulan WIB yang memuat nilai ini (YYYY-MM-DD), untuk parameter from. */
export function startOfMonthWib(value: DateInput): string {
  return format(startOfMonth(toDate(value), { in: inWib }), 'yyyy-MM-dd', { in: inWib })
}

/** Tanggal terakhir bulan WIB yang memuat nilai ini (YYYY-MM-DD), untuk parameter to. */
export function endOfMonthWib(value: DateInput): string {
  return format(endOfMonth(toDate(value), { in: inWib }), 'yyyy-MM-dd', { in: inWib })
}

/** Tanggal dan jam yang diisi di formulir (WIB) menjadi instan UTC berakhiran Z. */
export function wibToUtcIso(date: string, time: string): string {
  const day = DATE_ONLY.exec(date)
  const clock = TIME_ONLY.exec(time)
  if (!day || !clock) throw new RangeError(`Tanggal atau jam tidak valid: ${date} ${time}`)
  const [, y, m, d] = day
  const [, hh, mm] = clock
  const local = new TZDate(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(hh),
    Number(mm),
    DISPLAY_ZONE,
  )
  return new Date(local.getTime()).toISOString().replace('.000Z', 'Z')
}

/** Detik terakhir satu tanggal WIB (23:59:59) sebagai instan UTC, untuk batas atas filter rentang. */
export function endOfDayWibIso(date: string): string {
  const start = Date.parse(wibToUtcIso(date, '00:00'))
  return new Date(start + 86_400_000 - 1000).toISOString().replace('.000Z', 'Z')
}

/** Instan UTC menjadi bagian tanggal dan jam WIB untuk mengisi formulir. */
export function utcIsoToWibParts(value: DateInput): { date: string; time: string } {
  return { date: fmt(value, 'yyyy-MM-dd'), time: fmt(value, 'HH:mm') }
}

/** Semua tanggal WIB dari from sampai to, inklusif. */
export function eachDayWib(from: DateInput, to: DateInput): string[] {
  return eachDayOfInterval({ start: toDate(from), end: toDate(to) }, { in: inWib }).map((day) =>
    format(day, 'yyyy-MM-dd', { in: inWib }),
  )
}

/**
 * Tanggal WIB terakhir yang disentuh rentang [start, end). Akhir tepat tengah malam WIB tidak
 * menyentuh hari berikutnya.
 */
export function lastDayTouchedWib(end: DateInput): string {
  return format(subMilliseconds(toDate(end), 1), 'yyyy-MM-dd', { in: inWib })
}

/** Sabtu atau Minggu menurut kalender WIB. */
export function isWeekendWib(value: DateInput): boolean {
  return isWeekend(toDate(value), { in: inWib })
}

/** Angka tanggal dan singkatan hari untuk kepala kolom: { day: '15', weekday: 'Jum' }. */
export function dayHeaderWib(value: DateInput): { day: string; weekday: string } {
  return { day: fmt(value, 'd'), weekday: fmt(value, 'EEE') }
}

export function isSameDayWib(a: DateInput, b: DateInput): boolean {
  return toWibDate(a) === toWibDate(b)
}

/** Selisih hari kalender WIB dari start ke end; 1 berarti end jatuh pada hari berikutnya (+1). */
export function dayOffsetWib(start: DateInput, end: DateInput): number {
  return differenceInCalendarDays(toDate(end), toDate(start), { in: inWib })
}

/** 450 menit menjadi "7 j 30 m". */
export function minutesToDuration(totalMinutes: number): string {
  const sign = totalMinutes < 0 ? '-' : ''
  const minutesAbs = Math.abs(Math.round(totalMinutes))
  const hours = Math.floor(minutesAbs / 60)
  const minutes = minutesAbs % 60
  if (hours === 0) return `${sign}${minutes} m`
  if (minutes === 0) return `${sign}${hours} j`
  return `${sign}${hours} j ${minutes} m`
}

/** Hari kalender WIB dari hari ini sampai nilai ini; negatif bila sudah lewat. */
export function daysUntil(value: DateInput): number {
  return differenceInCalendarDays(toDate(value), now(), { in: inWib })
}

/** Jam penuh dari sekarang sampai instan ini (dibulatkan ke bawah); negatif bila sudah lewat. */
export function hoursUntil(value: DateInput): number {
  return Math.floor((toDate(value).getTime() - now().getTime()) / 3_600_000)
}

/** Detik antara dua instan (atau dari start sampai sekarang bila end kosong), minimal 0. */
export function secondsBetween(start: DateInput, end?: DateInput | null): number {
  const to = end ? toDate(end).getTime() : now().getTime()
  return Math.max(0, Math.floor((to - toDate(start).getTime()) / 1000))
}

/** Apakah instan ini sudah lewat menurut jam klien. */
export function isPast(value: DateInput): boolean {
  return toDate(value).getTime() <= now().getTime()
}

/** Instan sekarang dalam format wire (UTC, Z). */
export function nowIso(): string {
  return now()
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z')
}

/** Tanggal hari ini menurut kalender WIB (YYYY-MM-DD). */
export function todayWib(): string {
  return toWibDate(nowIso())
}

const MONTH_ONLY = /^(\d{4})-(\d{2})$/

/** Bulan YYYY-MM yang valid (01 sampai 12). */
export function isMonth(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = MONTH_ONLY.exec(value)
  return match !== null && Number(match[2]) >= 1 && Number(match[2]) <= 12
}

/** Bulan YYYY-MM digeser sejumlah bulan; aritmetika kalender murni, tanpa zona. */
export function shiftMonth(month: string, delta: number): string {
  const match = MONTH_ONLY.exec(month)
  if (!match) throw new RangeError(`Bukan bulan YYYY-MM: ${month}`)
  const index = Number(match[1]) * 12 + Number(match[2]) - 1 + delta
  const year = Math.floor(index / 12)
  return `${year}-${String((index % 12) + 1).padStart(2, '0')}`
}

/** Tanggal pertama dan terakhir bulan YYYY-MM, untuk parameter from dan to. */
export function monthRange(month: string): { from: string; to: string } {
  const from = `${month}-01`
  return { from, to: endOfMonthWib(from) }
}

/** Hari dalam pekan menurut ISO (1 Senin sampai 7 Minggu) di kalender WIB. */
export function isoWeekdayWib(value: DateInput): number {
  return Number(fmt(value, 'i'))
}

/**
 * Tanggal murni YYYY-MM-DD ke Date untuk DatePicker PrimeVue. DatePicker bekerja dengan komponen
 * tanggal lokal peramban, jadi konversinya memakai tahun/bulan/hari lokal: tidak ada zona yang
 * terlibat dan hari tidak bergeser. Nilai kosong atau tidak valid menjadi null.
 */
export function isoDateToPickerDate(value: string | null | undefined): Date | null {
  const match = value ? DATE_ONLY.exec(value) : null
  if (!match) return null
  const [, y, m, d] = match.map(Number)
  const date = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1)
  return date.getMonth() === (m ?? 1) - 1 && date.getDate() === d ? date : null
}

/** Kebalikan isoDateToPickerDate: Date dari DatePicker ke YYYY-MM-DD, atau '' bila kosong. */
export function pickerDateToIsoDate(value: Date | null | undefined): string {
  if (!value || Number.isNaN(value.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}
