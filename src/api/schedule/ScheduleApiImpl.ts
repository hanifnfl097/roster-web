import type { ApiClient } from '../client'
import { call } from '../errors'
import type { LimitsResponse, ScheduleQuery, ScheduleResponse } from '../types'
import type { ScheduleApi } from './ScheduleApi'

export class ScheduleApiImpl implements ScheduleApi {
  constructor(private readonly client: ApiClient) {}

  mySchedule(query: ScheduleQuery): Promise<ScheduleResponse> {
    return call(() => this.client.GET('/api/v1/me/schedule', { params: { query } }))
  }

  myLimits(asOf?: string): Promise<LimitsResponse> {
    return call(() =>
      this.client.GET('/api/v1/me/limits', { params: { query: asOf ? { asOf } : {} } }),
    )
  }

  async myCalendarFile(query: ScheduleQuery): Promise<Blob> {
    const data = await call(() =>
      this.client.GET('/api/v1/me/schedule.ics', {
        params: { query },
        headers: { Accept: 'text/calendar' },
        parseAs: 'blob',
      }),
    )
    return data as unknown as Blob
  }
}
