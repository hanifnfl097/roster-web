import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { setClockForTests } from './clock'
import {
  dayHeaderWib,
  dayOffsetWib,
  endOfDayWibIso,
  daysUntil,
  eachDayWib,
  endOfMonthWib,
  formatDate,
  formatDateTime,
  formatDay,
  formatMonth,
  formatTime,
  isoDateToPickerDate,
  isSameDayWib,
  isWeekendWib,
  lastDayTouchedWib,
  minutesToDuration,
  nowIso,
  pickerDateToIsoDate,
  startOfMonthWib,
  toWibDate,
  utcIsoToWibParts,
  wibToUtcIso,
} from './time'

function snapshot() {
  return {
    time: formatTime('2027-02-01T22:30:00Z'),
    date: formatDate('2027-02-01T22:30:00Z'),
    day: formatDay('2027-02-01T22:30:00Z'),
    month: formatMonth('2027-01-31T17:30:00Z'),
    dateOnly: formatDate('2027-02-01'),
    wire: wibToUtcIso('2027-02-02', '05:30'),
    parts: utcIsoToWibParts('2027-02-01T22:30:00Z'),
    lastTouched: lastDayTouchedWib('2027-02-01T17:00:00Z'),
    weekend: isWeekendWib('2027-02-06'),
    header: dayHeaderWib('2027-02-01T22:30:00Z'),
    start: startOfMonthWib('2027-01-31T17:30:00Z'),
    end: endOfMonthWib('2027-01-31T17:30:00Z'),
    days: eachDayWib('2027-02-27', '2027-03-02'),
  }
}

