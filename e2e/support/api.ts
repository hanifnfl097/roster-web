import { request, type APIRequestContext, type APIResponse } from '@playwright/test'
import { e2eEnv } from './env'

/**
 * Fixture lewat API (PRD frontend 19): data yang dibutuhkan skenario dibuat lewat API, bukan lewat
 * klik UI, kecuali alurnya memang yang diuji. Id dicari dari seed berdasarkan nama yang dikenal
 * (nama periode, kode pairing, nomor pegawai), tidak ditulis mati.
 */
export interface Api {
  get<T>(path: string): Promise<T>
  post<T>(path: string, body?: unknown, headers?: Record<string, string>): Promise<T>
  del(path: string, headers?: Record<string, string>): Promise<void>
  dispose(): Promise<void>
}

async function read<T>(res: APIResponse, what: string): Promise<T> {
  if (!res.ok()) throw new Error(`${what} gagal: ${res.status()} ${await res.text()}`)
  return (res.status() === 204 ? undefined : await res.json()) as T
}

export async function apiAs(username: string, password = e2eEnv.demoPassword()): Promise<Api> {
  const ctx: APIRequestContext = await request.newContext({ baseURL: e2eEnv.apiUrl() })
  const login = await ctx.post('/api/v1/auth/login', { data: { username, password } })
  if (!login.ok()) {
    await ctx.dispose()
    throw new Error(`Login ${username} gagal: ${login.status()}`)
  }
  const { accessToken } = (await login.json()) as { accessToken: string }
  const auth = { Authorization: `Bearer ${accessToken}` }
  return {
    get: async (path) => read(await ctx.get(path, { headers: auth }), `GET ${path}`),
    post: async (path, body, headers = {}) =>
      read(await ctx.post(path, { headers: { ...auth, ...headers }, data: body }), `POST ${path}`),
    del: async (path, headers = {}) =>
      read(await ctx.delete(path, { headers: { ...auth, ...headers } }), `DELETE ${path}`),
    dispose: () => ctx.dispose(),
  }
}

/**
 * Mengembalikan data demo ke keadaan seed lewat POST /admin/demo-data/reset (hanya lingkungan demo),
 * sehingga skenario tidak bergantung urutan (PRD frontend 19).
 */
export async function resetDemoData(): Promise<void> {
  const admin = await apiAs(e2eEnv.adminUser(), e2eEnv.adminPassword())
  try {
    await admin.post('/api/v1/admin/demo-data/reset')
  } finally {
    await admin.dispose()
  }
}

interface Page<T> {
  content: T[]
}
interface Named {
  id: string
  code?: string
  name?: string
  iataCode?: string
  employeeNo?: string
  version?: number
}

export type Position = 'CAPTAIN' | 'FIRST_OFFICER' | 'PURSER' | 'FLIGHT_ATTENDANT'

export async function periodByName(api: Api, name: string): Promise<Named> {
  const periods = await api.get<Page<Named>>('/api/v1/roster-periods?size=200')
  const found = periods.content.find((p) => p.name === name)
  if (!found) throw new Error(`Periode ${name} tidak ada`)
  return found
}

export async function pairingByCode(api: Api, periodId: string, code: string): Promise<Named> {
  const pairings = await api.get<Page<Named>>(`/api/v1/pairings?periodId=${periodId}&size=200`)
  const found = pairings.content.find((p) => p.code === code)
  if (!found) throw new Error(`Pairing ${code} tidak ada`)
  return found
}

export interface Candidate {
  crewMemberId: string
  employeeNo: string
  fullName: string
  eligible: boolean
}

export function candidates(api: Api, pairingId: string, position: Position) {
  return api.get<Candidate[]>(`/api/v1/pairings/${pairingId}/candidates?position=${position}`)
}

export function assign(
  api: Api,
  body: { pairingId: string; crewMemberId: string; position: Position; slotNo: number },
): Promise<Named> {
  return api.post('/api/v1/assignments', body, { 'Idempotency-Key': crypto.randomUUID() })
}

/**
 * Periode kecil untuk T4 (ADR 0002 butir 15): satu pairing A320 CGK-SUB-CGK pada satu hari. Seed
 * 2027-01 tidak bisa diterbitkan lewat UI sebelum ada solver (FM3), jadi skenario terbit memakai
 * periode ini. `month` berbentuk YYYY-MM; pairing berada pada tanggal 10.
 */
