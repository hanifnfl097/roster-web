import type {
  FlightPage,
  FlightQuery,
  FlightRequest,
  FlightResponse,
  FlightUpdateRequest,
} from '../types'

/** Tag flights: penerbangan per periode (tulis hanya pada periode DRAFT). */
export interface FlightsApi {
  list(query?: FlightQuery): Promise<FlightPage>
  get(id: string): Promise<FlightResponse>
  create(body: FlightRequest): Promise<FlightResponse>
  update(id: string, version: number, body: FlightUpdateRequest): Promise<FlightResponse>
  remove(id: string, version: number): Promise<void>
}
