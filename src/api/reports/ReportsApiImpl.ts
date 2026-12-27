import type { ApiClient } from '../client'
import { call } from '../errors'
import type { WorkloadReport } from '../types'
import type { ReportsApi } from './ReportsApi'

export class ReportsApiImpl implements ReportsApi {
  constructor(private readonly client: ApiClient) {}

  workload(periodId: string): Promise<WorkloadReport> {
    return call(() =>
      this.client.GET('/api/v1/reports/workload', { params: { query: { periodId } } }),
    )
  }

  async rosterCsv(periodId: string): Promise<Blob> {
    const data = await call(() =>
      this.client.GET('/api/v1/reports/roster.csv', {
        params: { query: { periodId } },
        headers: { Accept: 'text/csv' },
        parseAs: 'blob',
      }),
    )
    return data as unknown as Blob
  }
}
