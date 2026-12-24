import type { LeavePage, LeaveQuery, LeaveRequestCreate, LeaveRequestResponse } from '../types'

/** Tag leave: pengajuan cuti kru dan keputusan scheduler (PRD frontend 15). */
export interface LeaveApi {
  list(query?: LeaveQuery): Promise<LeavePage>
  get(id: string): Promise<LeaveRequestResponse>
  create(body: LeaveRequestCreate): Promise<LeaveRequestResponse>
  /** Pembatalan oleh pemohon; kontrak tidak memakai If-Match di sini. */
  cancel(id: string): Promise<LeaveRequestResponse>
  approve(id: string, version: number, note?: string): Promise<LeaveRequestResponse>
  reject(id: string, version: number, note: string): Promise<LeaveRequestResponse>
}
