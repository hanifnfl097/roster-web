import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  Candidate,
  LegRequest,
  PairingDetail,
  PairingPage,
  PairingQuery,
  PairingRequest,
  PairingResponse,
  Position,
} from '../types'
import type { PairingsApi } from './PairingsApi'

export class PairingsApiImpl implements PairingsApi {
  constructor(private readonly client: ApiClient) {}

  list(query: PairingQuery = {}): Promise<PairingPage> {
    return call(() => this.client.GET('/api/v1/pairings', { params: { query } }))
  }

  get(id: string): Promise<PairingDetail> {
    return call(() => this.client.GET('/api/v1/pairings/{id}', { params: { path: { id } } }))
  }

  candidates(id: string, position: Position, slotNo?: number): Promise<Candidate[]> {
    return call(() =>
      this.client.GET('/api/v1/pairings/{id}/candidates', {
        params: { path: { id }, query: { position, slotNo } },
      }),
    )
  }

  create(body: PairingRequest): Promise<PairingResponse> {
    return call(() => this.client.POST('/api/v1/pairings', { body }))
  }

  replaceLegs(id: string, version: number, legs: LegRequest[]): Promise<PairingResponse> {
    return call(() =>
      this.client.PUT('/api/v1/pairings/{id}/legs', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body: { legs },
      }),
    )
  }

  async remove(id: string, version: number): Promise<void> {
    await call(() =>
      this.client.DELETE('/api/v1/pairings/{id}', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
      }),
    )
  }
}
