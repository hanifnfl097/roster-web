import type { FlightPage, FlightQuery } from '../types'

/** Tag flights (bagian baca untuk roster): penerbangan per periode. */
export interface FlightsApi {
  list(query?: FlightQuery): Promise<FlightPage>
}
