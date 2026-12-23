import { describe, expect, it } from 'vitest'
import { makeViolation, uuid } from '@/test/factories'
import {
  countByPairing,
  groupViolations,
  meterTone,
  sortViolations,
  violationsForAssignment,
  worstSeverity,
} from './violations'

const crewA = { id: uuid(1), employeeNo: 'AD-1001', fullName: 'Andi' }
const crewB = { id: uuid(2), employeeNo: 'AD-1002', fullName: 'Budi' }

describe('sortViolations', () => {
  it('orders ERROR before WARNING, then code, then window start', () => {
    const sorted = sortViolations([
      makeViolation({ severity: 'WARNING', code: 'A_CODE', windowStart: '2027-01-01T00:00:00Z' }),
      makeViolation({ severity: 'ERROR', code: 'Z_CODE', windowStart: '2027-01-02T00:00:00Z' }),
      makeViolation({ severity: 'ERROR', code: 'B_CODE', windowStart: '2027-01-03T00:00:00Z' }),
      makeViolation({ severity: 'ERROR', code: 'B_CODE', windowStart: '2027-01-01T00:00:00Z' }),
    ])
    expect(sorted.map((v) => `${v.severity}:${v.code}:${v.windowStart?.slice(8, 10)}`)).toEqual([
      'ERROR:B_CODE:01',
      'ERROR:B_CODE:03',
      'ERROR:Z_CODE:02',
      'WARNING:A_CODE:01',
    ])
  })

  it('does not mutate the input or the message text', () => {
    const input = [makeViolation({ message: 'Teks asli dari server.' })]
    const sorted = sortViolations(input)
    expect(sorted).not.toBe(input)
    expect(sorted[0]?.message).toBe('Teks asli dari server.')
  })
})

describe('groupViolations', () => {
  const list = [
    makeViolation({ crew: crewB, severity: 'WARNING', code: 'LIMIT_NEARLY_REACHED' }),
    makeViolation({ crew: crewA, severity: 'ERROR', code: 'FDP_EXCEEDED' }),
    makeViolation({ crew: crewA, severity: 'WARNING', code: 'LIMIT_NEARLY_REACHED' }),
  ]

  it('groups per crew with counts, groups containing ERROR first', () => {
    const groups = groupViolations(list, 'crew')
    expect(groups.map((g) => [g.title, g.errors, g.warnings])).toEqual([
      ['Andi (AD-1001)', 1, 1],
      ['Budi (AD-1002)', 0, 1],
    ])
    expect(groups[0]?.items.map((v) => v.severity)).toEqual(['ERROR', 'WARNING'])
  })

  it('groups per code', () => {
    const groups = groupViolations(list, 'code')
    expect(groups.map((g) => [g.title, g.items.length])).toEqual([
      ['FDP_EXCEEDED', 1],
      ['LIMIT_NEARLY_REACHED', 2],
    ])
  })

  it('handles violations without crew or code', () => {
    const groups = groupViolations(
      [makeViolation({ crew: undefined, code: undefined, severity: 'WARNING' })],
      'crew',
    )
    expect(groups[0]?.title).toBeNull()
    expect(groupViolations([makeViolation({ code: undefined })], 'code')[0]?.title).toBeNull()
    expect(
      groupViolations([makeViolation({ crew: { id: uuid(3), fullName: 'Citra' } })], 'crew')[0]
        ?.title,
    ).toBe('Citra')
  })
})

describe('per pairing and per assignment', () => {
  it('counts each violation once per pairing', () => {
    const counts = countByPairing([
      makeViolation({ pairingIds: [uuid(10), uuid(10), uuid(11)], severity: 'ERROR' }),
      makeViolation({ pairingIds: [uuid(10)], severity: 'WARNING' }),
      makeViolation({ pairingIds: undefined }),
    ])
    expect(counts.get(uuid(10))).toEqual({ errors: 1, warnings: 1 })
    expect(counts.get(uuid(11))).toEqual({ errors: 1, warnings: 0 })
  })

  it('selects violations of one assignment and their worst severity', () => {
    const list = [
      makeViolation({ assignmentIds: [uuid(1)], severity: 'WARNING' }),
      makeViolation({ assignmentIds: [uuid(2)], severity: 'ERROR' }),
      makeViolation({ assignmentIds: undefined }),
    ]
    expect(violationsForAssignment(list, uuid(1))).toHaveLength(1)
    expect(worstSeverity(violationsForAssignment(list, uuid(1)))).toBe('WARNING')
    expect(worstSeverity(list)).toBe('ERROR')
    expect(worstSeverity([])).toBeNull()
  })
})

describe('meterTone', () => {
  it('is only a colour hint: ok below 90 %, warn from 90 %, over from 100 %', () => {
    expect(meterTone(26.9, 30)).toBe('ok')
    expect(meterTone(27, 30)).toBe('warn')
    expect(meterTone(30, 30)).toBe('over')
    expect(meterTone(31.5, 30)).toBe('over')
    expect(meterTone(5, 0)).toBe('ok')
  })
})
