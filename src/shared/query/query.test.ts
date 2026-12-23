import { QueryClient } from '@tanstack/vue-query'
import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { ApiError } from '@/api/errors'
import { fetchAllPages } from './fetchAllPages'
import { INVALIDATION, invalidateAfter } from './invalidation'
import { queryKeys } from './keys'
import { useIdempotencyKey } from './useIdempotencyKey'
import { usePolling, type VisibilityLike } from './usePolling'

function keys() {
  let n = 0
  return () => `key-${++n}`
}

describe('useIdempotencyKey', () => {
  it('reuses the key for the same input after a network or server error', () => {
    const key = useIdempotencyKey(keys())
    const first = key.keyFor({ crew: 'a' })
    key.settle(ApiError.network(new Error('offline')))
    expect(key.keyFor({ crew: 'a' })).toBe(first)
    key.settle(new ApiError({ status: 503, code: 'INTERNAL_ERROR', message: '' }))
    expect(key.keyFor({ crew: 'a' })).toBe(first)
  })

  it('changes the key when the input changes, after success, after 4xx and on reset', () => {
    const key = useIdempotencyKey(keys())
    const first = key.keyFor({ crew: 'a' })
    const second = key.keyFor({ crew: 'b' })
    expect(second).not.toBe(first)
    key.settle()
    const third = key.keyFor({ crew: 'b' })
    expect(third).not.toBe(second)
    key.settle(new ApiError({ status: 422, code: 'ASSIGNMENT_REJECTED', message: '' }))
    const fourth = key.keyFor({ crew: 'b' })
    expect(fourth).not.toBe(third)
    key.reset()
    expect(key.keyFor({ crew: 'b' })).not.toBe(fourth)
  })

  it('uses crypto.randomUUID by default (under 80 characters)', () => {
    const key = useIdempotencyKey().keyFor(null)
    expect(key).toMatch(/^[0-9a-f-]{36}$/)
  })
})

describe('invalidateAfter', () => {
  it('invalidates every prefix in the table for the mutation', async () => {
    const client = new QueryClient()
    const spy = vi.spyOn(client, 'invalidateQueries')
    await invalidateAfter(client, 'assignmentChanged')
    expect(
      spy.mock.calls.map(
        ([filters]) => (typeof filters === 'function' ? filters() : filters)?.queryKey,
      ),
    ).toEqual(INVALIDATION.assignmentChanged.map((k) => [...k]))
  })

  it('uses prefixes that match the query keys of the roster', () => {
    const prefixes = Object.values(INVALIDATION).flatMap((list) => list.map((k) => k[0]))
    const used = [
      queryKeys.periods()[0],
      queryKeys.period('x')[0],
      queryKeys.periodSummary('x')[0],
      queryKeys.violations('x')[0],
      queryKeys.pairings('x')[0],
      queryKeys.pairing('x')[0],
      queryKeys.candidates('x', 'CAPTAIN')[0],
      queryKeys.assignments('x')[0],
      queryKeys.absences('x')[0],
      queryKeys.audit()[0],
    ]
    for (const key of used) expect(prefixes).toContain(key)
    expect(queryKeys.crew()[0]).toBe('crew')
    expect(queryKeys.flights('x')[0]).toBe('flights')
    expect(queryKeys.airports()[0]).toBe('airports')
    expect(queryKeys.aircraftTypes()[0]).toBe('aircraft-types')
  })
})

describe('fetchAllPages', () => {
  it('follows totalPages with the maximum page size', async () => {
    const load = vi.fn(async (page: number, size: number) => ({
      content: [`${page}:${size}`],
      page: { number: page, size, totalElements: 3, totalPages: 3 },
    }))
    expect(await fetchAllPages(load)).toEqual(['0:200', '1:200', '2:200'])
  })

  it('stops after one page when paging data is missing and respects maxPages', async () => {
    expect(await fetchAllPages(async () => ({}))).toEqual([])
    const endless = async (page: number) => ({
      content: [page],
      page: { totalPages: 99 },
    })
    expect(await fetchAllPages(endless, 2)).toEqual([0, 1])
  })
})

describe('usePolling', () => {
  function fakeVisibility(initial: boolean) {
    let visible = initial
    let listener: () => void = () => undefined
    const source: VisibilityLike = {
      isVisible: () => visible,
      onChange: (l) => {
        listener = l
        return () => {
          listener = () => undefined
        }
      },
    }
    return {
      source,
      set(value: boolean) {
        visible = value
        listener()
      },
    }
  }

  it('runs on an interval only while the tab is visible and stops with its scope', () => {
    vi.useFakeTimers()
    const task = vi.fn()
    const visibility = fakeVisibility(true)
    const scope = effectScope()
    scope.run(() => usePolling(task, 1000, visibility.source))
    vi.advanceTimersByTime(2000)
    expect(task).toHaveBeenCalledTimes(2)
    visibility.set(false)
    vi.advanceTimersByTime(5000)
    expect(task).toHaveBeenCalledTimes(2)
    visibility.set(true)
    expect(task).toHaveBeenCalledTimes(3)
    scope.stop()
    vi.advanceTimersByTime(5000)
    expect(task).toHaveBeenCalledTimes(3)
    vi.useRealTimers()
  })

  it('does not start while hidden', () => {
    vi.useFakeTimers()
    const task = vi.fn()
    const scope = effectScope()
    scope.run(() => usePolling(task, 1000, fakeVisibility(false).source))
    vi.advanceTimersByTime(3000)
    expect(task).not.toHaveBeenCalled()
    scope.stop()
    vi.useRealTimers()
  })
})
