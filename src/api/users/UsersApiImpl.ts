import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  CreateUserRequest,
  UpdateUserRequest,
  UserPage,
  UserQuery,
  UserResponse,
} from '../types'
import type { UsersApi } from './UsersApi'

export class UsersApiImpl implements UsersApi {
  constructor(private readonly client: ApiClient) {}

  list(query: UserQuery = {}): Promise<UserPage> {
    return call(() => this.client.GET('/api/v1/users', { params: { query } }))
  }

  get(id: string): Promise<UserResponse> {
    return call(() => this.client.GET('/api/v1/users/{id}', { params: { path: { id } } }))
  }

  create(body: CreateUserRequest): Promise<UserResponse> {
    return call(() => this.client.POST('/api/v1/users', { body }))
  }

  update(id: string, version: number, patch: UpdateUserRequest): Promise<UserResponse> {
    return call(() =>
      this.client.PATCH('/api/v1/users/{id}', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body: patch,
      }),
    )
  }
}
