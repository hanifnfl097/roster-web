import { describe, expect, it } from 'vitest'
import { makePeriod, uuid } from '@/test/factories'
import { isVisibleToCrew, pickAsOf, pickStartMonth } from './pickStartMonth'

const jan = makePeriod({
  id: uuid(1),
  startDate: '2027-01-01',
  endDate: '2027-01-31',
  status: 'PUBLISHED',
})
const feb = makePeriod({
  id: uuid(2),
  startDate: '2027-02-01',
  endDate: '2027-02-28',
  status: 'ARCHIVED',
})
const mar = makePeriod({
  id: uuid(3),
  startDate: '2027-03-01',
  endDate: '2027-03-31',
  status: 'DRAFT',
})

describe('pickStartMonth', () => {
  it('opens the current month when it overlaps a published period', () => {
    expect(pickStartMonth([jan, feb, mar], '2027-01-15')).toBe('2027-01')
  })

  it('falls back to the start month of the latest published or archived period', () => {
    // Maret hanya DRAFT, jadi tidak terlihat oleh kru.
    expect(pickStartMonth([jan, feb, mar], '2027-03-10')).toBe('2027-02')
    expect(pickStartMonth([jan], '2026-12-24')).toBe('2027-01')
  })

  it('returns null when nothing is published', () => {
    expect(pickStartMonth([mar], '2027-03-10')).toBeNull()
    expect(pickStartMonth([], '2027-03-10')).toBeNull()
    expect(
      pickStartMonth([makePeriod({ status: 'PUBLISHED', startDate: null as never })], '2027-01-01'),
    ).toBeNull()
  })

  it('counts PUBLISHED and ARCHIVED as visible to crew', () => {
    expect([jan, feb, mar].map(isVisibleToCrew)).toEqual([true, true, false])
  })
})

describe('pickAsOf', () => {
  it('prefers the selected day, then today inside the month, then the month end', () => {
    expect(pickAsOf('2027-02', '2027-02-14', '2027-02-03')).toBe('2027-02-03')
    expect(pickAsOf('2027-02', '2027-02-14', null)).toBe('2027-02-14')
    expect(pickAsOf('2027-02', '2027-05-01', null)).toBe('2027-02-28')
    expect(pickAsOf('2028-02', '2027-05-01', null)).toBe('2028-02-29')
  })
})
