import { describe, expect, it } from 'vitest'
import { shortPairingCode } from './pairingCode'

describe('shortPairingCode', () => {
  it('drops the period prefix', () => {
    expect(shortPairingCode('P2701-014')).toBe('014')
    expect(shortPairingCode('P2701-T1-6')).toBe('T1-6')
    expect(shortPairingCode('X')).toBe('X')
    expect(shortPairingCode('X-')).toBe('X-')
  })
})