export async function createSmallPeriod(api: Api, name: string, month: string) {
  const types = await api.get<Page<Named>>('/api/v1/aircraft-types?size=50')
  const airports = await api.get<Page<Named>>('/api/v1/airports?size=200')
  const airport = (code: string) => {
    const found = airports.content.find((a) => a.iataCode === code)
    if (!found) throw new Error(`Bandara ${code} tidak ada di seed`)
    return found.id
  }
  const a320 = types.content.find((t) => t.code === 'A320')
  if (!a320) throw new Error('Tipe A320 tidak ada di seed')
  const period = await api.post<Named>('/api/v1/roster-periods', {
    name,
    startDate: `${month}-01`,
    endDate: `${month}-28`,
  })
  const day = `${month}-10`
  const flight = (flightNo: string, from: string, to: string, dep: string, arr: string) =>
    api.post<Named>('/api/v1/flights', {
      periodId: period.id,
      aircraftTypeId: a320.id,
      flightNo,
      originId: airport(from),
      destinationId: airport(to),
      schedDeparture: `${day}T${dep}:00Z`,
      schedArrival: `${day}T${arr}:00Z`,
    })
  const out = await flight('AD901', 'CGK', 'SUB', '01:00', '02:30')
  const back = await flight('AD902', 'SUB', 'CGK', '03:30', '05:00')
  const pairing = await api.post<Named>('/api/v1/pairings', {
    periodId: period.id,
    code: 'P2702-001',
    aircraftTypeId: a320.id,
    baseAirportId: airport('CGK'),
    legs: [
      { legNo: 1, dutyNo: 1, flightId: out.id },
      { legNo: 2, dutyNo: 1, flightId: back.id },
    ],
  })
  return { period, pairing }
}

export interface Notification {
  id: string
  type: string
  title: string
  readAt: string | null
  payload?: Record<string, unknown>
}

/**
 * Periode kecil yang sudah terbit (fixture T5 dan T6): semua kursi diisi lewat API, dengan
 * `captainNo` sebagai kapten, lalu diterbitkan scheduler.
 */
export async function createPublishedPeriod(
  api: Api,
  name: string,
  month: string,
  captainNo = 'AD-1001',
) {
  const { period, pairing } = await createSmallPeriod(api, name, month)
  const seats: [Position, number][] = [
    ['CAPTAIN', 1],
    ['FIRST_OFFICER', 1],
    ['PURSER', 1],
    ['FLIGHT_ATTENDANT', 1],
    ['FLIGHT_ATTENDANT', 2],
    ['FLIGHT_ATTENDANT', 3],
  ]
  for (const [position, slotNo] of seats) {
    const list = await candidates(api, pairing.id, position)
    const chosen =
      position === 'CAPTAIN'
        ? list.find((c) => c.employeeNo === captainNo)
        : list.find((c) => c.eligible)
    if (!chosen?.eligible) throw new Error(`Tidak ada kandidat layak untuk ${position}`)
    await assign(api, {
      pairingId: pairing.id,
      crewMemberId: chosen.crewMemberId,
      position,
      slotNo,
    })
  }
  const fresh = await api.get<{ version: number }>(`/api/v1/roster-periods/${period.id}`)
  await api.post(`/api/v1/roster-periods/${period.id}/publish`, undefined, {
    'If-Match': `"${fresh.version}"`,
    'Idempotency-Key': crypto.randomUUID(),
  })
  return { period, pairing }
}

export async function notificationsOf(username: string): Promise<Notification[]> {
  const api = await apiAs(username)
  try {
    const page = await api.get<{ content: Notification[] }>('/api/v1/notifications?size=50')
    return page.content
  } finally {
    await api.dispose()
  }
}

/** Mengisi semua kursi satu pairing lewat API; kapten dipilih dari nomor pegawai. */
async function fillPairing(api: Api, pairingId: string, captainNo: string): Promise<void> {
  const seats: [Position, number][] = [
    ['CAPTAIN', 1],
    ['FIRST_OFFICER', 1],
    ['PURSER', 1],
    ['FLIGHT_ATTENDANT', 1],
    ['FLIGHT_ATTENDANT', 2],
    ['FLIGHT_ATTENDANT', 3],
  ]
  for (const [position, slotNo] of seats) {
    const list = await candidates(api, pairingId, position)
    const chosen =
      position === 'CAPTAIN'
        ? list.find((c) => c.employeeNo === captainNo)
        : list.find((c) => c.eligible)
    if (!chosen?.eligible) throw new Error(`Tidak ada kandidat layak untuk ${position}`)
    await assign(api, { pairingId, crewMemberId: chosen.crewMemberId, position, slotNo })
  }
}

/**
 * Periode terbit untuk T7 (tukar jadwal): dua pairing CGK-SUB-CGK pada tanggal 10 dan 12,
 * kaptennya AD-1001 dan AD-1002. Bulan di masa depan, sehingga keberangkatan lebih dari 48 jam lagi.
 */
