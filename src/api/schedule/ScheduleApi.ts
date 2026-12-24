import type { LimitsResponse, ScheduleQuery, ScheduleResponse } from '../types'

/** Tag schedule: jadwal pribadi kru, sisa batas jam, dan berkas iCal (PRD frontend 14, 16). */
export interface ScheduleApi {
  mySchedule(query: ScheduleQuery): Promise<ScheduleResponse>
  myLimits(asOf?: string): Promise<LimitsResponse>
  /** Berkas text/calendar sebagai Blob; isinya tidak diurai di klien. */
  myCalendarFile(query: ScheduleQuery): Promise<Blob>
}
