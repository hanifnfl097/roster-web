import type { ApiClient } from '../client'
import { call } from '../errors'
import type { AbsenceResponse, CrewPage, CrewQuery } from '../types'
import type { CrewApi } from './CrewApi'

export class CrewApiImpl implements CrewApi {
  constructor(private readonly client: ApiClient) {}

  list(query: CrewQuery = {}): Promise<CrewPage> {
    return call(() => this.client.GET('/api/v1/crew-members', { params: { query } }))
  }

  absences(crewId: string, range: { from?: string; to?: string } = {}): Promise<AbsenceResponse[]> {
    return call(() =>
      this.client.GET('/api/v1/crew-members/{id}/absences', {
        params: { path: { id: crewId }, query: range },
      }),
    )
  }
}
