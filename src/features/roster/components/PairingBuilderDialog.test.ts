import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@/test/app'
import { bodyButton, clickBody, signedInApp, until } from '@/test/dom'
import { makePairingDetail, page, PERIOD_ID, uuid } from '@/test/factories'
import { bodyText } from '@/test/forms'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import PairingBuilderDialog from './PairingBuilderDialog.vue'

const FREE = {
  id: uuid(6002),
  periodId: PERIOD_ID,
  flightNo: 'AD102',
  aircraftTypeId: uuid(7001),
  originId: uuid(8002),
  destinationId: uuid(8001),
  schedDeparture: '2027-01-05T03:00:00Z',
  schedArrival: '2027-01-05T04:30:00Z',
  status: 'SCHEDULED',
  pairingId: null,
  version: 0,
}

function handlers(legsResponse: () => Response) {
  const bodies: { ifMatch: string | null; body: unknown }[] = []
  server.use(
    http.get(`${API}/api/v1/flights`, () => HttpResponse.json(page([FREE]))),
    http.get(`${API}/api/v1/airports`, () =>
      HttpResponse.json(
        page([
          { id: uuid(8001), iataCode: 'CGK' },
          { id: uuid(8002), iataCode: 'SUB' },
        ]),
      ),
    ),
    http.get(`${API}/api/v1/aircraft-types`, () => HttpResponse.json(page([]))),
    http.put(`${API}/api/v1/pairings/:id/legs`, async ({ request }) => {
      bodies.push({ ifMatch: request.headers.get('If-Match'), body: await request.json() })
      return legsResponse()
    }),
  )
  return bodies
}

async function mountBuilder() {
  const app = await signedInApp('SCHEDULER')
  const wrapper = mountWithApp(PairingBuilderDialog, app, {
    props: { visible: true, periodId: PERIOD_ID, pairing: makePairingDetail() },
  })
  await until(() => bodyText().includes('AD102'))
  await flushPromises()
  return wrapper
}

describe('PairingBuilderDialog', () => {
  it('appends a free flight to the duty and sends dutyNo and legNo with If-Match', async () => {
    const bodies = handlers(() => HttpResponse.json(makePairingDetail()))
    const wrapper = await mountBuilder()
    await clickBody('Tambahkan AD102 SUB → CGK')
    await until(() => document.body.querySelectorAll('[data-testid="builder-leg"]').length === 2)
    await clickBody('Simpan')
    await until(() => bodies.length === 1)
    expect(bodies[0]).toEqual({
      ifMatch: '"2"',
      body: {
        legs: [
          { flightId: uuid(6001), dutyNo: 1, legNo: 1 },
          { flightId: uuid(6002), dutyNo: 1, legNo: 2 },
        ],
      },
    })
    await until(() => wrapper.emitted('update:visible'))
    expect(wrapper.emitted('update:visible')?.at(-1)).toEqual([false])
  })

  it('keeps the dialog open and lists the broken rules on PAIRING_INVALID', async () => {
    handlers(() =>
      errorResponse('PAIRING_INVALID', 422, {
        message: 'Susunan leg tidak sah.',
        details: [{ issue: 'Leg tidak bersambung: tujuan leg 1 bukan asal leg 2.' }],
      }),
    )
    const wrapper = await mountBuilder()
    await clickBody('Tambahkan AD102 SUB → CGK')
    await clickBody('Simpan')
    await until(() => document.body.querySelector('[data-testid="rule-problems"]'))
    expect(bodyText()).toContain('Leg tidak bersambung')
    expect(wrapper.emitted('update:visible')).toBeUndefined()
  })

  it('moves a leg to a new duty and refuses to save an empty pairing', async () => {
    const bodies = handlers(() => HttpResponse.json(makePairingDetail()))
    await mountBuilder()
    await clickBody('Pindahkan AD101 CGK → SUB ke duty berikutnya')
    expect(bodyText()).toContain('Duty 1')
    await clickBody('Keluarkan AD101 CGK → SUB')
    await until(() => bodyText().includes('Belum ada leg'))
    expect(bodyButton('Pindahkan AD101 CGK → SUB ke duty berikutnya')).toBeUndefined()
    await clickBody('Simpan')
    await until(() => bodyText().includes('Pilih minimal satu penerbangan.'))
    expect(bodies).toHaveLength(0)
  })
})
