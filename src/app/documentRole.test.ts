import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { effectScope } from 'vue'
import { signedInApp } from '@/test/dom'
import { syncDocumentRole } from './documentRole'

const scopes: ReturnType<typeof effectScope>[] = []

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop())
  delete document.documentElement.dataset.role
})

describe('syncDocumentRole (ADR 0002 butir 68)', () => {
  it('marks <html> with the signed-in role so crew text can be 16 px', async () => {
    for (const [role, expected] of [
      ['CREW', 'crew'],
      ['SCHEDULER', 'scheduler'],
      ['ADMIN', 'admin'],
    ] as const) {
      const app = await signedInApp(role)
      const scope = effectScope()
      scopes.push(scope)
      scope.run(() => syncDocumentRole(app.store))
      await flushPromises()
      expect(document.documentElement.dataset.role).toBe(expected)
      scope.stop()
    }
  })

  it('removes the mark after logout', async () => {
    const app = await signedInApp('CREW')
    const scope = effectScope()
    scopes.push(scope)
    scope.run(() => syncDocumentRole(app.store))
    await flushPromises()
    expect(document.documentElement.dataset.role).toBe('crew')

    await app.session.logout()
    await flushPromises()
    expect(document.documentElement.hasAttribute('data-role')).toBe(false)
  })
})
