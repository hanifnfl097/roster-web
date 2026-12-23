import { describe, expect, it } from 'vitest'
import type { NotificationResponse, NotificationType, Role } from '@/api/types'
import { uuid } from '@/test/factories'
import { notificationTarget, payloadString, type TargetContext } from './notificationTarget'

const PERIOD = uuid(20)

function note(type: string, payload: unknown = { periodId: PERIOD }): NotificationResponse {
  return { id: uuid(1), type: type as NotificationType, title: 'x', body: 'y', payload }
}

function ctx(
  role: Role | null,
  enabled: readonly string[] = ['me', 'me-leave', 'me-swaps', 'swaps'],
): TargetContext {
  return {
    role,
    monthOfPeriod: (id) => (id === PERIOD ? '2027-02' : null),
    isEnabled: (name) => enabled.includes(name),
  }
}

describe('notificationTarget', () => {
  it('sends crew to /me at the month of the period for roster notifications', () => {
    for (const type of ['ROSTER_PUBLISHED', 'ASSIGNMENT_CHANGED']) {
      expect(notificationTarget(note(type), ctx('CREW'))).toEqual({
        name: 'me',
        query: { month: '2027-02' },
      })
      expect(notificationTarget(note(type), ctx('SCHEDULER'))).toBeNull()
    }
    expect(
      notificationTarget(note('ROSTER_PUBLISHED', { periodId: uuid(99) }), ctx('CREW')),
    ).toEqual({
      name: 'me',
      query: {},
    })
    expect(notificationTarget(note('ROSTER_PUBLISHED', null), ctx('CREW'))).toEqual({
      name: 'me',
      query: {},
    })
  })

  it('routes leave and swap notifications by role', () => {
    expect(notificationTarget(note('LEAVE_DECIDED'), ctx('CREW'))).toEqual({ name: 'me-leave' })
    expect(notificationTarget(note('LEAVE_DECIDED'), ctx('ADMIN'))).toBeNull()
    for (const type of ['SWAP_REQUESTED', 'SWAP_DECIDED']) {
      expect(notificationTarget(note(type), ctx('CREW'))).toEqual({ name: 'me-swaps' })
      expect(notificationTarget(note(type), ctx('SCHEDULER'))).toEqual({ name: 'swaps' })
      expect(notificationTarget(note(type), ctx('ADMIN'))).toBeNull()
    }
  })

  it('only marks read when the target feature is not built yet', () => {
    expect(notificationTarget(note('LEAVE_DECIDED'), ctx('CREW', ['me']))).toBeNull()
    expect(notificationTarget(note('SWAP_DECIDED'), ctx('SCHEDULER', []))).toBeNull()
    expect(notificationTarget(note('ROSTER_PUBLISHED'), ctx('CREW', []))).toBeNull()
  })

  it('has no target for credential reminders and unknown types', () => {
    expect(notificationTarget(note('CREDENTIAL_EXPIRING'), ctx('CREW'))).toBeNull()
    expect(notificationTarget(note('SOMETHING_NEW'), ctx('CREW'))).toBeNull()
  })
})

describe('payloadString', () => {
  it('reads only non-empty string fields of an object payload', () => {
    expect(payloadString(note('X', { periodId: 'a' }), 'periodId')).toBe('a')
    expect(payloadString(note('X', { periodId: '' }), 'periodId')).toBeNull()
    expect(payloadString(note('X', { periodId: 5 }), 'periodId')).toBeNull()
    expect(payloadString(note('X', ['a']), 'periodId')).toBeNull()
    expect(payloadString(note('X', 'text'), 'periodId')).toBeNull()
  })
})
