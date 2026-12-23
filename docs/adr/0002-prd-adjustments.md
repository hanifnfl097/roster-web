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

### FM1 (roster)

15. **T4 dan Definition of Done memakai periode kecil dari fixture API.** Seed 2027-01 punya sekitar 208
    kursi kosong dan pairing `P2701-T7-1` yang tidak dapat diisi siapa pun, sehingga baru dapat terbit
    lewat UI setelah solver (FM3). `e2e/support/api.ts` membuat periode `2027-02` berisi satu pairing
    A320 CGK-SUB-CGK; T4 menguji terbit ditolak (`COMPLEMENT_INCOMPLETE`), mengisi enam kursi lewat
    dialog, lalu terbit berhasil.
16. **Polling perubahan rekan memakai `size=20`**, bukan `size=1`. Satu kejadian tidak dapat membedakan
    perubahan sendiri dari perubahan rekan; banner muncul bila ada kejadian dengan `actorUserId` selain
    pengguna aktif.
17. **Kolom Rute dibangun dari `GET /flights?periodId=`.** Item `legs` pada `PairingResponse` hanya
    membawa `flightId`; kode bandara diambil dari `GET /airports`. Leg yang tidak bersambung ditulis
    berurutan (`CGK-SUB-DPS-CGK`), data tak dikenal sebagai `?`.
18. **Tombol Auto-suggest disembunyikan sampai FM3** lewat feature flag `solver`.
19. **Namespace pesan roster bernama `rosterUi`**, bukan `roster`, karena kunci penyimpanan
    `roster.refresh` dan `roster.ui.sidebarCollapsed` akan terbaca sebagai kunci pesan oleh `i18n:check`.
    Teks bawaan PrimeVue (label aria, pesan kosong) ada di `src/shared/i18n/primevue-id.json`.
20. **Pemetaan galat ke toast pindah ke `src/shared/util/errorToast.ts`** agar dipakai `useNotify` di
    fitur tanpa mengimpor lapisan `app`; `app/errorHandling.ts` mendelegasikan ke sana.
21. **Dialog Ganti memakai daftar kru aktif bila posisi sudah penuh** (keputusan pemilik proyek). Kontrak
    `GET /pairings/{id}/candidates` mengembalikan daftar kosong untuk posisi penuh, yang selalu terjadi saat
    mengganti kru di pairing penuh. Dialog lalu memakai `GET /crew-members?status=ACTIVE&position=`,
    tanpa kru yang sudah ada di pairing dan tanpa petunjuk kelayakan; keputusan akhir dari respons
    `PUT /assignments/{id}` (422 menampilkan `violations`). Lihat CONTRACT_QUESTIONS butir 5.
22. **Tema menggelapkan dua warna redup Aura** (`button.outlined.secondary`, `togglebutton`) dari
    `surface.500` ke `surface.600`, karena kontrasnya 4,3:1 di atas latar abu muda dan axe menolaknya.
23. **Vite `optimizeDeps.entries` memuat `src/features/*/index.ts`.** Fitur dimuat malas oleh router;
    tanpa ini server dev baru menemukan dependensinya saat rute dibuka dan impor dinamis pertama gagal.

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
