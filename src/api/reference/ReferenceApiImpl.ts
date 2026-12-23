import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  AircraftTypePage,
  AircraftTypeRequest,
  AircraftTypeResponse,
  AirportPage,
  AirportRequest,
  AirportResponse,
  ComplementItem,
  PageQuery,
} from '../types'
import type { ReferenceApi } from './ReferenceApi'

export class ReferenceApiImpl implements ReferenceApi {
  constructor(private readonly client: ApiClient) {}

  airports(query: PageQuery & { q?: string } = {}): Promise<AirportPage> {
    return call(() => this.client.GET('/api/v1/airports', { params: { query } }))
  }

  airport(id: string): Promise<AirportResponse> {
    return call(() => this.client.GET('/api/v1/airports/{id}', { params: { path: { id } } }))
  }

  createAirport(body: AirportRequest): Promise<AirportResponse> {
    return call(() => this.client.POST('/api/v1/airports', { body }))
  }

  updateAirport(id: string, version: number, body: AirportRequest): Promise<AirportResponse> {
    return call(() =>
      this.client.PUT('/api/v1/airports/{id}', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body,
      }),
    )
  }

  aircraftTypes(query: PageQuery = {}): Promise<AircraftTypePage> {
    return call(() => this.client.GET('/api/v1/aircraft-types', { params: { query } }))
  }

  aircraftType(id: string): Promise<AircraftTypeResponse> {
    return call(() => this.client.GET('/api/v1/aircraft-types/{id}', { params: { path: { id } } }))
  }

  createAircraftType(body: AircraftTypeRequest): Promise<AircraftTypeResponse> {
    return call(() => this.client.POST('/api/v1/aircraft-types', { body }))
  }

  updateAircraftType(
    id: string,
    version: number,
    body: AircraftTypeRequest,
  ): Promise<AircraftTypeResponse> {
    return call(() =>
      this.client.PUT('/api/v1/aircraft-types/{id}', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body,
      }),
    )
  }

  setComplements(
    id: string,
    version: number,
    complements: ComplementItem[],
  ): Promise<AircraftTypeResponse> {
    return call(() =>
      this.client.PUT('/api/v1/aircraft-types/{id}/complements', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body: complements,
      }),
    )
  }
}
