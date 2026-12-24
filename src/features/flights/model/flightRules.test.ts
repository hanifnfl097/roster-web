import { describe, expect, it } from 'vitest'
import { makePeriod } from '@/test/factories'
import {
  canDeleteFlight,
  defaultPeriodId,
  FLIGHT_NO_PATTERN,
  isEditablePeriod,
} from './flightRules'

describe('flightRules', () => {
  it('allows writes only in a DRAFT period and deletes only free flights', () => {
    expect(isEditablePeriod({ status: 'DRAFT' })).toBe(true)
    expect(isEditablePeriod({ status: 'PUBLISHED' })).toBe(false)
    expect(isEditablePeriod(null)).toBe(false)
    expect(canDeleteFlight({ pairingId: null })).toBe(true)
    expect(canDeleteFlight({ pairingId: 'p' })).toBe(false)
  })

  it('opens the latest DRAFT period, else the latest one', () => {
    const jan = makePeriod({ id: 'jan', startDate: '2027-01-01', status: 'PUBLISHED' })
    const feb = makePeriod({ id: 'feb', startDate: '2027-02-01', status: 'DRAFT' })
    const mar = makePeriod({ id: 'mar', startDate: '2027-03-01', status: 'PUBLISHED' })
    expect(defaultPeriodId([jan, feb, mar])).toBe('feb')
    expect(defaultPeriodId([jan, mar])).toBe('mar')
    expect(defaultPeriodId([])).toBeNull()
  })

  it('accepts upper-case flight numbers only', () => {
    expect(FLIGHT_NO_PATTERN.test('AD901')).toBe(true)
    expect(FLIGHT_NO_PATTERN.test('ad901')).toBe(false)
  })
})
