import type {
  SwapOptionsResponse,
  SwapPage,
  SwapQuery,
  SwapRequestCreate,
  SwapRequestResponse,
} from '../types'

/** Tag swaps: tukar jadwal antarkru, persetujuan rekan, keputusan scheduler (PRD frontend 15). */
export interface SwapsApi {
  list(query?: SwapQuery): Promise<SwapPage>
  get(id: string): Promise<SwapRequestResponse>
  /** Rekan seposisi dan penugasan mereka untuk satu penugasan milik kru (kontrak v1.1.0). */
  options(assignmentId: string): Promise<SwapOptionsResponse>
  create(body: SwapRequestCreate, idempotencyKey: string): Promise<SwapRequestResponse>
  accept(id: string, version: number): Promise<SwapRequestResponse>
  decline(id: string, version: number): Promise<SwapRequestResponse>
  cancel(id: string, version: number): Promise<SwapRequestResponse>
  approve(id: string, version: number, note?: string): Promise<SwapRequestResponse>
  reject(id: string, version: number, note: string): Promise<SwapRequestResponse>
}
