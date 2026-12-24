import { describe, expect, it } from 'vitest'
import type { CrewWorkload } from '@/api/types'
import { makePeriod } from '@/test/factories'
import {
  byPosition,
  defaultReportPeriodId,
  flightSpread,
  minutesToHours,
  workloadBars,
} from './workload'

const crew = (n: number, position: CrewWorkload['position'], flightMinutes: number) =>
  ({
    crewMemberId: `c${n}`,
    employeeNo: `AD-${n}`,
    fullName: `Kru ${n}`,
    position,
    flightMinutes,
  }) as CrewWorkload

const ROWS = [crew(1, 'CAPTAIN', 600), crew(2, 'CAPTAIN', 1200), crew(3, 'PURSER', 900)]

describe('workload', () => {
  it('opens the latest published period, else the latest one', () => {
    const jan = makePeriod({ id: 'jan', startDate: '2027-01-01', status: 'PUBLISHED' })
    const feb = makePeriod({ id: 'feb', startDate: '2027-02-01', status: 'DRAFT' })
    expect(defaultReportPeriodId([feb, jan])).toBe('jan')
    expect(defaultReportPeriodId([feb])).toBe('feb')
    expect(defaultReportPeriodId([])).toBeNull()
  })

  it('computes the population mean and standard deviation of flight minutes', () => {
    expect(flightSpread(ROWS)).toEqual({ n: 3, mean: 900, stdDev: Math.sqrt(60000) })
    expect(flightSpread([])).toEqual({ n: 0, mean: 0, stdDev: 0 })
    expect(flightSpread(byPosition(ROWS, 'PURSER'))).toEqual({ n: 1, mean: 900, stdDev: 0 })
  })

  it('orders bars from most to least flight time, in hours', () => {
    expect(workloadBars(ROWS)).toEqual({
      labels: ['Kru 2 (AD-2)', 'Kru 3 (AD-3)', 'Kru 1 (AD-1)'],
      hours: [20, 15, 10],
    })
    expect(minutesToHours(95)).toBe(1.6)
  })
})
