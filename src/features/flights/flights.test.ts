import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { FlightResponse } from '@/api/types'
import { mountWithApp } from '@/test/app'
import { clickBody, signedInApp, until } from '@/test/dom'
import { page, PERIOD_ID, uuid } from '@/test/factories'
import { bodyText, input } from '@/test/forms'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import FlightFormDialog from './components/FlightFormDialog.vue'

const FLIGHT: FlightResponse = {
  id: uuid(6001),
  periodId: PERIOD_ID,
  flightNo: 'AD101',
  aircraftTypeId: uuid(7001),
  originId: uuid(8001),
  destinationId: uuid(8002),
  schedDeparture: '2027-01-04T23:00:00Z',
  schedArrival: '2027-01-05T00:30:00Z',
  status: 'SCHEDULED',
  pairingId: null,
  version: 3,
}

function reference(): void {
  server.use(
    http.get(`${API}/api/v1/airports`, () =>
      HttpResponse.json(
        page([
          { id: uuid(8001), iataCode: 'CGK' },
          { id: uuid(8002), iataCode: 'SUB' },
        ]),
      ),
    ),
    http.get(`${API}/api/v1/aircraft-types`, () =>
      HttpResponse.json(page([{ id: uuid(7001), code: 'A320' }])),
    ),
  )
}

async function mountEdit() {
  reference()
  const app = await signedInApp('SCHEDULER')
  mountWithApp(FlightFormDialog, app, {
    props: { visible: true, periodId: PERIOD_ID, flight: FLIGHT },
  })
  await flushPromises()
}

describe('FlightFormDialog', () => {
  it('shows times in WIB and sends them back as UTC with If-Match', async () => {
    const seen: { ifMatch: string | null; body: Record<string, unknown> }[] = []
    server.use(
      http.put(`${API}/api/v1/flights/:id`, async ({ request }) => {
        seen.push({
          ifMatch: request.headers.get('If-Match'),
          body: (await request.json()) as Record<string, unknown>,
        })
        return HttpResponse.json(FLIGHT)
      }),
    )
    await mountEdit()
    // Pemilih tanggal menampilkan dd/mm/yyyy; nilai form tetap YYYY-MM-DD (lihat body PUT di bawah).
    expect(document.body.querySelector<HTMLInputElement>('#flight-dep-date')?.value).toBe(
      '05/01/2027',
    )
    expect(document.body.querySelector<HTMLInputElement>('#flight-dep-time')?.value).toBe('06:00')
    input('flight-dep-time', '06:30')
    await clickBody('Simpan')
    await until(() => seen.length === 1)
    expect(seen[0]?.ifMatch).toBe('"3"')
    expect(seen[0]?.body).toMatchObject({
      schedDeparture: '2027-01-04T23:30:00Z',
      schedArrival: '2027-01-05T00:30:00Z',
    })
  })

  it('maps an API issue on schedArrival to the arrival time field', async () => {
    server.use(
      http.put(`${API}/api/v1/flights/:id`, () =>
        errorResponse('VALIDATION_FAILED', 400, {
          details: [{ field: 'schedArrival', issue: 'Tiba harus setelah berangkat.' }],
        }),
      ),
    )
    await mountEdit()
    await clickBody('Simpan')
    await until(() => bodyText().includes('Tiba harus setelah berangkat.'))
    expect(document.body.querySelector('#flight-arr-time')?.getAttribute('aria-invalid')).toBe(
      'true',
    )
  })
})
