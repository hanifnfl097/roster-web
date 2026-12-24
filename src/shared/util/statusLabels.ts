/**
 * Peta enum API ke label Indonesia (kunci i18n) dan nada warna (PRD frontend 9).
 * Komponen tidak menulis label status sendiri.
 */
export type Tone = 'neutral' | 'muted' | 'info' | 'success' | 'warning' | 'error'

export interface StatusLabel {
  labelKey: string
  tone: Tone
  icon: string
}

export type StatusKind =
  'period' | 'leave' | 'swap' | 'solver' | 'severity' | 'crew' | 'user' | 'flightUse'

const ICON: Record<Tone, string> = {
  neutral: 'pi pi-circle',
  muted: 'pi pi-inbox',
  info: 'pi pi-clock',
  success: 'pi pi-check-circle',
  warning: 'pi pi-exclamation-triangle',
  error: 'pi pi-times-circle',
}

function label(labelKey: string, tone: Tone, icon: string = ICON[tone]): StatusLabel {
  return { labelKey, tone, icon }
}

export const STATUS_LABELS: Readonly<Record<StatusKind, Readonly<Record<string, StatusLabel>>>> = {
  crew: {
    ACTIVE: label('status.crew.ACTIVE', 'success'),
    INACTIVE: label('status.crew.INACTIVE', 'muted', 'pi pi-minus-circle'),
  },
  flightUse: {
    ASSIGNED: label('status.flightUse.ASSIGNED', 'info', 'pi pi-link'),
    FREE: label('status.flightUse.FREE', 'neutral'),
  },
  user: {
    ENABLED: label('status.user.ENABLED', 'success'),
    DISABLED: label('status.user.DISABLED', 'muted', 'pi pi-ban'),
    LOCKED: label('status.user.LOCKED', 'warning', 'pi pi-lock'),
  },
  period: {
    DRAFT: label('status.period.DRAFT', 'neutral', 'pi pi-pencil'),
    PUBLISHED: label('status.period.PUBLISHED', 'success'),
    ARCHIVED: label('status.period.ARCHIVED', 'muted'),
  },
  leave: {
    PENDING: label('status.leave.PENDING', 'info'),
    APPROVED: label('status.leave.APPROVED', 'success'),
    REJECTED: label('status.leave.REJECTED', 'error'),
    CANCELLED: label('status.leave.CANCELLED', 'neutral', 'pi pi-ban'),
  },
  swap: {
    PENDING_PEER: label('status.swap.PENDING_PEER', 'info'),
    PENDING_SCHEDULER: label('status.swap.PENDING_SCHEDULER', 'info'),
    APPROVED: label('status.swap.APPROVED', 'success'),
    REJECTED: label('status.swap.REJECTED', 'error'),
    CANCELLED: label('status.swap.CANCELLED', 'neutral', 'pi pi-ban'),
    EXPIRED: label('status.swap.EXPIRED', 'neutral', 'pi pi-hourglass'),
  },
  solver: {
    QUEUED: label('status.solver.QUEUED', 'neutral', 'pi pi-list'),
    RUNNING: label('status.solver.RUNNING', 'info', 'pi pi-spin pi-spinner'),
    SUCCEEDED: label('status.solver.SUCCEEDED', 'success'),
    INFEASIBLE: label('status.solver.INFEASIBLE', 'warning'),
    TIMEOUT: label('status.solver.TIMEOUT', 'warning', 'pi pi-hourglass'),
    FAILED: label('status.solver.FAILED', 'error'),
    CANCELLED: label('status.solver.CANCELLED', 'neutral', 'pi pi-ban'),
  },
  severity: {
    ERROR: label('status.severity.ERROR', 'error', 'pi pi-times-circle'),
    WARNING: label('status.severity.WARNING', 'warning', 'pi pi-exclamation-triangle'),
  },
}

const UNKNOWN: StatusLabel = label('status.unknown', 'neutral', 'pi pi-question-circle')

export function statusLabel(kind: StatusKind, value: string | null | undefined): StatusLabel {
  if (value == null) return UNKNOWN
  return STATUS_LABELS[kind][value] ?? UNKNOWN
}
