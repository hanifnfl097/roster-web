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

/** Tag pairings: daftar, detail, kandidat slot, serta buat, ubah leg, dan hapus. */
export interface PairingsApi {
  list(query?: PairingQuery): Promise<PairingPage>
  get(id: string): Promise<PairingDetail>
  candidates(id: string, position: Position): Promise<Candidate[]>
  create(body: PairingRequest): Promise<PairingResponse>
  replaceLegs(id: string, version: number, legs: LegRequest[]): Promise<PairingResponse>
  remove(id: string, version: number): Promise<void>
}
