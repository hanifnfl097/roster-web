import { describe, expect, it } from 'vitest'
import contract from '../../../contract/openapi.json'
import { messagesId } from '@/shared/i18n'
import { STATUS_LABELS, statusLabel, type StatusKind } from './statusLabels'

type Schemas = Record<string, { properties?: Record<string, { enum?: string[] }> }>
const schemas = contract.components.schemas as unknown as Schemas

function messageAt(key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], messagesId)
}

describe('statusLabels', () => {
  it.each<[StatusKind, string, string]>([
    ['period', 'PeriodResponse', 'status'],
    ['leave', 'LeaveRequestResponse', 'status'],
    ['swap', 'SwapRequestResponse', 'status'],
    ['solver', 'SolverRunResponse', 'status'],
    ['severity', 'Violation', 'severity'],
  ])('covers every %s value in the contract', (kind, schema, property) => {
    const values = schemas[schema]?.properties?.[property]?.enum ?? []
    expect(values.length).toBeGreaterThan(0)
    expect(Object.keys(STATUS_LABELS[kind]).sort()).toEqual([...values].sort())
  })

  it('points every label to an existing message', () => {
    for (const labels of Object.values(STATUS_LABELS)) {
      for (const entry of Object.values(labels))
        expect(typeof messageAt(entry.labelKey)).toBe('string')
    }
  })

  it('maps tones and falls back for unknown values', () => {
    expect(statusLabel('period', 'PUBLISHED').tone).toBe('success')
    expect(statusLabel('swap', 'REJECTED').tone).toBe('error')
    expect(statusLabel('severity', 'WARNING').tone).toBe('warning')
    expect(statusLabel('solver', 'NEW_STATUS').labelKey).toBe('status.unknown')
    expect(statusLabel('leave', null).labelKey).toBe('status.unknown')
  })
})
