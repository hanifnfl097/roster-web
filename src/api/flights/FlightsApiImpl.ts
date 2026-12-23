import type { ApiClient } from '../client'
import { call } from '../errors'
import type { FlightPage, FlightQuery } from '../types'
import type { FlightsApi } from './FlightsApi'

export class FlightsApiImpl implements FlightsApi {
  constructor(private readonly client: ApiClient) {}

  list(query: FlightQuery = {}): Promise<FlightPage> {
    return call(() => this.client.GET('/api/v1/flights', { params: { query } }))
  }
}
