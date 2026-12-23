import { describe, expect, it } from 'vitest'
import type { RouteMeta } from 'vue-router'
import { decideNavigation } from './guards'

const UUID = '3f2a1c9e-8b7d-4e6f-9a1b-2c3d4e5f6a7b'

function target(
  name: string,
  meta: Partial<RouteMeta> = {},
  params: Record<string, string> = {},
  fullPath = '/x',
  query: Record<string, string> = {},
) {
  return { name, meta: { titleKey: 't', ...meta }, params, fullPath, query }
}

const anonymous = { isAuthenticated: false, role: null }
const scheduler = { isAuthenticated: true, role: 'SCHEDULER' as const }
const crew = { isAuthenticated: true, role: 'CREW' as const }

describe('decideNavigation', () => {
  it('sends anonymous users to login with the requested path', () => {
    expect(
      decideNavigation(target('users', { roles: ['ADMIN'] }, {}, '/users?x=1'), anonymous),
    ).toEqual({
      name: 'login',
      query: { redirect: '/users?x=1' },
    })
  })

  it('lets anyone open public pages', () => {
    expect(decideNavigation(target('not-found', { public: true }), anonymous)).toBe(true)
    expect(decideNavigation(target('login', { public: true }), anonymous)).toBe(true)
  })

  it('redirects a signed-in user away from login, honouring only safe redirects', () => {
    expect(decideNavigation(target('login', { public: true }), crew)).toEqual({ name: 'me' })
    expect(
      decideNavigation(
        target('login', { public: true }, {}, '/login', { redirect: '/crew' }),
        scheduler,
      ),
    ).toBe('/crew')
    expect(
      decideNavigation(
        target('login', { public: true }, {}, '/login', { redirect: '//evil.example' }),
        scheduler,
      ),
    ).toEqual({ name: 'roster' })
  })

  it('resolves home by role', () => {
    expect(decideNavigation(target('home'), scheduler)).toEqual({ name: 'roster' })
    expect(decideNavigation(target('home'), crew)).toEqual({ name: 'me' })
  })

  it('shows forbidden for the wrong role', () => {
    expect(decideNavigation(target('users', { roles: ['ADMIN'] }), scheduler)).toEqual({
      name: 'forbidden',
    })
    expect(decideNavigation(target('roster', { roles: ['SCHEDULER', 'ADMIN'] }), crew)).toEqual({
      name: 'forbidden',
    })
    expect(decideNavigation(target('me', { roles: ['CREW'] }), crew)).toBe(true)
  })

  it('shows not found for path ids that are not UUIDs', () => {
    const roles = ['SCHEDULER' as const]
    expect(
      decideNavigation(target('period-roster', { roles }, { periodId: 'abc' }), scheduler),
    ).toEqual({
      name: 'not-found',
    })
    expect(
      decideNavigation(target('period-roster', { roles }, { periodId: UUID }), scheduler),
    ).toBe(true)
  })
})
