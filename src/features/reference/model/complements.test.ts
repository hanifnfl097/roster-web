import { describe, expect, it } from 'vitest'
import { complementProblem, toComplements, toRows } from './complements'

describe('complements', () => {
  it('reports the first problem of the rows', () => {
    expect(complementProblem([])).toBe('empty')
    expect(complementProblem([{ position: null, requiredCount: 1 }])).toBe('missingPosition')
    expect(complementProblem([{ position: 'CAPTAIN', requiredCount: 0 }])).toBe('invalidCount')
    expect(complementProblem([{ position: 'CAPTAIN', requiredCount: 1.5 }])).toBe('invalidCount')
    expect(
      complementProblem([
        { position: 'CAPTAIN', requiredCount: 1 },
        { position: 'CAPTAIN', requiredCount: 2 },
      ]),
    ).toBe('duplicatePosition')
    expect(complementProblem([{ position: 'PURSER', requiredCount: 1 }])).toBeNull()
  })

  it('sends the whole complement in position order and round-trips rows', () => {
    const items = toComplements([
      { position: 'FLIGHT_ATTENDANT', requiredCount: 3 },
      { position: 'CAPTAIN', requiredCount: 1 },
    ])
    expect(items).toEqual([
      { position: 'CAPTAIN', requiredCount: 1 },
      { position: 'FLIGHT_ATTENDANT', requiredCount: 3 },
    ])
    expect(toComplements(toRows(items))).toEqual(items)
  })
})
