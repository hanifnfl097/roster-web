import type { Candidate, PairingDetail, PairingPage, PairingQuery, Position } from '../types'

/** Tag pairings (bagian baca untuk roster): daftar, detail, dan kandidat slot. */
export interface PairingsApi {
  list(query?: PairingQuery): Promise<PairingPage>
  get(id: string): Promise<PairingDetail>
  candidates(id: string, position: Position): Promise<Candidate[]>
}
