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
}
