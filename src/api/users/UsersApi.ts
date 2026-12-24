import type {
  CreateUserRequest,
  UpdateUserRequest,
  UserPage,
  UserQuery,
  UserResponse,
} from '../types'

/** Tag users (khusus ADMIN). Kata sandi hanya dikirim, tidak pernah dibaca kembali. */
export interface UsersApi {
  list(query?: UserQuery): Promise<UserPage>
  get(id: string): Promise<UserResponse>
  create(body: CreateUserRequest): Promise<UserResponse>
  update(id: string, version: number, patch: UpdateUserRequest): Promise<UserResponse>
}
