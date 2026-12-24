import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@/test/app'
import { bodyButton, clickBody, signedInApp, until } from '@/test/dom'
import { makeCrew, page, uuid } from '@/test/factories'
import { bodyText, input } from '@/test/forms'
import { API, errorResponse } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import CrewAbsencesTab from './components/CrewAbsencesTab.vue'
import CrewFormDialog from './components/CrewFormDialog.vue'

const CREW = makeCrew(1, { version: 4 })

function reference(): void {
  server.use(
    http.get(`${API}/api/v1/airports`, () =>
      HttpResponse.json(page([{ id: uuid(8001), iataCode: 'CGK', name: 'Bandara Fiktif' }])),
    ),
    http.get(`${API}/api/v1/aircraft-types`, () => HttpResponse.json(page([]))),
  )
}

async function mountEdit() {
  reference()
  const app = await signedInApp('ADMIN')
  const wrapper = mountWithApp(CrewFormDialog, app, { props: { visible: true, crew: CREW } })
  await flushPromises()
  return wrapper
}

describe('CrewFormDialog', () => {
  it('puts DUPLICATE_RESOURCE on the employee number field and stays open', async () => {
    server.use(
      http.put(`${API}/api/v1/crew-members/:id`, () =>
        errorResponse('DUPLICATE_RESOURCE', 409, {
          details: [{ field: 'employeeNo', issue: 'Nomor pegawai sudah dipakai.' }],
        }),
      ),
    )
    await mountEdit()
    input('crew-employee-no', 'AD-9999')
    await clickBody('Simpan')
    await until(() => bodyText().includes('Nomor pegawai sudah dipakai.'))
    expect(document.body.querySelector('#crew-employee-no')?.getAttribute('aria-invalid')).toBe(
      'true',
    )
    expect(bodyText()).toContain('Ubah profil kru')
  })

  it('opens the conflict dialog on VERSION_CONFLICT and sends the version it read', async () => {
    const seen: (string | null)[] = []
    server.use(
      http.put(`${API}/api/v1/crew-members/:id`, ({ request }) => {
        seen.push(request.headers.get('If-Match'))
        return errorResponse('VERSION_CONFLICT', 409)
      }),
    )
    await mountEdit()
    input('crew-full-name', 'Nama Fiktif Baru')
    await clickBody('Simpan')
    await until(() => seen.length === 1)
    expect(seen[0]).toBe('"4"')
    await until(() => bodyText().includes('Data sudah diubah orang lain'))
  })

  it('asks before throwing away unsaved changes', async () => {
    const wrapper = await mountEdit()
    input('crew-full-name', 'Nama Fiktif Baru')
    await flushPromises()
    await clickBody('Batal')
    await until(() => bodyText().includes('Buang perubahan?'))
    expect(wrapper.emitted('update:visible')).toBeUndefined()
    await clickBody('Buang perubahan')
    await until(() => wrapper.emitted('update:visible'))
    expect(wrapper.emitted('update:visible')?.at(-1)).toEqual([false])
  })
})

describe('CrewAbsencesTab', () => {
  it('offers delete only for manual absences and marks absences from leave', async () => {
    server.use(
      http.get(`${API}/api/v1/crew-members/:id/absences`, () =>
        HttpResponse.json([
          {
            id: uuid(11),
            type: 'TRAINING',
            startDate: '2027-02-01',
            endDate: '2027-02-02',
            leaveRequestId: null,
            version: 0,
          },
          {
            id: uuid(12),
            type: 'ANNUAL_LEAVE',
            startDate: '2027-02-10',
            endDate: '2027-02-12',
            leaveRequestId: uuid(99),
            version: 0,
          },
        ]),
      ),
    )
    const app = await signedInApp('SCHEDULER')
    mountWithApp(CrewAbsencesTab, app, { props: { crewId: uuid(1) } })
    await until(() => document.body.querySelectorAll('[data-testid="absence-from-leave"]').length)
    expect(document.body.querySelectorAll('[data-testid="absence-from-leave"]')).toHaveLength(1)
    expect(bodyButton(/^Hapus absensi Pelatihan/)).toBeDefined()
    expect(bodyButton(/^Hapus absensi Cuti/)).toBeUndefined()
  })
})
