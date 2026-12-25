import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { AssignmentRequest } from '@/api/types'
import { mountWithApp } from '@/test/app'
import { bodyButton, clickBody, signedInApp, until } from '@/test/dom'
import {
  makeAssignment,
  makeCandidate,
  makePairingDetail,
  makeViolation,
  PAIRING_ID,
  uuid,
} from '@/test/factories'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import AssignDialog from './AssignDialog.vue'
import PairingPanel from './PairingPanel.vue'

const okCrew = makeCandidate(1)
const badCrew = makeCandidate(3, {
  eligible: false,
  errorCount: 1,
  topViolation: makeViolation({ message: 'Jam terbang 7 hari melewati batas.' }),
})

function candidatesAndValidation() {
  const created: { body: AssignmentRequest; key: string | null }[] = []
  server.use(
    http.get(`${API}/api/v1/pairings/${PAIRING_ID}/candidates`, () =>
      HttpResponse.json([okCrew, badCrew]),
    ),
    http.post(`${API}/api/v1/assignments/validate`, async ({ request }) => {
      const body = (await request.json()) as AssignmentRequest
      return HttpResponse.json(
        body.crewMemberId === badCrew.crewMemberId
          ? { allowed: false, errors: 1, warnings: 0, violations: [makeViolation()] }
          : { allowed: true, errors: 0, warnings: 0, violations: [] },
      )
    }),
    http.post(`${API}/api/v1/assignments`, async ({ request }) => {
      created.push({
        body: (await request.json()) as AssignmentRequest,
        key: request.headers.get('Idempotency-Key'),
      })
      return HttpResponse.json(makeAssignment(1), { status: 201 })
    }),
  )
  return created
}

function rowOf(employeeNo: string): HTMLElement {
  const row = [
    ...document.body.querySelectorAll<HTMLElement>('[data-testid="candidate-table"] tbody tr'),
  ].find((r) => r.textContent?.includes(employeeNo))
  if (!row) throw new Error(`Baris ${employeeNo} tidak ada`)
  return row
}

async function mountDialog(periodStatus: 'DRAFT' | 'PUBLISHED' = 'DRAFT') {
  const app = await signedInApp('SCHEDULER')
  const wrapper = mountWithApp(AssignDialog, app, {
    props: {
      visible: true,
      pairingId: PAIRING_ID,
      pairingCode: 'P2701-014',
      position: 'CAPTAIN',
      slotNo: 1,
      periodStatus,
    },
  })
  await until(() => document.body.textContent?.includes('AD-1003'))
  return wrapper
}

const submitButton = () => bodyButton('Tugaskan')

describe('AssignDialog (assign)', () => {
  it('runs a dry-run on selection and keeps the button off when the rules refuse', async () => {
    candidatesAndValidation()
    await mountDialog()
    expect(rowOf('AD-1003').textContent).toContain('Tidak layak')
    expect(rowOf('AD-1003').textContent).toContain('Jam terbang 7 hari melewati batas.')
    // Nomor pegawai di elemen sendiri yang tidak dipenggal (audit UI v1.1.1).
    expect(rowOf('AD-1003').querySelector('.emp')?.textContent?.trim()).toBe('(AD-1003)')

    rowOf('AD-1003').click()
    await until(() => document.body.textContent?.includes('Tidak boleh ditugaskan'))
    expect(document.body.querySelector('[data-testid="violation-item"]')?.textContent).toContain(
      'FLIGHT_TIME_7D_EXCEEDED',
    )
    expect(submitButton()?.disabled).toBe(true)

    rowOf('AD-1001').click()
    await until(() => document.body.textContent?.includes('Boleh ditugaskan.'))
    expect(submitButton()?.disabled).toBe(false)
  })

  it('saves with an Idempotency-Key and without a change reason in a draft period', async () => {
    const created = candidatesAndValidation()
    const wrapper = await mountDialog('DRAFT')
    expect(document.body.querySelector('#change-reason')).toBeNull()
    rowOf('AD-1001').click()
    await until(() => submitButton()?.disabled === false)
    await clickBody('Tugaskan')
    await until(() => created.length === 1)
    expect(created[0]?.key).toMatch(/^[0-9a-f-]{36}$/)
    expect(created[0]?.body).toEqual({
      pairingId: PAIRING_ID,
      crewMemberId: okCrew.crewMemberId,
      position: 'CAPTAIN',
      slotNo: 1,
    })
    await until(() => wrapper.emitted('update:visible'))
    expect(wrapper.emitted('update:visible')?.at(-1)).toEqual([false])
  })

  it('asks for a change reason of 5 to 200 characters in a published period', async () => {
    const created = candidatesAndValidation()
    await mountDialog('PUBLISHED')
    const reason = document.body.querySelector<HTMLTextAreaElement>('#change-reason')
    if (!reason) throw new Error('Kolom alasan tidak ada')
    rowOf('AD-1001').click()
    await until(() => document.body.textContent?.includes('Boleh ditugaskan.'))
    expect(submitButton()?.disabled).toBe(true)

    reason.value = 'abc'
    reason.dispatchEvent(new Event('input'))
    reason.dispatchEvent(new Event('blur'))
    await flushPromises()
    expect(submitButton()?.disabled).toBe(true)

    reason.value = 'Kru pengganti karena sakit'
    reason.dispatchEvent(new Event('input'))
    await until(() => submitButton()?.disabled === false)
    await clickBody('Tugaskan')
    await until(() => created.length === 1)
    expect(created[0]?.body.changeReason).toBe('Kru pengganti karena sakit')
  })

  it('asks candidates for the slot of the dialog', async () => {
    candidatesAndValidation()
    const asked: URLSearchParams[] = []
    server.use(
      http.get(`${API}/api/v1/pairings/${PAIRING_ID}/candidates`, ({ request }) => {
        asked.push(new URL(request.url).searchParams)
        return HttpResponse.json([okCrew, badCrew])
      }),
    )
    await mountDialog()
    expect(asked.at(-1)?.get('position')).toBe('CAPTAIN')
    expect(asked.at(-1)?.get('slotNo')).toBe('1')
  })

  it('replaces the dry-run result with the server rejection on 422', async () => {
    candidatesAndValidation()
    server.use(
      http.post(`${API}/api/v1/assignments`, () =>
        errorResponse('ASSIGNMENT_REJECTED', 422, {
          violations: [makeViolation({ code: 'MIN_REST_NOT_MET', message: 'Istirahat kurang.' })],
        }),
      ),
    )
    await mountDialog()
    rowOf('AD-1001').click()
    await until(() => submitButton()?.disabled === false)
    await clickBody('Tugaskan')
    await until(() => document.body.textContent?.includes('Istirahat kurang.'))
    expect(submitButton()?.disabled).toBe(true)
  })
})