describe('time (PRD frontend 18)', () => {
  it('converts 22:30 UTC to 05:30 WIB on the next day and back', () => {
    expect(formatTime('2027-02-01T22:30:00Z')).toBe('05:30')
    expect(toWibDate('2027-02-01T22:30:00Z')).toBe('2027-02-02')
    expect(utcIsoToWibParts('2027-02-01T22:30:00Z')).toEqual({ date: '2027-02-02', time: '05:30' })
    expect(wibToUtcIso('2027-02-02', '05:30')).toBe('2027-02-01T22:30:00Z')
    expect(endOfDayWibIso('2027-02-02')).toBe('2027-02-02T16:59:59Z')
  })

  it('places 31 Jan 2027 17:30 UTC in February (1 Feb 00:30 WIB)', () => {
    const instant = '2027-01-31T17:30:00Z'
    expect(formatDateTime(instant)).toBe('1 Feb 2027 00:30')
    expect(formatMonth(instant)).toBe('Februari 2027')
    expect(startOfMonthWib(instant)).toBe('2027-02-01')
    expect(endOfMonthWib(instant)).toBe('2027-02-28')
  })

  it('marks a duty ending after WIB midnight as +1', () => {
    const report = '2027-02-01T14:00:00Z' // 21:00 WIB
    const release = '2027-02-01T18:30:00Z' // 01:30 WIB next day
    expect(dayOffsetWib(report, release)).toBe(1)
    expect(dayOffsetWib(report, '2027-02-01T16:00:00Z')).toBe(0)
  })

  it('handles the first and last day of the year', () => {
    expect(toWibDate('2026-12-31T17:00:00Z')).toBe('2027-01-01')
    expect(toWibDate('2026-12-31T16:59:00Z')).toBe('2026-12-31')
    expect(formatDay('2027-01-01')).toBe('Jum, 1 Jan')
    expect(eachDayWib('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ])
    expect(endOfMonthWib('2026-12-15')).toBe('2026-12-31')
  })

  it('formats dates, days and months in Indonesian', () => {
    expect(formatDate('2027-02-01')).toBe('1 Feb 2027')
    expect(formatDay('2027-02-01')).toBe('Sen, 1 Feb')
    expect(formatMonth('2027-03-15')).toBe('Maret 2027')
  })

  it.each([
    [0, '0 m'],
    [59, '59 m'],
    [60, '1 j'],
    [61, '1 j 1 m'],
    [450, '7 j 30 m'],
    [1800, '30 j'],
    [-90, '-1 j 30 m'],
  ])('minutesToDuration(%i) = %s', (minutes, expected) => {
    expect(minutesToDuration(minutes)).toBe(expected)
  })

  it('compares WIB calendar days', () => {
    expect(isSameDayWib('2027-02-01T17:00:00Z', '2027-02-02T16:59:00Z')).toBe(true)
    expect(isSameDayWib('2027-02-01T16:59:00Z', '2027-02-01T17:00:00Z')).toBe(false)
  })

  it('counts days until a date from the injected clock', () => {
    setClockForTests(() => new Date('2027-01-31T17:30:00Z')) // 1 Feb WIB
    expect(daysUntil('2027-02-01')).toBe(0)
    expect(daysUntil('2027-02-11')).toBe(10)
    expect(daysUntil('2027-01-30')).toBe(-2)
    expect(nowIso()).toBe('2027-01-31T17:30:00Z')
  })

  it('rejects values that are not ISO instants or plain dates', () => {
    expect(() => formatTime('2027-02-01 05:30')).toThrow(RangeError)
    expect(() => formatTime('kemarin')).toThrow(RangeError)
    expect(() => wibToUtcIso('2027-02-01', '5:30')).toThrow(RangeError)
  })

  describe.each(['America/New_York', 'Pacific/Auckland'])('with browser zone %s', (zone) => {
    const expected = (() => {
      const previous = process.env.TZ
      process.env.TZ = 'UTC'
      const value = snapshot()
      process.env.TZ = previous
      return value
    })()
    let previousZone: string | undefined

    beforeAll(() => {
      previousZone = process.env.TZ
      process.env.TZ = zone
    })

    afterAll(() => {
      process.env.TZ = previousZone
    })

    it('really switched the process zone', () => {
      const offsetMinutes = new Date('2027-01-15T00:00:00Z').getTimezoneOffset()
      expect(offsetMinutes).not.toBe(0)
    })

    it('produces the same output as in UTC', () => {
      expect(snapshot()).toEqual(expected)
    })
  })

  it('gives the last WIB day touched by a span; an end exactly at midnight stays on the day before', () => {
    expect(lastDayTouchedWib('2027-02-01T17:00:00Z')).toBe('2027-02-01')
    expect(lastDayTouchedWib('2027-02-01T17:00:01Z')).toBe('2027-02-02')
    expect(lastDayTouchedWib('2027-02-01T10:00:00Z')).toBe('2027-02-01')
  })

  it('knows weekends and day headers in WIB', () => {
    expect(isWeekendWib('2027-02-06')).toBe(true)
    expect(isWeekendWib('2027-02-08')).toBe(false)
    // Jumat 5 Feb 17:30Z = Sabtu 6 Feb 00:30 WIB.
    expect(isWeekendWib('2027-02-05T17:30:00Z')).toBe(true)
    expect(dayHeaderWib('2027-02-05')).toEqual({ day: '5', weekday: 'Jum' })
  })
})

describe('date picker conversion (DateField)', () => {
  it('turns a YYYY-MM-DD string into a local calendar date and back', () => {
    const date = isoDateToPickerDate('2027-06-14')
    expect([date?.getFullYear(), date?.getMonth(), date?.getDate()]).toEqual([2027, 5, 14])
    expect(date?.getHours()).toBe(0)
    expect(pickerDateToIsoDate(date)).toBe('2027-06-14')
  })

  it('keeps the calendar day whatever the time of day the picker returns', () => {
    const late = isoDateToPickerDate('2027-12-31')
    late?.setHours(23, 59)
    expect(pickerDateToIsoDate(late)).toBe('2027-12-31')
    const early = isoDateToPickerDate('2027-01-01')
    early?.setHours(0, 1)
    expect(pickerDateToIsoDate(early)).toBe('2027-01-01')
  })

  it('maps empty and invalid values to an empty field', () => {
    expect(isoDateToPickerDate('')).toBeNull()
    expect(isoDateToPickerDate(null)).toBeNull()
    expect(isoDateToPickerDate('14/06/2027')).toBeNull()
    expect(isoDateToPickerDate('2027-02-30')).toBeNull()
    expect(pickerDateToIsoDate(null)).toBe('')
    expect(pickerDateToIsoDate(undefined)).toBe('')
  })
})