export async function createSwapPeriod(api: Api, name: string, month: string) {
  const types = await api.get<Page<Named>>('/api/v1/aircraft-types?size=50')
  const airports = await api.get<Page<Named>>('/api/v1/airports?size=200')
  const airport = (code: string) => {
    const found = airports.content.find((a) => a.iataCode === code)
    if (!found) throw new Error(`Bandara ${code} tidak ada di seed`)
    return found.id
  }
  const a320 = types.content.find((t) => t.code === 'A320')
  if (!a320) throw new Error('Tipe A320 tidak ada di seed')
  const period = await api.post<Named>('/api/v1/roster-periods', {
    name,
    startDate: `${month}-01`,
    endDate: `${month}-28`,
  })
  const prefix = `P${month.slice(2, 4)}${month.slice(5, 7)}`
  const pairings: Named[] = []
  for (const [index, day] of ['10', '12'].entries()) {
    const date = `${month}-${day}`
    const flight = (flightNo: string, from: string, to: string, dep: string, arr: string) =>
      api.post<Named>('/api/v1/flights', {
        periodId: period.id,
        aircraftTypeId: a320.id,
        flightNo,
        originId: airport(from),
        destinationId: airport(to),
        schedDeparture: `${date}T${dep}:00Z`,
        schedArrival: `${date}T${arr}:00Z`,
      })
    const out = await flight(`AD9${index}1`, 'CGK', 'SUB', '01:00', '02:30')
    const back = await flight(`AD9${index}2`, 'SUB', 'CGK', '03:30', '05:00')
    pairings.push(
      await api.post<Named>('/api/v1/pairings', {
        periodId: period.id,
        code: `${prefix}-00${index + 1}`,
        aircraftTypeId: a320.id,
        baseAirportId: airport('CGK'),
        legs: [
          { legNo: 1, dutyNo: 1, flightId: out.id },
          { legNo: 2, dutyNo: 1, flightId: back.id },
        ],
      }),
    )
  }
  const [first, second] = pairings
  if (!first || !second) throw new Error('Pairing T7 gagal dibuat')
  await fillPairing(api, first.id, 'AD-1001')
  await fillPairing(api, second.id, 'AD-1002')
  const fresh = await api.get<{ version: number }>(`/api/v1/roster-periods/${period.id}`)
  await api.post(`/api/v1/roster-periods/${period.id}/publish`, undefined, {
    'If-Match': `"${fresh.version}"`,
    'Idempotency-Key': crypto.randomUUID(),
  })
  return { period, first, second }
}

/** Kode pairing jadwal kru pada satu bulan, lewat GET /me/schedule akun kru itu. */
export async function scheduledPairings(username: string, month: string): Promise<string[]> {
  const api = await apiAs(username)
  try {
    const schedule = await api.get<{ items: { pairingCode: string }[] }>(
      `/api/v1/me/schedule?from=${month}-01&to=${month}-28`,
    )
    return schedule.items.map((i) => i.pairingCode).sort()
  } finally {
    await api.dispose()
  }
}

/**
 * Periode DRAFT dengan penerbangan bebas (tanpa pairing) untuk penyusun pairing di T9: pulang-pergi
 * CGK-SUB pada tanggal 10 dan satu penerbangan berangkat saja pada tanggal 12.
 */
export async function createFreeFlightPeriod(api: Api, name: string, month: string) {
  const types = await api.get<Page<Named>>('/api/v1/aircraft-types?size=50')
  const airports = await api.get<Page<Named>>('/api/v1/airports?size=200')
  const airport = (code: string) => {
    const found = airports.content.find((a) => a.iataCode === code)
    if (!found) throw new Error(`Bandara ${code} tidak ada di seed`)
    return found.id
  }
  const a320 = types.content.find((t) => t.code === 'A320')
  if (!a320) throw new Error('Tipe A320 tidak ada di seed')
  const period = await api.post<Named>('/api/v1/roster-periods', {
    name,
    startDate: `${month}-01`,
    endDate: `${month}-28`,
  })
  const flight = (
    flightNo: string,
    from: string,
    to: string,
    day: string,
    dep: string,
    arr: string,
  ) =>
    api.post<Named>('/api/v1/flights', {
      periodId: period.id,
      aircraftTypeId: a320.id,
      flightNo,
      originId: airport(from),
      destinationId: airport(to),
      schedDeparture: `${month}-${day}T${dep}:00Z`,
      schedArrival: `${month}-${day}T${arr}:00Z`,
    })
  await flight('AD951', 'CGK', 'SUB', '10', '01:00', '02:30')
  await flight('AD952', 'SUB', 'CGK', '10', '03:30', '05:00')
  await flight('AD953', 'CGK', 'SUB', '12', '01:00', '02:30')
  return { period }
}
