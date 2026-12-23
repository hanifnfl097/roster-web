import { describe, expect, it } from 'vitest'
import { setClockForTests, now } from './clock'
import { ifMatch, versionFromEtag } from './etag'
import { afterLoginTarget, homeRouteFor } from './homeRoute'
import { isUuid } from './uuid'

describe('etag', () => {
  it('quotes the version for If-Match and reads ETag headers', () => {
    expect(ifMatch(4)).toBe('"4"')
    expect(versionFromEtag('"7"')).toBe(7)
    expect(versionFromEtag('W/"12"')).toBe(12)
    expect(versionFromEtag('abc')).toBeNull()
    expect(versionFromEtag(null)).toBeNull()
  })
})

describe('homeRoute', () => {
  it('sends crew to /me and staff to /roster', () => {
    expect(homeRouteFor('CREW')).toEqual({ name: 'me' })
    expect(homeRouteFor('SCHEDULER')).toEqual({ name: 'roster' })
    expect(homeRouteFor('ADMIN')).toEqual({ name: 'roster' })
  })

  it('honours only a safe redirect', () => {
    expect(afterLoginTarget('/crew', 'ADMIN')).toBe('/crew')
    expect(afterLoginTarget('//evil.example', 'CREW')).toEqual({ name: 'me' })
    expect(afterLoginTarget(undefined, 'SCHEDULER')).toEqual({ name: 'roster' })
  })
})

describe('uuid and clock', () => {
  it('accepts only UUIDs', () => {
    expect(isUuid('3f2a1c9e-8b7d-4e6f-9a1b-2c3d4e5f6a7b')).toBe(true)
    expect(isUuid('P2701-014')).toBe(false)
    expect(isUuid(undefined)).toBe(false)
  })

  it('can be replaced in tests', () => {
    const fixed = new Date('2027-02-01T00:00:00Z')
    setClockForTests(() => fixed)
    expect(now()).toBe(fixed)
    setClockForTests(null)
    expect(now()).not.toBe(fixed)
  })
})
