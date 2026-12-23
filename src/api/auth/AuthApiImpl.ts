import type { ApiClient } from '../client'
import { call } from '../errors'
import type { LoginRequest, MeResponse, TokenResponse } from '../types'
import type { AuthApi } from './AuthApi'

export class AuthApiImpl implements AuthApi {
  constructor(private readonly client: ApiClient) {}

  login(body: LoginRequest): Promise<TokenResponse> {
    return call(() => this.client.POST('/api/v1/auth/login', { body }))
  }

  refresh(refreshToken: string): Promise<TokenResponse> {
    return call(() => this.client.POST('/api/v1/auth/refresh', { body: { refreshToken } }))
  }

  async logout(refreshToken: string): Promise<void> {
    await call(() => this.client.POST('/api/v1/auth/logout', { body: { refreshToken } }))
  }

  me(): Promise<MeResponse> {
    return call(() => this.client.GET('/api/v1/auth/me'))
  }
}
