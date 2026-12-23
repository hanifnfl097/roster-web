import type { LoginRequest, MeResponse, TokenResponse } from '../types'

/** Tag auth: masuk, refresh token, keluar, profil. */
export interface AuthApi {
  login(body: LoginRequest): Promise<TokenResponse>
  refresh(refreshToken: string): Promise<TokenResponse>
  logout(refreshToken: string): Promise<void>
  me(): Promise<MeResponse>
}
