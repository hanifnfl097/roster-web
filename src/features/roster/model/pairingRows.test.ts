import { describe, expect, it } from 'vitest'
import type { PairingResponse } from '@/api/types'
import { makePeriod, makeViolation, uuid } from '@/test/factories'
import { toWibDate } from '@/shared/util/time'
import {
  buildPairingRows,
  filterPairingRows,
  indexById,
  routeOf,
  shortPairingCode,
  type PairingRowLookups,
} from './pairingRows'
import { pickRosterPeriod } from './pickRosterPeriod'

const airports = indexById([
  { id: uuid(801), iataCode: 'CGK' },
  { id: uuid(802), iataCode: 'SUB' },
  { id: uuid(803), iataCode: 'DPS' },
])
const flights = indexById([
  { id: uuid(601), originId: uuid(801), destinationId: uuid(802) },
  { id: uuid(602), originId: uuid(802), destinationId: uuid(801) },
  { id: uuid(603), originId: uuid(803), destinationId: uuid(801) },
])
const lookups: PairingRowLookups = {
  flights,
  airports,
  aircraftTypes: indexById([{ id: uuid(701), code: 'A320' }]),
}

function pairing(n: number, overrides: Partial<PairingResponse> = {}): PairingResponse {
  return {
    id: uuid(n),
    code: `P2701-${n}`,
    spanStart: `2027-01-0${n}T00:00:00Z`,
    aircraftTypeId: uuid(701),
    baseAirportId: uuid(801),
    filledSlots: 6,
    requiredSlots: 6,
    legs: [
      { legNo: 2, flightId: uuid(602), dutyNo: 1 },
      { legNo: 1, flightId: uuid(601), dutyNo: 1 },
    ],
    ...overrides,
  }
}

describe('routeOf', () => {
  it('chains airport codes in leg order', () => {
    expect(routeOf(pairing(1), lookups)).toBe('CGK-SUB-CGK')
  })

  it('shows a break when legs do not connect and ? for unknown data', () => {
    const p = pairing(1, {
      legs: [
        { legNo: 1, flightId: uuid(601) },
        { legNo: 2, flightId: uuid(603) },
        { legNo: 3, flightId: uuid(999) },
      ],
    })
    expect(routeOf(p, lookups)).toBe('CGK-SUB-DPS-CGK-?-?')
    expect(routeOf(pairing(1, { legs: undefined }), lookups)).toBe('')
  })
})

describe('buildPairingRows', () => {
  it('maps slots, codes and violation counts and sorts by first departure', () => {
    const rows = buildPairingRows(
      [pairing(2, { filledSlots: 4 }), pairing(1), pairing(3, { id: undefined })],
      [makeViolation({ pairingIds: [uuid(2)], severity: 'ERROR' })],
      lookups,
    )
    expect(rows.map((r) => r.code)).toEqual(['P2701-1', 'P2701-2'])
    expect(rows[1]).toMatchObject({
      route: 'CGK-SUB-CGK',
      aircraftType: 'A320',
      base: 'CGK',
      filled: 4,
      required: 6,
      unfilled: true,
      errors: 1,
      warnings: 0,
    })
    expect(rows[0]?.unfilled).toBe(false)
  })

  it('falls back to ? when reference data is missing', () => {
    const [row] = buildPairingRows(
      [pairing(1, { aircraftTypeId: uuid(9), baseAirportId: undefined, filledSlots: undefined })],
      [],
      lookups,
    )
    expect(row).toMatchObject({ aircraftType: '?', base: '?', filled: 0 })
  })
})

describe('filterPairingRows', () => {
  const rows = buildPairingRows(
    [pairing(1), pairing(2, { aircraftTypeId: uuid(702), baseAirportId: uuid(802) }), pairing(3)],
    [makeViolation({ pairingIds: [uuid(3)], severity: 'WARNING' })],
    lookups,
  )
  const codes = (filter: Parameters<typeof filterPairingRows>[1]) =>
    filterPairingRows(rows, filter, toWibDate).map((r) => r.code)

  it('applies problem, type, base and date filters', () => {
    expect(codes({})).toEqual(['P2701-1', 'P2701-2', 'P2701-3'])
    expect(codes({ problemsOnly: true })).toEqual(['P2701-3'])
    expect(codes({ aircraftTypeId: uuid(702) })).toEqual(['P2701-2'])
    expect(codes({ baseAirportId: uuid(801) })).toEqual(['P2701-1', 'P2701-3'])
    expect(codes({ fromDate: '2027-01-02', toDate: '2027-01-02' })).toEqual(['P2701-2'])
  })
})

describe('shortPairingCode and pickRosterPeriod', () => {
  it('drops the period prefix', () => {
    expect(shortPairingCode('P2701-014')).toBe('014')
    expect(shortPairingCode('P2701-T1-6')).toBe('T1-6')
    expect(shortPairingCode('X')).toBe('X')
    expect(shortPairingCode('X-')).toBe('X-')
  })

  it('prefers the latest DRAFT period, then the latest period', () => {
    const jan = makePeriod({ id: uuid(1), startDate: '2027-01-01', status: 'PUBLISHED' })
    const feb = makePeriod({ id: uuid(2), startDate: '2027-02-01', status: 'DRAFT' })
    const mar = makePeriod({ id: uuid(3), startDate: '2027-03-01', status: 'ARCHIVED' })
    expect(pickRosterPeriod([jan, feb, mar])?.id).toBe(uuid(2))
    expect(pickRosterPeriod([jan, mar])?.id).toBe(uuid(3))
    expect(pickRosterPeriod([])).toBeNull()
  })
})
