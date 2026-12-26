import { describe, expect, it } from 'vitest'
import { RouterView } from 'vue-router'
import type { Role } from '@/api/types'
import { mountWithApp } from '@/test/app'
import { signedInApp, until } from '@/test/dom'
import { PERIOD_ID, uuid } from '@/test/factories'

// v1.1.2 (ADR 0002 butir 67): setiap filter Select di halaman daftar punya label terlihat. Labelnya
// `label[for]` yang menunjuk ke kombobox, dan kombobox memakai label itu sebagai nama aksesibel.
interface Case {
  page: string
  path: string
  role: Role
  filters: Record<string, string>
}

const CASES: Case[] = [
  {
    page: 'Log audit',
    path: '/audit',
    role: 'SCHEDULER',
    filters: { 'audit-period': 'Periode', 'audit-action': 'Aksi', 'audit-order': 'Urutan' },
  },
  {
    page: 'Kru',
    path: '/crew',
    role: 'ADMIN',
    filters: {
      'crew-filter-status': 'Status',
      'crew-filter-group': 'Kelompok',
      'crew-filter-position': 'Posisi',
    },
  },
  {
    page: 'Penerbangan',
    path: '/flights',
    role: 'SCHEDULER',
    filters: { 'flights-period': 'Periode', 'flights-status': 'Status' },
  },
  {
    page: 'Kotak masuk cuti',
    path: '/leave',
    role: 'SCHEDULER',
    filters: { 'leave-inbox-status': 'Status', 'leave-inbox-crew': 'Kru' },
  },
  {
    page: 'Cuti saya',
    path: '/me/leave',
    role: 'CREW',
    filters: { 'leave-status-filter': 'Status' },
  },
  {
    page: 'Beban kerja',
    path: '/reports/workload',
    role: 'SCHEDULER',
    filters: { 'report-period': 'Periode', 'report-position': 'Posisi' },
  },
  {
    page: 'Pelanggaran periode',
    path: `/periods/${PERIOD_ID}/violations`,
    role: 'SCHEDULER',
    filters: {
      'violations-severity': 'Tingkat',
      'violations-code': 'Kode',
      'violations-crew': 'Kru',
    },
  },
  {
    page: 'Kotak masuk tukar jadwal',
    path: '/swaps',
    role: 'SCHEDULER',
    filters: { 'swap-inbox-status': 'Status' },
  },
  {
    page: 'Pengguna',
    path: '/users',
    role: 'ADMIN',
    filters: { 'users-role': 'Peran', 'users-enabled': 'Status' },
  },
]

describe('list filter labels', () => {
  for (const { page, path, role, filters } of CASES) {
    it(`labels every Select filter on ${page} with visible text`, async () => {
      const app = await signedInApp(role, role === 'CREW' ? { crewMemberId: uuid(1) } : {})
      await app.router.push(path)
      mountWithApp(RouterView, app)
      const ids = Object.keys(filters)
      await until(() => ids.every((id) => document.getElementById(id)))
      for (const [id, text] of Object.entries(filters)) {
        const label = document.body.querySelector<HTMLLabelElement>(`label[for="${id}"]`)
        expect(label?.textContent?.trim(), `${page}: label untuk #${id}`).toBe(text)
        const box = document.getElementById(id)
        expect(label?.id, `${page}: id label #${id}`).toBeTruthy()
        // PrimeVue mengisi aria-label kombobox dengan opsi terpilih; aria-labelledby didahulukan
        // dalam perhitungan nama aksesibel, jadi namanya tetap teks label yang terlihat.
        expect(box?.getAttribute('aria-labelledby'), `${page}: nama #${id}`).toBe(label?.id)
      }
    })
  }
})
