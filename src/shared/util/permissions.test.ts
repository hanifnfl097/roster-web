import { describe, expect, it } from 'vitest'
import { messagesId } from '@/shared/i18n'
import { CAPABILITIES, can, isRole, ROLE_LABEL_KEYS, ROLES, type Capability } from './permissions'

describe('permissions', () => {
  it.each<[Capability, string[]]>([
    ['viewDraftRoster', ['ADMIN', 'SCHEDULER']],
    ['publishPeriod', ['SCHEDULER']],
    ['reopenPeriod', ['ADMIN']],
    ['archivePeriod', ['ADMIN', 'SCHEDULER']],
    ['manageUsers', ['ADMIN']],
    ['approveSwap', ['SCHEDULER']],
    ['viewMySchedule', ['CREW']],
  ])('%s is allowed only for %j', (capability, allowed) => {
    for (const role of ROLES) expect(can(role, capability)).toBe(allowed.includes(role))
  })

  it('denies everything without a role', () => {
    for (const capability of Object.keys(CAPABILITIES) as Capability[]) {
      expect(can(null, capability)).toBe(false)
    }
  })

  it('recognises roles and has a label for each', () => {
    expect(isRole('CREW')).toBe(true)
    expect(isRole('PILOT')).toBe(false)
    for (const role of ROLES) {
      const [group, key] = ROLE_LABEL_KEYS[role].split('.') as [
        'roles',
        keyof typeof messagesId.roles,
      ]
      expect(messagesId[group][key]).toBeTruthy()
    }
  })
})
