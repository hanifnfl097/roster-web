import { describe, expect, it } from 'vitest'
import { safeRedirect } from './redirect'

describe('safeRedirect', () => {
  it.each(['/roster', '/periods/abc/roster?view=board&date=2027-02-01', '/me#agenda'])(
    'keeps internal path %s',
    (value) => {
      expect(safeRedirect(value)).toBe(value)
    },
  )

  it.each([
    '//evil.example',
    'https://evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    '/javascript:alert(1)',
    'roster',
    '',
    '/login',
    '/login?redirect=/x',
    '/roster\n',
    42,
    null,
    undefined,
  ])('rejects %s', (value) => {
    expect(safeRedirect(value)).toBeNull()
  })
})
