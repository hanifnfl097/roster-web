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

/** Tag crew-members: kru beserta kualifikasi, kredensial, absensi, jadwal, dan batas jam. */
export interface CrewApi {
  list(query?: CrewQuery): Promise<CrewPage>
  get(id: string): Promise<CrewMemberResponse>
  create(body: CrewMemberRequest): Promise<CrewMemberResponse>
  update(id: string, version: number, body: CrewMemberRequest): Promise<CrewMemberResponse>
  qualifications(crewId: string): Promise<QualificationResponse[]>
  addQualification(crewId: string, body: QualificationRequest): Promise<QualificationResponse>
  removeQualification(crewId: string, qualificationId: string, version: number): Promise<void>
  credentials(crewId: string): Promise<CredentialResponse[]>
  addCredential(crewId: string, body: CredentialRequest): Promise<CredentialResponse>
  updateCredential(
    crewId: string,
    credentialId: string,
    version: number,
    body: CredentialRequest,
  ): Promise<CredentialResponse>
  absences(crewId: string, range?: { from?: string; to?: string }): Promise<AbsenceResponse[]>
  addAbsence(crewId: string, body: AbsenceRequest): Promise<AbsenceResponse>
  removeAbsence(crewId: string, absenceId: string, version: number): Promise<void>
  schedule(crewId: string, range: { from: string; to: string }): Promise<ScheduleResponse>
  limits(crewId: string, asOf?: string): Promise<LimitsResponse>
}
