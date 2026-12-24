import { describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useSessionStore } from '@/shared/session'
import { makeMe } from '@/test/factories'
import { createAppRouter, preloadRouteComponents } from './index'
import { routes } from './routes'

function flatten(records = routes): string[] {
  return records.flatMap((record) => [record.path, ...flatten(record.children ?? []).map((p) => p)])
}

describe('app router', () => {
  it('declares every route of the PRD map', () => {
    const names = routes
      .flatMap((r) => [r.name, ...(r.children ?? []).map((c) => c.name)])
      .filter(Boolean)
    expect(names).toEqual(
      expect.arrayContaining([
        'login',
        'forbidden',
        'not-found',
        'home',
        'roster',
        'periods',
        'period-roster',
        'period-violations',
        'period-solver',
        'me',
        'me-leave',
        'me-swaps',
        'leave',
        'swaps',
        'crew',
        'crew-detail',
        'flights',
        'reference',
        'users',
        'audit',
        'reports-workload',
        'notifications',
      ]),
    )
    expect(flatten()).toContain('reports/workload')
  })

  it('waits for the session, guards, and updates the title', async () => {
    setActivePinia(createPinia())
    const store = useSessionStore()
    let release!: () => void
    const titles: string[] = []
    const router = createAppRouter({
      store,
      sessionReady: new Promise((resolve) => (release = resolve)),
      history: createMemoryHistory(),
      setTitle: (key) => titles.push(key),
    })
    const navigation = router.push('/users')
    store.setTokens('t', makeMe({ role: 'ADMIN' }))
    release()
    await navigation
    expect(router.currentRoute.value.name).toBe('users')
    expect(titles.at(-1)).toBe('pages.users')

    await router.push('/does/not/exist')
    expect(router.currentRoute.value.name).toBe('unknown')
  })
})

describe('preloadRouteComponents', () => {
  it('calls lazy loaders of the target route and leaves plain components alone', () => {
    let loads = 0
    const Plain = { render: () => null }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/shell',
          component: Plain,
          children: [
            {
              path: 'lazy',
              component: () => {
                loads += 1
                return Promise.resolve(Plain)
              },
            },
          ],
        },
      ],
    })
    preloadRouteComponents(router.resolve('/shell/lazy'))
    expect(loads).toBe(1)
  })
})
