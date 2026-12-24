import { describe, expect, it } from 'vitest'
import {
  addToDuty,
  buildLegs,
  canDeletePairing,
  dutiesFromLegs,
  legCount,
  moveToDuty,
  moveWithinDuty,
  removeLeg,
} from './legBuilder'

describe('legBuilder', () => {
  it('numbers duties from 1 and legs from 1 across the whole pairing', () => {
    expect(buildLegs([['a', 'b'], ['c']])).toEqual([
      { flightId: 'a', dutyNo: 1, legNo: 1 },
      { flightId: 'b', dutyNo: 1, legNo: 2 },
      { flightId: 'c', dutyNo: 2, legNo: 3 },
    ])
    expect(buildLegs([])).toEqual([])
  })

  it('drops empty duties so the numbering stays dense', () => {
    expect(buildLegs([['a'], [], ['b']]).map((l) => l.dutyNo)).toEqual([1, 2])
    expect(removeLeg([['a'], ['b']], 'a')).toEqual([['b']])
  })

  it('adds to an existing or a new duty and never adds a flight twice', () => {
    let duties = addToDuty([], 'a', 0)
    duties = addToDuty(duties, 'b', 0)
    duties = addToDuty(duties, 'c', duties.length)
    expect(duties).toEqual([['a', 'b'], ['c']])
    expect(addToDuty(duties, 'a', 1)).toEqual(duties)
    expect(legCount(duties)).toBe(3)
  })

  it('moves a leg between duties and within its duty', () => {
    const duties = [['a', 'b'], ['c']]
    expect(moveToDuty(duties, 'b', 1)).toEqual([['a'], ['c', 'b']])
    expect(moveToDuty(duties, 'a', 2)).toEqual([['b'], ['c'], ['a']])
    expect(moveToDuty(duties, 'c', 0)).toEqual([['a', 'b', 'c']])
    expect(moveWithinDuty(duties, 'b', -1)).toEqual([['b', 'a'], ['c']])
    expect(moveWithinDuty(duties, 'a', -1)).toEqual(duties)
    expect(moveWithinDuty(duties, 'c', 1)).toEqual(duties)
  })

  it('rebuilds duties from existing legs in duty then leg order', () => {
    expect(
      dutiesFromLegs([
        { flightId: 'c', dutyNo: 2, legNo: 3 },
        { flightId: 'b', dutyNo: 1, legNo: 2 },
        { flightId: 'a', dutyNo: 1, legNo: 1 },
      ]),
    ).toEqual([['a', 'b'], ['c']])
  })

  it('allows deleting a pairing only while no seat is filled', () => {
    expect(canDeletePairing(0)).toBe(true)
    expect(canDeletePairing(1)).toBe(false)
  })
})
