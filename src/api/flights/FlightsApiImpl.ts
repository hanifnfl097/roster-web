import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  FlightPage,
  FlightQuery,
  FlightRequest,
  FlightResponse,
  FlightUpdateRequest,
} from '../types'
import type { FlightsApi } from './FlightsApi'

export class FlightsApiImpl implements FlightsApi {
  constructor(private readonly client: ApiClient) {}

  list(query: FlightQuery = {}): Promise<FlightPage> {
    return call(() => this.client.GET('/api/v1/flights', { params: { query } }))
  }

  get(id: string): Promise<FlightResponse> {
    return call(() => this.client.GET('/api/v1/flights/{id}', { params: { path: { id } } }))
  }

  create(body: FlightRequest): Promise<FlightResponse> {
    return call(() => this.client.POST('/api/v1/flights', { body }))
  }

  update(id: string, version: number, body: FlightUpdateRequest): Promise<FlightResponse> {
    return call(() =>
      this.client.PUT('/api/v1/flights/{id}', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body,
      }),
    )
  }

  async remove(id: string, version: number): Promise<void> {
    await call(() =>
      this.client.DELETE('/api/v1/flights/{id}', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
      }),
    )
  }
}
