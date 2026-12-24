import { ifMatch } from '@/shared/util/etag'
import type { ApiClient } from '../client'
import { call } from '../errors'
import type {
  AbsenceRequest,
  AbsenceResponse,
  CredentialRequest,
  CredentialResponse,
  CrewMemberRequest,
  CrewMemberResponse,
  CrewPage,
  CrewQuery,
  LimitsResponse,
  QualificationRequest,
  QualificationResponse,
  ScheduleResponse,
} from '../types'
import type { CrewApi } from './CrewApi'

export class CrewApiImpl implements CrewApi {
  constructor(private readonly client: ApiClient) {}

  list(query: CrewQuery = {}): Promise<CrewPage> {
    return call(() => this.client.GET('/api/v1/crew-members', { params: { query } }))
  }

  get(id: string): Promise<CrewMemberResponse> {
    return call(() => this.client.GET('/api/v1/crew-members/{id}', { params: { path: { id } } }))
  }

  create(body: CrewMemberRequest): Promise<CrewMemberResponse> {
    return call(() => this.client.POST('/api/v1/crew-members', { body }))
  }

  update(id: string, version: number, body: CrewMemberRequest): Promise<CrewMemberResponse> {
    return call(() =>
      this.client.PUT('/api/v1/crew-members/{id}', {
        params: { path: { id }, header: { 'If-Match': ifMatch(version) } },
        body,
      }),
    )
  }

  qualifications(crewId: string): Promise<QualificationResponse[]> {
    return call(() =>
      this.client.GET('/api/v1/crew-members/{id}/qualifications', {
        params: { path: { id: crewId } },
      }),
    )
  }

  addQualification(crewId: string, body: QualificationRequest): Promise<QualificationResponse> {
    return call(() =>
      this.client.POST('/api/v1/crew-members/{id}/qualifications', {
        params: { path: { id: crewId } },
        body,
      }),
    )
  }

  async removeQualification(
    crewId: string,
    qualificationId: string,
    version: number,
  ): Promise<void> {
    await call(() =>
      this.client.DELETE('/api/v1/crew-members/{id}/qualifications/{qualificationId}', {
        params: {
          path: { id: crewId, qualificationId },
          header: { 'If-Match': ifMatch(version) },
        },
      }),
    )
  }

  credentials(crewId: string): Promise<CredentialResponse[]> {
    return call(() =>
      this.client.GET('/api/v1/crew-members/{id}/credentials', {
        params: { path: { id: crewId } },
      }),
    )
  }

  addCredential(crewId: string, body: CredentialRequest): Promise<CredentialResponse> {
    return call(() =>
      this.client.POST('/api/v1/crew-members/{id}/credentials', {
        params: { path: { id: crewId } },
        body,
      }),
    )
  }

  updateCredential(
    crewId: string,
    credentialId: string,
    version: number,
    body: CredentialRequest,
  ): Promise<CredentialResponse> {
    return call(() =>
      this.client.PUT('/api/v1/crew-members/{id}/credentials/{credentialId}', {
        params: {
          path: { id: crewId, credentialId },
          header: { 'If-Match': ifMatch(version) },
        },
        body,
      }),
    )
  }

  absences(crewId: string, range: { from?: string; to?: string } = {}): Promise<AbsenceResponse[]> {
    return call(() =>
      this.client.GET('/api/v1/crew-members/{id}/absences', {
        params: { path: { id: crewId }, query: range },
      }),
    )
  }

  addAbsence(crewId: string, body: AbsenceRequest): Promise<AbsenceResponse> {
    return call(() =>
      this.client.POST('/api/v1/crew-members/{id}/absences', {
        params: { path: { id: crewId } },
        body,
      }),
    )
  }

  async removeAbsence(crewId: string, absenceId: string, version: number): Promise<void> {
    await call(() =>
      this.client.DELETE('/api/v1/crew-members/{id}/absences/{absenceId}', {
        params: { path: { id: crewId, absenceId }, header: { 'If-Match': ifMatch(version) } },
      }),
    )
  }

  schedule(crewId: string, range: { from: string; to: string }): Promise<ScheduleResponse> {
    return call(() =>
      this.client.GET('/api/v1/crew-members/{id}/schedule', {
        params: { path: { id: crewId }, query: range },
      }),
    )
  }

  limits(crewId: string, asOf?: string): Promise<LimitsResponse> {
    return call(() =>
      this.client.GET('/api/v1/crew-members/{id}/limits', {
        params: { path: { id: crewId }, query: asOf ? { asOf } : {} },
      }),
    )
  }
}
