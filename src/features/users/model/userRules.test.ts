import { afterEach, describe, expect, it } from 'vitest'
import { setClockForTests } from '@/shared/util/clock'
import { needsCrewMember, USERNAME_PATTERN, userState } from './userRules'

describe('userRules', () => {
  afterEach(() => setClockForTests(null))

  it('requires a crew member only for the CREW role', () => {
    expect(needsCrewMember('CREW')).toBe(true)
    expect(needsCrewMember('SCHEDULER')).toBe(false)
    expect(needsCrewMember('ADMIN')).toBe(false)
    expect(needsCrewMember(null)).toBe(false)
  })

  it('derives the account state, with a running lock first', () => {
    setClockForTests(() => new Date('2027-01-10T00:00:00Z'))
    expect(userState({ enabled: true, lockedUntil: '2027-01-10T00:10:00Z' })).toBe('LOCKED')
    expect(userState({ enabled: true, lockedUntil: '2027-01-09T23:00:00Z' })).toBe('ENABLED')
    expect(userState({ enabled: false, lockedUntil: null })).toBe('DISABLED')
  })

  it('accepts usernames of 3 to 60 safe characters', () => {
    expect(USERNAME_PATTERN.test('sch.dua_3')).toBe(true)
    expect(USERNAME_PATTERN.test('ab')).toBe(false)
    expect(USERNAME_PATTERN.test('nama spasi')).toBe(false)
  })
})
