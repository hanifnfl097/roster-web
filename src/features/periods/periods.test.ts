import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import PeriodPicker from '@/shared/components/PeriodPicker.vue'
import { mountWithApp } from '@/test/app'
import { clickBody, signedInApp, until } from '@/test/dom'
import { makePeriod, page, PERIOD_ID, uuid } from '@/test/factories'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import CreatePeriodDialog from './components/CreatePeriodDialog.vue'
import PeriodsView from './views/PeriodsView.vue'

const periods = [
  makePeriod({
    id: uuid(2),
    name: 'Februari 2027',
    startDate: '2027-02-01',
    endDate: '2027-02-28',
  }),
  makePeriod({ status: 'PUBLISHED' }),
]

function input(id: string, value: string): void {
  const el = document.body.querySelector<HTMLInputElement>(`#${id}`)
  if (!el) throw new Error(`#${id} tidak ada`)
  el.value = value
  el.dispatchEvent(new Event('input'))
  el.dispatchEvent(new Event('change'))
}

describe('PeriodsView', () => {
  it('lists periods newest first with a link to their roster', async () => {
    const queries: URLSearchParams[] = []
    server.use(
      http.get(`${API}/api/v1/roster-periods`, ({ request }) => {
        queries.push(new URL(request.url).searchParams)
        return HttpResponse.json(page(periods))
      }),
    )
    const app = await signedInApp('SCHEDULER')
    await app.router.push('/periods')
    const wrapper = mountWithApp(PeriodsView, app)
    await until(() => wrapper.text().includes('Februari 2027'))
    expect(queries[0]?.get('sort')).toBe('startDate,desc')
    expect(queries[0]?.get('size')).toBe('20')
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
    expect(rows[1]?.text()).toContain('Terbit')
    expect(rows[1]?.find('a').attributes('href')).toBe(`/periods/${PERIOD_ID}/roster`)
    expect(wrapper.find('table').attributes('aria-label')).toBe('Daftar periode roster')
    expect(wrapper.text()).toContain('Buat periode')
  })

  it('shows an empty state with the create action', async () => {
    const app = await signedInApp('SCHEDULER')
    await app.router.push('/periods')
    const wrapper = mountWithApp(PeriodsView, app)
    await until(() => wrapper.text().includes('Belum ada periode.'))
  })
})

describe('CreatePeriodDialog', () => {
  it('checks the dates on the client before sending', async () => {
    let calls = 0
    server.use(
      http.post(`${API}/api/v1/roster-periods`, () => {
        calls += 1
        return HttpResponse.json(makePeriod(), { status: 201 })
      }),
    )
    const app = await signedInApp('SCHEDULER')
    mountWithApp(CreatePeriodDialog, app, { props: { visible: true } })
    await flushPromises()
    input('period-name', 'Maret 2027')
    input('period-start', '2027-03-31')
    input('period-end', '2027-03-01')
    await clickBody('Buat')
    await until(() =>
      document.body.textContent?.includes('Tanggal selesai tidak boleh sebelum tanggal mulai.'),
    )
    expect(calls).toBe(0)
  })

  it('shows DUPLICATE_RESOURCE under the end date', async () => {
    server.use(
      http.post(`${API}/api/v1/roster-periods`, () =>
        errorResponse('DUPLICATE_RESOURCE', 409, {
          message: 'Rentang tumpang tindih dengan periode lain.',
        }),
      ),
    )
    const app = await signedInApp('SCHEDULER')
    mountWithApp(CreatePeriodDialog, app, { props: { visible: true } })
    await flushPromises()
    input('period-name', 'Januari 2027 B')
    input('period-start', '2027-01-15')
    input('period-end', '2027-02-15')
    await clickBody('Buat')
    await until(() => document.body.querySelector('#period-end-error'))
    expect(document.body.querySelector('#period-end-error')?.textContent).toContain(
      'Rentang tumpang tindih dengan periode lain.',
    )
  })

  it('creates the period and emits it', async () => {
    let body: unknown = null
    server.use(
      http.post(`${API}/api/v1/roster-periods`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(makePeriod({ id: uuid(3), name: 'Maret 2027' }), { status: 201 })
      }),
    )
    const app = await signedInApp('SCHEDULER')
    const wrapper = mountWithApp(CreatePeriodDialog, app, { props: { visible: true } })
    await flushPromises()
    input('period-name', '  Maret 2027 ')
    input('period-start', '2027-03-01')
    input('period-end', '2027-03-31')
    await clickBody('Buat')
    await until(() => wrapper.emitted('created'))
    expect(body).toEqual({ name: 'Maret 2027', startDate: '2027-03-01', endDate: '2027-03-31' })
    expect(wrapper.emitted('created')?.[0]?.[0]).toMatchObject({ id: uuid(3) })
  })
})

describe('PeriodPicker', () => {
  it('shows the period of the current route', async () => {
    server.use(http.get(`${API}/api/v1/roster-periods`, () => HttpResponse.json(page(periods))))
    const app = await signedInApp('SCHEDULER')
    server.use(
      http.get(`${API}/api/v1/roster-periods/${PERIOD_ID}`, () => HttpResponse.json(makePeriod())),
    )
    await app.router.push(`/periods/${PERIOD_ID}/violations`)
    const wrapper = mountWithApp(PeriodPicker, app)
    await until(() => wrapper.text().includes('Januari 2027'))
    expect(wrapper.find('[aria-label="Periode"]').exists()).toBe(true)
  })
})