describe('Replace from the pairing panel', () => {
  it('shows the conflict dialog on 409 and reapplies the choice on the new version', async () => {
    const versions = [4, 5]
    const puts: { ifMatch: string | null; crewMemberId: string }[] = []
    server.use(
      http.get(`${API}/api/v1/pairings/${PAIRING_ID}`, () => {
        const version = versions.length > 1 ? versions.shift() : versions[0]
        const detail = makePairingDetail()
        const first = detail.assignments?.[0]
        return HttpResponse.json({
          ...detail,
          assignments: first ? [{ ...first, version }] : [],
        })
      }),
      http.get(`${API}/api/v1/pairings/${PAIRING_ID}/candidates`, () =>
        HttpResponse.json([makeCandidate(2)]),
      ),
      http.put(`${API}/api/v1/assignments/${uuid(5001)}`, async ({ request }) => {
        const body = (await request.json()) as { crewMemberId: string }
        puts.push({ ifMatch: request.headers.get('If-Match'), crewMemberId: body.crewMemberId })
        return puts.length === 1
          ? errorResponse('VERSION_CONFLICT', 409, { currentVersion: 5 })
          : HttpResponse.json(makeAssignment(1, { version: 6 }))
      }),
    )
    const app = await signedInApp('SCHEDULER')
    mountWithApp(PairingPanel, app, {
      props: { pairingId: PAIRING_ID, periodStatus: 'DRAFT', violations: [] },
    })
    await until(() => bodyButton('Ganti Kru 1 di Kapten 1'))
    await clickBody('Ganti Kru 1 di Kapten 1')
    await until(() => document.body.textContent?.includes('AD-1002'))
    rowOf('AD-1002').click()
    await until(() => bodyButton('Ganti')?.disabled === false)
    await clickBody('Ganti')

    await until(() => document.body.textContent?.includes('Data sudah diubah orang lain'))
    expect(puts).toHaveLength(1)
    expect(puts[0]?.ifMatch).toBe('"4"')

    await clickBody('Terapkan perubahan saya ke data terbaru')
    await flushPromises()
    // Tidak ada penyimpanan otomatis: pengguna menekan Ganti lagi.
    expect(puts).toHaveLength(1)
    await until(() => bodyButton('Ganti')?.disabled === false)
    await clickBody('Ganti')
    await until(() => puts.length === 2)
    expect(puts[1]).toEqual({ ifMatch: '"5"', crewMemberId: uuid(2) })
  })

  it('asks candidates for the occupied slot and blocks an ineligible replacement', async () => {
    const asked: URLSearchParams[] = []
    server.use(
      http.get(`${API}/api/v1/pairings/${PAIRING_ID}`, () =>
        HttpResponse.json(makePairingDetail()),
      ),
      http.get(`${API}/api/v1/pairings/${PAIRING_ID}/candidates`, ({ request }) => {
        asked.push(new URL(request.url).searchParams)
        // Kru 1 adalah penghuni menurut panel; muncul lagi bila data panel basi dan disembunyikan.
        return HttpResponse.json([makeCandidate(1), makeCandidate(2), badCrew])
      }),
    )
    const app = await signedInApp('SCHEDULER')
    mountWithApp(PairingPanel, app, {
      props: { pairingId: PAIRING_ID, periodStatus: 'DRAFT', violations: [] },
    })
    await until(() => bodyButton('Ganti Kru 1 di Kapten 1'))
    await clickBody('Ganti Kru 1 di Kapten 1')
    await until(() => document.body.textContent?.includes('AD-1003'))
    expect(asked.at(-1)?.get('position')).toBe('CAPTAIN')
    expect(asked.at(-1)?.get('slotNo')).toBe('1')
    expect(rowOf('AD-1003').textContent).toContain('Tidak layak')
    expect(rowOf('AD-1003').textContent).toContain('Jam terbang 7 hari melewati batas.')
    expect(rowOf('AD-1002').textContent).toContain('Layak')
    expect(document.body.querySelectorAll('[data-testid="candidate-table"] tbody tr')).toHaveLength(
      2,
    )
    expect(() => rowOf('AD-1001')).toThrow()

    rowOf('AD-1003').click()
    await flushPromises()
    expect(bodyButton('Ganti')?.disabled).toBe(true)
    rowOf('AD-1002').click()
    await until(() => bodyButton('Ganti')?.disabled === false)
  })
})
