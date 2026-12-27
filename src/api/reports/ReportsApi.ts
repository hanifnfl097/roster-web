import type { WorkloadReport } from '../types'

/** Tag reports: laporan beban kerja per kru dan ekspor CSV roster untuk satu periode. */
export interface ReportsApi {
  workload(periodId: string): Promise<WorkloadReport>
  /** Berkas text/csv sebagai Blob; isinya tidak diurai di klien. */
  rosterCsv(periodId: string): Promise<Blob>
}
