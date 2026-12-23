import type { ApiClient } from '../client'
import { call } from '../errors'
import type { Candidate, PairingDetail, PairingPage, PairingQuery, Position } from '../types'
import type { PairingsApi } from './PairingsApi'

export class PairingsApiImpl implements PairingsApi {
  constructor(private readonly client: ApiClient) {}

  list(query: PairingQuery = {}): Promise<PairingPage> {
    return call(() => this.client.GET('/api/v1/pairings', { params: { query } }))
  }

  get(id: string): Promise<PairingDetail> {
    return call(() => this.client.GET('/api/v1/pairings/{id}', { params: { path: { id } } }))
  }

  candidates(id: string, position: Position): Promise<Candidate[]> {
    return call(() =>
      this.client.GET('/api/v1/pairings/{id}/candidates', {
        params: { path: { id }, query: { position } },
      }),
    )
  }
}
