import { describe, expect, it, vi } from 'vitest'
import { isMonth, isoWeekdayWib, monthRange, shiftMonth, todayWib } from './time'

describe('month helpers', () => {
  it('validates YYYY-MM months', () => {
    expect(isMonth('2027-02')).toBe(true)
    expect(isMonth('2027-12')).toBe(true)
    expect(isMonth('2027-13')).toBe(false)
    expect(isMonth('2027-00')).toBe(false)
    expect(isMonth('2027-2')).toBe(false)
    expect(isMonth(['2027-02'])).toBe(false)
    expect(isMonth(undefined)).toBe(false)
  })

  it('shifts months across year boundaries', () => {
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-02', 13)).toBe('2028-03')
    expect(() => shiftMonth('Februari', 1)).toThrow(RangeError)
  })

  it('gives the first and last day of a month', () => {
    expect(monthRange('2027-02')).toEqual({ from: '2027-02-01', to: '2027-02-28' })
    expect(monthRange('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
  })

  it('computes the ISO weekday and today in WIB', () => {
    expect(isoWeekdayWib('2027-02-01')).toBe(1)
    expect(isoWeekdayWib('2027-02-28')).toBe(7)
    // 31 Des 18.00 UTC sudah 1 Jan di WIB.
    vi.useFakeTimers({ now: new Date('2026-12-31T18:00:00Z') })
    try {
      expect(todayWib()).toBe('2027-01-01')
    } finally {
      vi.useRealTimers()
    }
  })
})
