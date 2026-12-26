import { describe, expect, it } from 'vitest'
import type { ScheduleLeg, ScheduleResponse } from '@/api/types'
import { uuid } from '@/test/factories'
import { isoWeekdayWib, monthRange } from '@/shared/util/time'
import { buildAgenda, buildCalendar, chainRoute } from './buildAgenda'
import { expectDefined } from '@/test/expectDefined'

const leg = (
  flightNo: string,
  origin: string,
  destination: string,
  departure: string,
  arrival: string,
): ScheduleLeg => ({
  flightNo,
  origin,
  destination,
  departure,
  arrival,
})

function schedule(overrides: Partial<ScheduleResponse> = {}): ScheduleResponse {
  return {
    crewMemberId: uuid(1),
    from: '2027-02-01',
    to: '2027-02-28',
    items: [
      {
        pairingId: uuid(10),
        pairingCode: 'P2702-001',
        periodId: uuid(20),
        position: 'CAPTAIN',
        crewmates: [
          { position: 'FIRST_OFFICER', employeeNo: 'AD-1101', fullName: 'Rani Siregar' },
          { position: 'PURSER', employeeNo: 'AD-1201', fullName: 'Dimas Lubis' },
        ],
        duties: [
          {
            dutyNo: 1,
            // 10 Feb 08.00 WIB sampai 12.00 WIB.
            report: '2027-02-10T01:00:00Z',
            release: '2027-02-10T05:00:00Z',
            fdpMinutes: 240,
            flightMinutes: 180,
            legs: [
              leg('AD902', 'SUB', 'CGK', '2027-02-10T03:30:00Z', '2027-02-10T05:00:00Z'),
              leg('AD901', 'CGK', 'SUB', '2027-02-10T01:30:00Z', '2027-02-10T03:00:00Z'),
            ],
          },
        ],
      },
      {
        pairingId: uuid(11),
        pairingCode: 'P2702-009',
        periodId: uuid(20),
        position: 'CAPTAIN',
        duties: [
          {
            dutyNo: 1,
            // 14 Feb 22.00 WIB sampai 15 Feb 02.00 WIB: lewat tengah malam WIB.
            report: '2027-02-14T15:00:00Z',
            release: '2027-02-14T19:00:00Z',
            fdpMinutes: 240,
            flightMinutes: 150,
            legs: [leg('AD911', 'CGK', 'DPS', '2027-02-14T15:45:00Z', '2027-02-14T18:30:00Z')],
          },
          { dutyNo: 2, report: null as never, release: null as never },
        ],
      },
    ],
    absences: [
      { type: 'ANNUAL_LEAVE', startDate: '2027-01-30', endDate: '2027-02-02' },
      { type: 'SICK', startDate: '2027-02-20', endDate: '2027-02-20' },
      { type: 'OTHER', startDate: null as never, endDate: null as never },
    ],
    ...overrides,
  }
}

describe('chainRoute', () => {
  it('chains consecutive legs and keeps a break visible', () => {
    expect(chainRoute([leg('A', 'CGK', 'SUB', '', ''), leg('B', 'SUB', 'CGK', '', '')])).toBe(
      'CGK → SUB → CGK',
    )
    expect(chainRoute([leg('A', 'CGK', 'SUB', '', ''), leg('B', 'DPS', 'CGK', '', '')])).toBe(
      'CGK → SUB → DPS → CGK',
    )
    expect(chainRoute([])).toBe('')
  })
})

describe('buildAgenda', () => {
  const agenda = buildAgenda(schedule())

  it('groups duties by WIB report date, sorts legs and skips empty days', () => {
    expect(agenda.map((d) => d.date)).toEqual([
      '2027-02-01',
      '2027-02-10',
      '2027-02-14',
      '2027-02-20',
    ])
    const duty = expectDefined(agenda[1]?.duties[0])
    expect(duty).toMatchObject({
      pairingCode: 'P2702-001',
      route: 'CGK → SUB → CGK',
      releaseDayOffset: 0,
    })
    expect(duty.legs.map((l) => l.flightNo)).toEqual(['AD901', 'AD902'])
  })

  it('carries the crewmates of the pairing in backend order, or none', () => {
    const duty = expectDefined(agenda[1]?.duties[0])
    expect(duty.crewmates).toEqual([
      { position: 'FIRST_OFFICER', employeeNo: 'AD-1101', fullName: 'Rani Siregar' },
      { position: 'PURSER', employeeNo: 'AD-1201', fullName: 'Dimas Lubis' },
    ])
    // Item tanpa crewmates (backend lama) menjadi daftar kosong.
    expect(agenda[2]?.duties[0]?.crewmates).toEqual([])
  })

  it('keeps a duty that crosses WIB midnight on its report day, marked +1', () => {
    const late = expectDefined(agenda.find((d) => d.date === '2027-02-14')?.duties[0])
    expect(late.releaseDayOffset).toBe(1)
    expect(agenda.some((d) => d.date === '2027-02-15')).toBe(false)
  })

  it('places an absence on its first day inside the range', () => {
    expect(agenda[0]?.absences[0]).toMatchObject({ type: 'ANNUAL_LEAVE', startDate: '2027-01-30' })
    expect(agenda[3]?.absences[0]?.type).toBe('SICK')
  })

  it('tolerates an empty schedule', () => {
    expect(buildAgenda({ items: undefined, absences: undefined })).toEqual([])
  })
})

describe('buildCalendar', () => {
  const agenda = buildAgenda(schedule())
  const weeks = buildCalendar('2027-02', agenda, isoWeekdayWib, monthRange('2027-02').to)

  it('lays out Monday to Sunday weeks with padding outside the month', () => {
    // 1 Feb 2027 jatuh pada hari Senin; 28 Feb hari Minggu: tepat empat pekan.
    expect(weeks).toHaveLength(4)
    expect(weeks.every((w) => w.length === 7)).toBe(true)
    expect(weeks[0]?.[0]?.date).toBe('2027-02-01')

    const march = buildCalendar('2027-03', [], isoWeekdayWib, '2027-03-31')
    // 1 Maret 2027 hari Senin, 31 Maret hari Rabu: empat sel pengisi di akhir.
    expect(march.flat().filter((c) => !c.inMonth)).toHaveLength(4)
    const sept = buildCalendar('2027-09', [], isoWeekdayWib, '2027-09-30')
    // 1 Sep 2027 hari Rabu: dua sel pengisi di awal.
    expect(
      expectDefined(sept[0])
        .slice(0, 2)
        .every((c) => !c.inMonth),
    ).toBe(true)
  })

  it('shows the same duties as the agenda and marks every day of an absence', () => {
    const cell = (date: string) => expectDefined(weeks.flat().find((c) => c.date === date))
    expect(cell('2027-02-10').duties.map((d) => d.pairingCode)).toEqual(['P2702-001'])
    expect(cell('2027-02-02').absenceTypes).toEqual(['ANNUAL_LEAVE'])
    expect(cell('2027-02-03').absenceTypes).toEqual([])
    expect(cell('2027-02-20').absenceTypes).toEqual(['SICK'])
  })
})
