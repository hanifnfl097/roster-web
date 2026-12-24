import { describe, expect, it } from 'vitest'
import contract from '../../../../contract/openapi.json'
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_LABEL_KEYS,
  auditReason,
  auditTarget,
  dateRangeToInstants,
  diffDocs,
  flattenDoc,
} from './auditModel'

interface Param {
  name: string
  schema: { enum?: string[] }
}
const params = (contract as unknown as { paths: Record<string, { get: { parameters: Param[] } }> })
  .paths['/api/v1/audit-events']?.get.parameters
const enumOf = (name: string) => params?.find((p) => p.name === name)?.schema.enum ?? []

const event = (entityType: string, extra: Record<string, string> = {}) => ({
  entityType,
  entityId: 'e1',
  rosterPeriodId: 'p1',
  action: 'X_UPDATED',
  ...extra,
})

describe('auditModel', () => {
  it('labels every action and entity type of the contract', () => {
    expect([...AUDIT_ACTIONS].sort()).toEqual([...enumOf('action')].sort())
    expect(Object.keys(AUDIT_ENTITY_LABEL_KEYS).sort()).toEqual([...enumOf('entityType')].sort())
  })

  it('reads the change reason recorded by the backend, and nothing else', () => {
    expect(auditReason({ changeReason: 'Kru sakit' })).toBe('Kru sakit')
    expect(auditReason({ period: {}, reason: 'Salah terbit' })).toBe('Salah terbit')
    expect(auditReason({ note: 'bukan alasan' })).toBeNull()
    expect(auditReason({ changeReason: '  ' })).toBeNull()
    expect(auditReason(null)).toBeNull()
  })

  it('flattens documents to readable keys and marks what changed', () => {
    expect([...flattenDoc({ a: 1, b: { c: null, d: [true] } })]).toEqual([
      ['a', '1'],
      ['b.c', '–'],
      ['b.d[0]', 'true'],
    ])
    expect(
      diffDocs({ status: 'DRAFT', name: 'Jan' }, { status: 'PUBLISHED', name: 'Jan' }),
    ).toEqual([
      { key: 'status', before: 'DRAFT', after: 'PUBLISHED', changed: true },
      { key: 'name', before: 'Jan', after: 'Jan', changed: false },
    ])
    expect(diffDocs(undefined, { id: 'x' })).toEqual([
      { key: 'id', before: null, after: 'x', changed: true },
    ])
  })

  it('links only to screens the role may open, and never to deleted objects', () => {
    expect(auditTarget(event('CREW_MEMBER'), 'ADMIN')).toEqual({
      name: 'crew-detail',
      params: { crewId: 'e1' },
    })
    expect(auditTarget(event('PAIRING'), 'SCHEDULER')).toEqual({
      name: 'period-roster',
      params: { periodId: 'p1' },
      query: { pairing: 'e1' },
    })
    expect(auditTarget(event('USER'), 'SCHEDULER')).toBeNull()
    expect(auditTarget(event('USER'), 'ADMIN')).toEqual({ name: 'users' })
    expect(auditTarget(event('LEAVE_REQUEST'), 'ADMIN')).toBeNull()
    expect(auditTarget(event('SOLVER_RUN'), 'SCHEDULER')).toEqual({
      name: 'period-solver',
      params: { periodId: 'p1' },
    })
    expect(auditTarget(event('PAIRING', { action: 'PAIRING_DELETED' }), 'SCHEDULER')).toBeNull()
    expect(auditTarget(event('ASSIGNMENT'), 'SCHEDULER')).toBeNull()
    expect(auditTarget(event('CREW_MEMBER'), null)).toBeNull()
  })

  it('turns a WIB date range into whole-day UTC instants', () => {
    expect(dateRangeToInstants('2027-01-05', '2027-01-06')).toEqual({
      from: '2027-01-04T17:00:00Z',
      to: '2027-01-06T16:59:59Z',
    })
    expect(dateRangeToInstants('', '')).toEqual({})
  })
})
