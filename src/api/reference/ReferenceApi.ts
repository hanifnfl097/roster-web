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

/** Tag reference: bandara dan tipe pesawat beserta komplemen. */
export interface ReferenceApi {
  airports(query?: PageQuery & { q?: string }): Promise<AirportPage>
  airport(id: string): Promise<AirportResponse>
  createAirport(body: AirportRequest): Promise<AirportResponse>
  updateAirport(id: string, version: number, body: AirportRequest): Promise<AirportResponse>
  aircraftTypes(query?: PageQuery): Promise<AircraftTypePage>
  aircraftType(id: string): Promise<AircraftTypeResponse>
  createAircraftType(body: AircraftTypeRequest): Promise<AircraftTypeResponse>
  updateAircraftType(
    id: string,
    version: number,
    body: AircraftTypeRequest,
  ): Promise<AircraftTypeResponse>
  setComplements(
    id: string,
    version: number,
    complements: ComplementItem[],
  ): Promise<AircraftTypeResponse>
}
