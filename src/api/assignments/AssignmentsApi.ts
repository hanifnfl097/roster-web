import type {
  AssignmentPage,
  AssignmentQuery,
  AssignmentRequest,
  AssignmentResponse,
  AssignmentUpdateRequest,
  ValidationResult,
} from '../types'

/** Tag assignments: daftar, dry-run, buat, ganti, dan hapus penugasan. */
export interface AssignmentsApi {
  list(query?: AssignmentQuery): Promise<AssignmentPage>
  validate(body: AssignmentRequest): Promise<ValidationResult>
  create(body: AssignmentRequest, idempotencyKey: string): Promise<AssignmentResponse>
  replace(id: string, version: number, body: AssignmentUpdateRequest): Promise<AssignmentResponse>
  remove(id: string, version: number, changeReason?: string): Promise<void>
}
