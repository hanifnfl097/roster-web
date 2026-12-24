import type { WorkloadReport } from '../types'

/** Tag reports: laporan beban kerja per kru untuk satu periode. */
export interface ReportsApi {
  workload(periodId: string): Promise<WorkloadReport>
}
