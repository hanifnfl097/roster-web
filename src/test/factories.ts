import type { MeResponse, TokenResponse } from '@/api/types'

let counter = 0

export function makeMe(overrides: Partial<MeResponse> = {}): MeResponse {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    username: 'scheduler1',
    role: 'SCHEDULER',
    crewMemberId: null,
    ...overrides,
  }
}

export function makeTokens(overrides: Partial<TokenResponse> = {}): TokenResponse {
  counter += 1
  return {
    accessToken: `access-${counter}`,
    refreshToken: `refresh-${counter}`,
    expiresInSeconds: 900,
    user: makeMe(),
    ...overrides,
  }
}
