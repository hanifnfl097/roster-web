# ADR 0002: Penyesuaian terhadap PRD frontend

Status: diterima, bertambah per milestone

Butir di bawah menyimpang dari teks `docs/PRD-frontend.md` atau mengisi bagian yang tidak diatur PRD.
Setiap butir punya alasan; bila alasannya hilang, butir itu dicabut.

## FM0

1. **`VITE_API_BASE_URL` adalah prefiks asal (origin), bawaan kosong**, bukan `/api/v1`. Jalur di
   `contract/openapi.json` sudah memuat `/api/v1` dan `servers` bernilai `/`, sehingga prefiks `/api/v1`
   akan menggandakan jalur. Bawaan kosong berarti satu asal dengan halaman, lewat proksi Vite atau nginx.
2. **Berkas tipe hasil generator ada di `src/api/generated/schema.d.ts`**, bukan `src/api/schema.d.ts`.
   Satu folder memudahkan aturan ESLint dan Prettier untuk mengecualikannya.
3. **AppShell ada di `src/app/layouts/`**, bukan di komponen bersama. AppShell memakai router, navigasi,
   dan feature flag milik lapisan `app`; komponen bersama tidak boleh mengimpor `app` (boundaries).
4. **Sesi ada di `src/shared/session/`** (store Pinia dan `SessionService`), karena dipakai fitur dan
   lapisan `app`.
5. **Pesan i18n berupa JSON** (`src/shared/i18n/id/*.json`), bukan berkas TS. JSON dapat dibaca langsung
   oleh `scripts/i18n-check.mjs` tanpa transpilasi.
6. **`verify` menambahkan `format:check`** (Prettier) di samping urutan PRD, dan `check` adalah alias
   `verify`. `build` memakai `vue-tsc --build` karena proyek memakai referensi tsconfig.
7. **`ACCOUNT_LOCKED` tidak menonaktifkan tombol Masuk.** PRD bagian 17 menulis pesan saja, bagian 7
   menyebut penonaktifan; matriks galat (bagian 17) diikuti karena backend tidak memberi waktu buka kunci.
8. **`localStorage` hanya untuk preferensi UI** (`roster.ui.sidebarCollapsed`). Tidak ada token di sana;
   refresh token di `sessionStorage` per PRD bagian 7, access token hanya di memori.
9. **Seed backend v1.0.0 hanya punya satu periode, `2027-01` berstatus DRAFT.** Asumsi PRD A5 (satu DRAFT
   dan satu PUBLISHED) tidak berlaku. Skenario yang butuh periode terbit (FM2 ke atas) menerbitkannya
   sendiri setelah reset data demo.
10. **Tidak perlu CORS di backend.** Dev memakai proksi Vite (`/api` ke `VITE_DEV_PROXY_TARGET`), produksi
    memakai proksi nginx (FM4).
11. **Tidak ada elemen `entry` di boundaries.** eslint-plugin-boundaries 7 tidak dapat mengklasifikasikan
    elemen satu berkas (`src/main.ts`); impor ke `main.ts` dicegah oleh tes arsitektur.
12. **`no-restricted-syntax` melarang `new Date` dan `Date.now`** di luar `shared/util/time.ts`,
    `clock.ts`, dan tes, agar semua waktu lewat satu modul jam yang dapat dikendalikan tes.
13. **E2E memakai stack backend sendiri** (`e2e/docker-compose.yml`, project `roster-web-e2e`, port
    8095), dengan batas login dinaikkan lewat `ROSTER_SECURITY_RATELIMIT_LOGINPERMINUTE`, karena E2E
    mereset data demo dan login berkali-kali. Rahasia stack dibuat acak; di CI per run.
14. **`e2e.yml` dipicu semua pull request** (bukan hanya ke `main`) agar cabang milestone teruji sebelum
    PR dibuka.

## Hasil verifikasi FM0 (PRD "Hal yang harus diverifikasi")

| Butir               | Hasil                                                                                                                                                             |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Versi            | ADR 0001                                                                                                                                                          |
| 2. Isi kontrak      | `/pairings`, `/solver-runs` (`GET /roster-periods/{periodId}/solver-runs` ada), `/swap-requests` (punya `expiresAt`), `/leave-requests` berbentuk `PageResponse*` |
| 3. Dry-run validasi | `POST /assignments/validate` menerima `AssignmentRequest`: `changeReason` opsional, `slotNo` wajib                                                                |
| 4. Asal absensi     | `AbsenceResponse.leaveRequestId` terisi bila absensi berasal dari cuti                                                                                            |
| 5. Parameter daftar | `page`, `size`, `sort` ditambah filter per daftar (mis. `/pairings`: `periodId`, `from`, `to`, `unfilled`)                                                        |
| 6. `Retry-After`    | Backend mengirim dan mengekspos header ini pada 429; kontrak tidak mendeklarasikannya per operasi, klien membacanya bila ada                                      |
| 7. Asal lain        | Tidak diperlukan; lihat butir 10                                                                                                                                  |
