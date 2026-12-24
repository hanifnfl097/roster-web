import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { page, uuid } from '@/test/factories'
import { createApiClient } from './client'
import { ApiError } from './errors'
import { NotificationsApiImpl } from './notifications/NotificationsApiImpl'
import { ScheduleApiImpl } from './schedule/ScheduleApiImpl'
import { expectDefined } from '@/test/expectDefined'

const client = createApiClient({
  baseUrl: API,
  getAccessToken: () => 't',
  refreshSession: async () => false,
})
const schedule = new ScheduleApiImpl(client)
const notifications = new NotificationsApiImpl(client)

describe('ScheduleApiImpl', () => {
  it('asks for the schedule of a date range', async () => {
    const urls: URL[] = []
    server.use(
      http.get(`${API}/api/v1/me/schedule`, ({ request }) => {
        urls.push(new URL(request.url))
        return HttpResponse.json({ from: '2027-02-01', to: '2027-02-28', items: [], absences: [] })
      }),
    )
    const result = await schedule.mySchedule({ from: '2027-02-01', to: '2027-02-28' })
    expect(result.from).toBe('2027-02-01')
    expect(expectDefined(urls[0]).searchParams.get('from')).toBe('2027-02-01')
    expect(expectDefined(urls[0]).searchParams.get('to')).toBe('2027-02-28')
  })

  it('sends asOf only when given', async () => {
    const seen: (string | null)[] = []
    server.use(
      http.get(`${API}/api/v1/me/limits`, ({ request }) => {
        seen.push(new URL(request.url).searchParams.get('asOf'))
        return HttpResponse.json({ applicable: true, limits: [] })
      }),
    )
    await schedule.myLimits('2027-02-14')
    await schedule.myLimits()
    expect(seen).toEqual(['2027-02-14', null])
  })

  it('downloads the iCal file as a blob with the bearer header', async () => {
    let accept: string | null = null
    let auth: string | null = null
    server.use(
      http.get(`${API}/api/v1/me/schedule.ics`, ({ request }) => {
        accept = request.headers.get('Accept')
        auth = request.headers.get('Authorization')
        return new HttpResponse('BEGIN:VCALENDAR', { headers: { 'Content-Type': 'text/calendar' } })
      }),
    )
    const blob = await schedule.myCalendarFile({ from: '2027-02-01', to: '2027-02-28' })
    expect(await blob.text()).toBe('BEGIN:VCALENDAR')
    expect(accept).toBe('text/calendar')
    expect(auth).toBe('Bearer t')
  })

  it('turns a 404 for an unlinked account into an ApiError', async () => {
    server.use(
      http.get(`${API}/api/v1/me/schedule`, () =>
        HttpResponse.json({ code: 'NOT_FOUND', message: 'x' }, { status: 404 }),
      ),
    )
    await expect(
      schedule.mySchedule({ from: '2027-02-01', to: '2027-02-28' }),
    ).rejects.toBeInstanceOf(ApiError)
  })
})

describe('NotificationsApiImpl', () => {
  it('lists, marks one and marks all as read', async () => {
    const seen: string[] = []
    server.use(
      http.get(`${API}/api/v1/notifications`, ({ request }) => {
        seen.push(`GET ${new URL(request.url).search}`)
        return HttpResponse.json(page([]))
      }),
      http.post(`${API}/api/v1/notifications/:id/read`, ({ params }) => {
        seen.push(`POST read ${String(params.id)}`)
        return new HttpResponse(null, { status: 204 })
      }),
      http.post(`${API}/api/v1/notifications/read-all`, () => {
        seen.push('POST read-all')
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await notifications.list({ unread: true, size: 1 })
    await notifications.markRead(uuid(5))
    await notifications.markAllRead()
    expect(seen).toEqual(['GET ?unread=true&size=1', `POST read ${uuid(5)}`, 'POST read-all'])
  })
})
