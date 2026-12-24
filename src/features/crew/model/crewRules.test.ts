import { describe, expect, it } from 'vitest'
import { POSITION_ORDER } from '@/shared/util/domainLabels'
import { credentialTone, groupOf, isFromLeave, positionsFor, ROLE_GROUPS } from './crewRules'

describe('crewRules', () => {
  it('offers the positions of the chosen group only', () => {
    expect(positionsFor('COCKPIT')).toEqual(['CAPTAIN', 'FIRST_OFFICER'])
    expect(positionsFor('CABIN')).toEqual(['PURSER', 'FLIGHT_ATTENDANT'])
    expect(positionsFor(null)).toHaveLength(4)
    const all = ROLE_GROUPS.flatMap((g) => positionsFor(g))
    expect([...all].sort()).toEqual([...POSITION_ORDER].sort())
    for (const group of ROLE_GROUPS)
      for (const position of positionsFor(group)) expect(groupOf(position)).toBe(group)
  })

  it('warns on credentials within 30 days and flags expired ones (display only)', () => {
    expect(credentialTone(null)).toBe('neutral')
    expect(credentialTone(-1)).toBe('error')
    expect(credentialTone(0)).toBe('warning')
    expect(credentialTone(30)).toBe('warning')
    expect(credentialTone(31)).toBe('success')
  })

  it('recognises absences created from approved leave', () => {
    expect(isFromLeave({ leaveRequestId: 'x' })).toBe(true)
    expect(isFromLeave({ leaveRequestId: null })).toBe(false)
  })
})
