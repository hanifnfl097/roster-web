import { describe, expect, it } from 'vitest'
import { featureFlags, type FeatureFlags } from './featureFlags'
import { MENU_BY_ROLE, menuFor } from './navigation'

const allOn = Object.fromEntries(
  Object.keys(featureFlags).map((key) => [key, true]),
) as unknown as FeatureFlags

describe('menuFor', () => {
  it('follows the PRD order per role', () => {
    expect(menuFor('SCHEDULER', allOn).map((m) => m.labelKey)).toEqual([
      'nav.roster',
      'nav.periods',
      'nav.leave',
      'nav.swaps',
      'nav.crew',
      'nav.flights',
      'nav.reference',
      'nav.audit',
      'nav.reports',
    ])
    expect(menuFor('ADMIN', allOn).map((m) => m.labelKey)).toEqual([
      'nav.roster',
      'nav.periods',
      'nav.crew',
      'nav.flights',
      'nav.reference',
      'nav.users',
      'nav.audit',
      'nav.reports',
    ])
    expect(menuFor('CREW', allOn).map((m) => m.routeName)).toEqual(['me', 'me-leave', 'me-swaps'])
  })

  it('hides unfinished features and returns nothing without a role', () => {
    expect(
      menuFor('SCHEDULER', { ...allOn, leave: false, swaps: false }).map((m) => m.routeName),
    ).not.toContain('leave')
    expect(menuFor(null, allOn)).toEqual([])
    // FM2: hanya Jadwal saya yang sudah jadi; cuti dan tukar jadwal menyusul di FM3.
    expect(menuFor('CREW', featureFlags).map((m) => m.routeName)).toEqual(['me'])
  })

  it('never offers user management to the scheduler', () => {
    expect(MENU_BY_ROLE.SCHEDULER.some((m) => m.routeName === 'users')).toBe(false)
  })
})
