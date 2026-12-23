import type { AbsenceResponse, CrewPage, CrewQuery } from '../types'

/** Tag crew-members (bagian baca untuk roster): daftar kru dan absensi per kru. */
export interface CrewApi {
  list(query?: CrewQuery): Promise<CrewPage>
  absences(crewId: string, range?: { from?: string; to?: string }): Promise<AbsenceResponse[]>
}
