/**
 * Alias tipe kontrak. Komponen mengimpor alias ini, tidak mengimpor generated/ langsung.
 */
import type { components } from './generated/schema'

type Schemas = components['schemas']

export type Role = NonNullable<Schemas['MeResponse']['role']>
export type MeResponse = Schemas['MeResponse']
export type LoginRequest = Schemas['LoginRequest']
export type TokenResponse = Schemas['TokenResponse']

export type AirportResponse = Schemas['AirportResponse']
export type AirportRequest = Schemas['AirportRequest']
export type AirportPage = Schemas['PageResponseAirportResponse']
export type AircraftTypeResponse = Schemas['AircraftTypeResponse']
export type AircraftTypeRequest = Schemas['AircraftTypeRequest']
export type AircraftTypePage = Schemas['PageResponseAircraftTypeResponse']
export type ComplementItem = Schemas['ComplementItem']

export type PageInfo = Schemas['PageInfo']
export type Violation = Schemas['Violation']

/** Paging standar kontrak: ?page=&size=&sort= (size maksimal 200). */
export interface PageQuery {
  page?: number
  size?: number
  sort?: string
}
