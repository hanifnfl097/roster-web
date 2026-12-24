import type { InjectionKey } from 'vue'
import type { AgendaDuty } from './buildAgenda'

/**
 * Tombol Tukar pada kartu duty (PRD frontend 15). Disediakan MyScheduleView lewat provide agar
 * DutyCard di Agenda dan di laci Kalender tidak perlu meneruskan event lewat dua lapis.
 */
export interface SwapAction {
  canSwap(duty: AgendaDuty): boolean
  open(duty: AgendaDuty): void
}

export const SWAP_ACTION: InjectionKey<SwapAction> = Symbol('swap-action')
