# PRD teknis Crew Roster Manager: frontend fase 2 (untuk Claude Code)

Dec 20, 2026 · @Hanif Naufal

## 1. Cara memakai dokumen ini di Claude Code

Dokumen ini adalah spesifikasi frontend Crew Roster Manager yang dijalankan **sesudah** PRD teknis backend selesai dan kontrak API-nya dibekukan. Frontend tidak menentukan perilaku bisnis; ia hanya menampilkan dan memanggil apa yang sudah ada di backend. Kalau ada konflik antara dokumen ini dan kontrak backend (`docs/api/openapi.json`, `docs/api/CONTRACT.md`), kontrak backend yang menang dan konflik itu dilaporkan.

### Prasyarat

- Backend `v1.0.0` (atau minimal `v0.5.0` dengan kontrak beku) berjalan, entah lokal lewat Docker Compose atau di URL demo publik.
- Berkas `openapi.json` dan `CONTRACT.md` dari backend disalin ke repo frontend di `contract/`.
- Akun demo dan kata sandi demo dari README backend (seluruh data fiktif).
- Node.js LTS terbaru dan pnpm terpasang; Docker untuk uji E2E dan build image.

### Langkah

1. Buat repo kosong `roster-web`, terpisah dari repo backend. Pasang Claude Code di dalamnya.
2. Salin seluruh dokumen ini ke `docs/PRD-frontend.md`. Salin `openapi.json` dan `CONTRACT.md` ke `contract/`.
3. Salin templat `CLAUDE.md` dari bagian 2 ke akar repo.
4. Kerjakan milestone berurutan sesuai bagian 21: satu milestone, satu branch, satu PR. Tempel prompt milestone, minta agent memulai dari plan mode, setujui rencananya, baru biarkan ia bekerja.
5. Setelah tiap milestone, periksa sendiri: jalankan aplikasinya di browser terhadap backend nyata, lalu cocokkan dengan kriteria bagian 22. Jangan mengandalkan laporan agent.
6. Bila agent berhenti dan bertanya, itu disengaja: spesifikasi diam di titik itu. Jawab, dan tambahkan jawabannya ke dokumen ini.

### Peta dokumen

| Bagian | Isi | Dibaca saat |
| --- | --- | --- |
| 2 | Templat `CLAUDE.md` dan aturan kerja agent | Awal repo |
| 3 sampai 5 | Scope, stack, struktur, konvensi | FM0 |
| 6 sampai 9 | Klien API, autentikasi, rute, sistem desain | FM0 |
| 10 sampai 16 | Spesifikasi tiap layar | FM1 sampai FM4 |
| 17 dan 18 | Galat, konkurensi, waktu, bahasa, aksesibilitas | Sepanjang jalan |
| 19 sampai 20 | Tes, build, CI/CD, penerapan | FM0 dan FM4 |
| 21 sampai 23 | Milestone dengan prompt, kriteria selesai, risiko | Tiap milestone |

Dokumen ini spesifikasi, bukan kode. Nama komponen dan berkas bersifat arahan; agent boleh menyesuaikan selama perilaku layar, rute, dan penggunaan endpoint yang disebut tetap sama.

## 2. Aturan kerja untuk agent: templat CLAUDE.md frontend

Salin blok berikut apa adanya ke `CLAUDE.md` di akar repo `roster-web`. Isinya sengaja pendek karena dibaca agent di setiap sesi; detail ada di dokumen ini.

```markdown
# Crew Roster Manager, frontend (AeroDemo Airways, data fiktif)

Spesifikasi lengkap: docs/PRD-frontend.md. Kontrak backend: contract/openapi.json dan contract/CONTRACT.md. Baca bagian PRD yang relevan sebelum mengerjakan milestone.

## Perintah
- Pasang dependensi: pnpm install
- Dev server: pnpm dev (proxy /api ke backend lokal, lihat vite.config.ts)
- Tipe dari kontrak: pnpm gen:api
- Cek semua: pnpm check (lint + typecheck + unit + build)
- Unit dan komponen: pnpm test
- E2E: pnpm e2e (butuh backend demo berjalan)

## Aturan keras
1. Tipe request dan response berasal dari contract/openapi.json lewat pnpm gen:api. Jangan menulis tipe API dengan tangan dan jangan mengedit berkas hasil generate.
2. Komponen dan halaman tidak memanggil fetch atau klien HTTP langsung. Semua akses backend lewat lapisan api/ memakai interface XApi dengan implementasi XApiImpl (PRD bagian 5 dan 6).
3. Jangan mengarang endpoint, field, kode galat, atau aturan bisnis. Aturan roster hanya dihitung backend; frontend menampilkan pelanggaran dari API dan tidak menghitung ulang batas jam. Bila kontrak diam, berhenti dan tanya.
4. Semua waktu dari API adalah Instant UTC (ISO 8601 berakhiran Z). Tampilan memakai zona Asia/Jakarta lewat satu modul util waktu. Dilarang memformat tanggal di komponen secara ad hoc.
5. Token akses hanya di memori (Pinia). Token refresh hanya lewat mekanisme yang ditetapkan PRD bagian 7. Jangan menyimpan token di localStorage, log, atau URL.
6. Peran (ADMIN, SCHEDULER, CREW) menentukan apa yang tampil, tetapi izin sebenarnya dijaga backend. Jangan menganggap menyembunyikan tombol sebagai keamanan.
7. Semua teks antarmuka berbahasa Indonesia, disimpan di berkas pesan, bukan di dalam komponen. Pesan pelanggaran memakai teks dari API apa adanya.
8. Dependensi di luar daftar PRD bagian 4: tanya dulu.
9. Setiap layar punya tes komponen atau E2E sesuai PRD bagian 19. Perilaku baru tanpa tes tidak dianggap selesai.
10. Data fiktif saja. Jangan commit rahasia, URL internal, atau kata sandi nyata. Jangan push ke main.

## Gaya
- Vue 3 Composition API dengan <script setup lang="ts">, TypeScript strict, tanpa any.
- Satu fitur satu folder di src/features/<nama>; komponen bersama di src/shared.
- Kode, nama berkas, pesan commit: Inggris. Teks pengguna: Indonesia.
- Conventional Commits. Satu milestone = satu branch = satu PR.

## Selesai berarti
pnpm check hijau, E2E milestone hijau terhadap backend demo, kriteria milestone di PRD bagian 22 terpenuhi, README diperbarui.
```

### Aturan laporan dan bertanya

- Di akhir milestone agent menulis laporan pendek: apa yang dikerjakan, tes yang ditambahkan, hal yang menyimpang dari spesifikasi beserta alasannya, dan pertanyaan terbuka. Tanpa pujian diri, tanpa ringkasan langkah.
- Agent bertanya, bukan menebak, pada tiga keadaan: kontrak backend dan dokumen ini berbeda, perilaku layar tidak diatur dokumen ini, atau perlu dependensi baru.
- Agent tidak mengubah kontrak. Bila API kurang untuk sebuah layar, ia menulis kebutuhannya di laporan sebagai permintaan perubahan untuk backend dan menyiapkan layar sejauh yang bisa.

## 3. Ringkasan, scope, dan prioritas layar

Frontend adalah satu aplikasi web (Vue 3) untuk tiga peran: SCHEDULER menyusun dan menerbitkan roster, CREW melihat jadwalnya dan mengajukan cuti atau tukar jadwal, ADMIN mengelola data master. Dikerjakan 1 sampai 14 Februari 2027 (dua minggu, sekitar 30 jam per minggu) di atas kontrak backend `v1.0.0`. Layar disusun menurut prioritas supaya aplikasi tetap bisa didemokan bila waktu habis di tengah jalan.

### Tujuan demo

Seorang peninjau membuka URL publik, masuk sebagai `scheduler1`, melihat periode Januari 2027 dengan penanda pelanggaran, menugaskan kru ke pairing yang kosong, melihat penugasan ditolak dengan alasan berbahasa Indonesia, menjalankan auto-suggest, lalu menerbitkan periode. Kemudian masuk sebagai kru (`ad-1001`) dan melihat jadwal serta sisa batas jam pribadinya. Skenario ini harus berjalan tanpa penjelasan lisan.

### Layar dan prioritas

| Prioritas | Layar | Peran | Fitur backend | Bagian |
| --- | --- | --- | --- | --- |
| P0 | Login dan shell aplikasi | Semua | F4 | 10 |
| P0 | Kalender roster: periode, pairing, status slot, penanda pelanggaran | S, A | F2, F3, F6 | 11 |
| P0 | Penugasan manual: kandidat, dry-run, simpan, ganti, hapus, panel pelanggaran | S | F3 | 12 |
| P0 | Penerbitan: terbitkan, buka kembali, arsipkan | S, A | F3 | 12 |
| P0 | Jadwal pribadi kru, sisa batas jam, notifikasi | C | F5, F9 | 14 |
| P1 | Cuti: ajukan, setujui, tolak | C, S | F8 | 15 |
| P1 | Tukar jadwal: ajukan, terima, setujui | C, S | F8 | 15 |
| P1 | Auto-suggest solver: jalankan, pantau, terima usulan | S | F7 | 16 |
| P2 | Data master: kru, kualifikasi, kredensial, absensi, penerbangan, pairing, referensi, pengguna | A, S | F1, F2 | 13 |
| P2 | Log audit dan notifikasi perubahan bersamaan | A, S | F6 | 16 |
| P2 | Laporan beban kerja, unduh iCal | A, S, C | F10, F11 | 16 |

### Di luar scope

- Mode gelap, multibahasa selain Indonesia, PWA atau mode luring, aplikasi seluler asli, notifikasi push.
- Pembaruan waktu nyata lewat WebSocket. Notifikasi dan perubahan oleh rekan diambil lewat polling (bagian 17).
- Perhitungan aturan penerbangan di klien. Seluruhnya dari backend.
- Penyuntingan susunan leg pairing lewat seret dan lepas. Pairing dibuat dan diubah lewat formulir.
- Tata letak untuk layar di bawah 1280 px pada layar scheduler dan admin. Jadwal pribadi kru wajib nyaman dari 360 px.

### Urutan pemotongan bila waktu habis

Buang dari bawah: pengelolaan pengguna dan referensi, laporan, iCal, log audit, formulir pairing dan penerbangan, solver, tukar jadwal, cuti. P0 tidak pernah dipotong.

## 4. Stack, versi, dan struktur repositori

Stack mengikuti yang sudah dikuasai penulis (Vue.js) dan dipilih agar tipe API mengalir otomatis dari OpenAPI backend sampai ke komponen. Nomor versi tidak dipatok di dokumen ini; agent memilih versi stabil terbaru saat FM0 dan mencatat pilihan serta hasil pemeriksaan kecocokan di `docs/adr/0001-versions.md`.

### Stack

| Kebutuhan | Pilihan | Catatan |
| --- | --- | --- |
| Runtime dan paket | Node.js LTS, pnpm | `packageManager` dikunci di `package.json` |
| Kerangka | Vue 3 (Composition API, `<script setup>`) | Tanpa Options API |
| Bahasa | TypeScript, mode `strict` | Dilarang `any` tanpa komentar alasan |
| Build dan dev server | Vite | Proxy `/api` ke backend saat dev |
| Routing | Vue Router | Guard peran, bagian 7 dan 8 |
| State klien | Pinia | Hanya sesi dan preferensi UI; data server tidak disimpan di Pinia |
| Data server | TanStack Query untuk Vue (`@tanstack/vue-query`) | Cache, invalidasi, polling |
| Klien API | `openapi-typescript` dan `openapi-fetch` | Tipe dibangkitkan dari `contract/openapi.json` |
| Komponen UI | PrimeVue (mode bergaya, tema Aura) | Tabel, dialog, toast, pemilih tanggal. Kalender roster dibuat sendiri dengan CSS grid |
| Formulir | VeeValidate dengan Zod | Galat server dipetakan ke kolom |
| Waktu | `date-fns` dan `@date-fns/tz` | Satu modul `shared/util/time.ts` |
| Teks antarmuka | `vue-i18n` dengan satu locale `id` | Semua kalimat di berkas pesan |
| Utilitas | `@vueuse/core` | Polling, media query, debounce |
| Tes unit dan komponen | Vitest, Vue Test Utils, MSW | MSW memakai kontrak backend |
| Tes E2E | Playwright | Terhadap backend demo, bagian 19 |
| Mutu kode | ESLint (flat config, `eslint-plugin-vue`, `typescript-eslint`), Prettier, `vue-tsc`, `eslint-plugin-boundaries` | Gerbang CI bagian 20 |
| Kontainer | Docker, nginx | Hanya melayani berkas statis dan meneruskan `/api` |

Dependensi di luar daftar ini wajib ditanyakan dulu.

### Struktur repositori

```text
roster-web/
  CLAUDE.md
  contract/               openapi.json, CONTRACT.md (salinan dari backend, hanya dibaca)
  docs/                   PRD-frontend.md, adr/
  e2e/                    spesifikasi Playwright, fixture login, helper
  src/
    app/                  main.ts, App.vue, router/, layouts/, providers/
    api/                  client.ts, errors.ts, generated/schema.d.ts (hasil generate)
      <sumber>/           XApi.ts (interface), XApiImpl.ts (implementasi HTTP)
    features/
      auth/ periods/ roster/ assignments/ schedule/ leave/ swaps/
      solver/ crew/ flights/ pairings/ reference/ users/ audit/
      reports/ notifications/
        components/ composables/ views/ model/   (isi tiap fitur)
    shared/
      components/         komponen lintas fitur
      composables/        useApis, usePolling, usePermissions, ...
      util/               time.ts, format.ts, etag.ts
      i18n/               id.json
      styles/             tokens.css, base.css
    test/                 handler MSW, fixture data, setup Vitest
  Dockerfile  nginx.conf  vite.config.ts  playwright.config.ts
```

### Arah dependensi

`features/*` boleh mengimpor `shared/` dan `api/`; `shared/` tidak mengimpor `features/`; `api/` tidak mengimpor apa pun dari `features/` atau `shared/components`. Satu fitur boleh memakai fitur lain hanya lewat berkas `index.ts` miliknya (antarmuka publik fitur itu), tidak lewat jalur di dalam foldernya; halaman kalender roster, misalnya, memakai dialog penugasan dari `features/assignments/index.ts`. Aturan ini dijaga `eslint-plugin-boundaries` dan gagal di CI (bagian 20).

## 5. Konvensi kode dan arsitektur

Setiap data dari backend melewati enam lapisan yang sama, dan tiap lapisan hanya berbicara dengan tetangga di bawahnya. Pola ini meniru standar kerja tim penulis (service dipanggil lewat interface, bagian 5 PRD backend) di sisi klien: komponen bergantung pada kontrak `XApi`, bukan pada cara kontrak itu dipenuhi.

*Diagram: Komponen hanya mengenal interface XApi, tidak pernah HTTP (lapisan frontend · 6 lapisan)*

Interface `XApi` dan `XApiImpl` memungkinkan tes komponen memakai fake tanpa jaringan, dan tes E2E memakai implementasi nyata, tanpa mengubah satu pun komponen.

### Aturan lapisan

| Topik | Aturan |
| --- | --- |
| Penamaan akses API | Satu sumber daya satu interface: `AssignmentApi` di `AssignmentApi.ts`, implementasi `AssignmentApiImpl` di `AssignmentApiImpl.ts`, folder sama di `src/api/<sumber>/`. Tidak ada kelas `*Impl` yang diimpor di luar `src/app/providers/apis.ts` dan tes yang memang menguji implementasinya |
| Penyuntikan | `useApis()` mengembalikan semua interface lewat `provide` dan `inject`. Tes menyediakan fake lewat opsi mount atau `app.provide` |
| Data server | Hanya lewat TanStack Query. Pinia tidak menyimpan hasil API. Kunci query dibuat oleh pabrik per fitur, misalnya `assignmentKeys.byPeriod(periodId)` |
| Mutasi | Tiap `useXMutation` mendaftarkan kunci yang diinvalidasi sesudah sukses (tabel di bagian 17). Pembaruan optimistis hanya untuk menandai notifikasi dibaca |
| State UI | Pinia hanya untuk sesi (bagian 7) dan preferensi (misalnya mode tampilan kalender). Filter, periode terpilih, dan pairing terpilih disimpan di query string rute agar tautan bisa dibagikan |
| Tipe API | Alias di `src/api/types.ts` dari `components['schemas']`. Komponen mengimpor alias itu, tidak mengimpor `generated/` langsung |
| Galat | Semua kegagalan HTTP menjadi `ApiError` (`status`, `code`, `message`, `requestId`, `details`, `violations`, `currentVersion`). Komponen tidak menafsirkan respons mentah |
| Versi sumber daya | `XApiImpl` mengirim `If-Match` dari field `version` yang dibaca terakhir lewat helper `ifMatch(version)`. UI selalu mengirim versi yang ia tampilkan, tidak pernah versi terbaru dari cache lain |
| Idempotensi | Kunci `Idempotency-Key` dibuat dengan `crypto.randomUUID()` sekali per niat pengguna (saat dialog dibuka) dan dipakai ulang pada percobaan ulang, tidak dibuat ulang tiap klik |
| Komponen | `<script setup lang="ts">`; props dan emits bertipe; tidak ada logika bisnis di templat; komponen yang melewati sekitar 250 baris dipecah |
| Gaya | Token CSS di `tokens.css`; gaya terlingkup per komponen; tidak ada warna atau ukuran ditulis langsung di komponen selain lewat token |
| Nama berkas | Komponen `PascalCase.vue`, composable `useXxx.ts`, util `camelCase.ts`, folder `kebab-case` |

### Keputusan yang diambil

| Keputusan | Alasan |
| --- | --- |
| TanStack Query, bukan Pinia, untuk data server | Cache, status muat, polling, dan invalidasi sudah ada; menulis ulang di Pinia menggandakan kode dan memunculkan data basi |
| Tidak menghitung aturan di klien | Satu sumber kebenaran. Klien menampilkan `violations` dari API apa adanya, sehingga tidak bisa berbeda dari backend |
| Polling, bukan WebSocket | Backend tidak menyediakan push. Polling 60 detik untuk notifikasi dan pemeriksaan audit sudah cukup untuk demo |
| Kalender dibuat sendiri | Pustaka kalender umum tidak cocok untuk papan pairing kru dengan banyak slot per hari; CSS grid lebih mudah dikendalikan dan diuji |
| Satu locale, tetap memakai `vue-i18n` | Menjaga teks di luar komponen dan memudahkan penelaahan bahasa tanpa mencari di kode |

## 6. Kontrak API dan klien yang dibangkitkan dari OpenAPI

Kontrak backend adalah sumber kebenaran: semua tipe, jalur, dan kode galat berasal dari `contract/openapi.json`, dan frontend tidak boleh melampauinya. Backend membekukan kontrak di akhir minggu 5 (`v0.5.0`); sesudahnya hanya penambahan yang kompatibel, dan perubahan yang merusak hanya lewat `/api/v2`.

### Alur kontrak

1. `contract/openapi.json` dan `contract/CONTRACT.md` disalin dari repo backend; ini satu-satunya masukan dari backend.
2. `pnpm gen:api` menjalankan `openapi-typescript contract/openapi.json -o src/api/generated/schema.d.ts`. Berkas hasil di-commit supaya diff kontrak terlihat di PR, dan tidak diedit tangan.
3. CI menjalankan `pnpm gen:api` lalu `git diff --exit-code`; bila berubah, build gagal. Itu memaksa tipe selalu sinkron dengan kontrak yang di-commit.
4. Bila backend merilis versi baru, salin kontrak baru, jalankan `pnpm gen:api`, perbaiki kesalahan tipe yang muncul, dan catat perubahan di `docs/adr/`.

### Klien HTTP

Satu klien `openapi-fetch` dibuat di `src/api/client.ts` dengan `baseUrl` dari `VITE_API_BASE_URL` (default `/api/v1`). Klien dipasangi tiga middleware, berurutan:

| Middleware | Tugas |
| --- | --- |
| Autentikasi | Menambah `Authorization: Bearer <accessToken>` dari sesi untuk semua jalur selain `/auth/login` dan `/auth/refresh` |
| Penelusuran | Menambah `X-Request-Id` baru (UUID) di setiap permintaan dan menyimpan nilai respons untuk ditampilkan di galat |
| Pemulihan | Pada 401 `UNAUTHENTICATED`, memicu refresh sekali (bagian 7), lalu mengulang permintaan asal satu kali; bila refresh gagal, mengakhiri sesi |

Semua respons non-2xx dikonversi menjadi `ApiError` di satu tempat (`src/api/errors.ts`), mengikuti bentuk galat backend:

```json
{
  "status": 422,
  "code": "ASSIGNMENT_REJECTED",
  "message": "Penugasan ditolak karena ada 1 pelanggaran ERROR.",
  "requestId": "b1c6f0d2-1a5e-4f0a-9b0e-3c1d2a7f9e11",
  "timestamp": "2027-01-05T03:15:00Z",
  "details": [ { "field": "crewMemberId", "issue": "tidak ditemukan" } ],
  "violations": [ { "code": "REST_TOO_SHORT", "severity": "ERROR", "message": "..." } ]
}
```

`details` dan `violations` hanya ada bila relevan; `VERSION_CONFLICT` membawa `currentVersion`.

### Antarmuka XApi per kelompok endpoint

Satu interface per tag OpenAPI. Nama metode mengikuti pola kata kerja plus objek, dan semua mengembalikan tipe hasil generate atau melempar `ApiError`.

| Interface | Tag backend | Metode utama |
| --- | --- | --- |
| `AuthApi` | `auth` | `login`, `refresh`, `logout`, `me` |
| `UserApi` | `users` | `list`, `get`, `create`, `update` |
| `ReferenceApi` | `reference` | `airports`, `aircraftTypes`, `setComplements`, dan ubah |
| `CrewApi` | `crew` | `list`, `get`, `create`, `update`, `qualifications`, `credentials`, `absences` |
| `PeriodApi` | `roster-periods` | `list`, `get`, `create`, `summary`, `violations`, `publish`, `reopen`, `archive` |
| `FlightApi` | `flights` | `list`, `get`, `create`, `update`, `remove` |
| `PairingApi` | `pairings` | `list`, `get`, `create`, `replaceLegs`, `remove`, `candidates` |
| `AssignmentApi` | `assignments` | `list`, `validate`, `create`, `replaceCrew`, `remove` |
| `ScheduleApi` | `schedule` | `mySchedule`, `myLimits`, `myCalendarFile`, `crewSchedule`, `crewLimits` |
| `AuditApi` | `audit` | `list`, `get` |
| `LeaveApi` | `leave` | `create`, `list`, `get`, `approve`, `reject`, `cancel` |
| `SwapApi` | `swaps` | `create`, `list`, `get`, `accept`, `decline`, `cancel`, `approve`, `reject` |
| `SolverApi` | `solver` | `start`, `history`, `get`, `suggestions`, `accept`, `cancel` |
| `NotificationApi` | `notifications` | `list`, `markRead`, `markAllRead` |
| `ReportApi` | `reports`, `ops` | `workload`, `resetDemoData` |

### Hal yang ditangani di klien, bukan di komponen

- **Paging.** Semua daftar memakai `?page=&size=&sort=` dan menerima `{ content, page }`. Helper `usePagedQuery` memetakan ke komponen tabel; `size` maksimal 200.
- **ETag dan `If-Match`.** Setiap sumber daya yang bisa diubah memuat `version`. `XApiImpl` menerimanya sebagai argumen eksplisit dan mengirim `If-Match: "<version>"`. Tanpa header, backend membalas 428.
- **Unduhan iCal.** `GET /me/schedule.ics` mengembalikan `text/calendar`; `ScheduleApiImpl.myCalendarFile` membaca sebagai `Blob` dan memicu unduhan, bukan mem-parse JSON.
- **Format angka dari backend.** `flightMinutes` dan sejenisnya berupa menit bulat; pelanggaran memuat `actual` dan `limit` dalam jam desimal dengan `unit = HOURS`. Format tampilan ada di `shared/util/format.ts` (bagian 18).

## 7. Autentikasi, sesi, dan peran di frontend

Backend mengembalikan access token (JWT, berlaku 15 menit) dan refresh token (berlaku 7 hari, diputar tiap pemakaian) di body JSON, bukan di cookie. Karena memutar token yang sudah dipakai mencabut seluruh rantai sesi pengguna, bagian paling berisiko di frontend adalah dua permintaan yang me-refresh bersamaan; seluruh desain di bawah menghindarinya.

### Penyimpanan token

| Token | Disimpan di | Alasan |
| --- | --- | --- |
| Access token | Memori (Pinia, tidak dipersistenkan) | Tidak bisa dibaca skrip lain dari penyimpanan; hilang saat muat ulang dan dipulihkan lewat refresh |
| Refresh token | `sessionStorage` kunci `roster.refresh` | Bertahan saat muat ulang tab, hilang saat tab ditutup, dan tidak dibagi antartab sehingga dua tab tidak berlomba memutar token yang sama |

Pilihan `sessionStorage` adalah kompromi karena backend tidak menyediakan cookie `HttpOnly`; risikonya dicatat di bagian 23. Mitigasinya: tanpa `v-html`, CSP ketat dari nginx (bagian 20), dan deteksi pemakaian ulang di backend. Token tidak pernah ditulis ke `localStorage`, URL, atau log.

### Alur sesi

1. **Masuk.** `POST /auth/login` dengan `{ username, password }`. Sukses: simpan access token di memori dan refresh token di `sessionStorage`, simpan `user` dari respons, lalu arahkan ke tujuan semula (`?redirect=`) atau ke halaman awal peran.
2. **Mulai aplikasi.** Bila `roster.refresh` ada, tampilkan layar muat, panggil `/auth/refresh`, lalu `/auth/me`; bila gagal, hapus dan tampilkan login. Bila tidak ada, tampilkan login.
3. **Refresh terjadwal.** Dari `expiresInSeconds` pada respons, pasang pewaktu untuk me-refresh 60 detik sebelum kedaluwarsa selama tab terlihat.
4. **Refresh karena 401.** Bila permintaan dijawab 401 `UNAUTHENTICATED`, panggil refresh lalu ulangi permintaan itu satu kali.
5. **Satu penerbangan.** Semua refresh melewati satu `Promise` bersama (single-flight): bila ada refresh berjalan, pemanggil lain menunggu hasil yang sama dan tidak mengirim permintaan baru. Pasangan token baru ditulis atomik sebelum promise selesai.
6. **Gagal refresh.** Hapus sesi, bersihkan cache TanStack Query, arahkan ke `/login?redirect=<jalur>` dengan toast “Sesi berakhir, silakan masuk lagi”.
7. **Keluar.** `POST /auth/logout` dengan refresh token; apa pun hasilnya, hapus sesi lokal dan cache.

### Kasus galat di formulir masuk

| Respons | Tampilan |
| --- | --- |
| 401 `INVALID_CREDENTIALS` | Pesan dari API, di atas formulir. Tidak menyebut kolom mana yang salah |
| 423 `ACCOUNT_LOCKED` | Pesan dari API; tombol masuk dinonaktifkan 15 detik untuk mencegah percobaan beruntun |
| 429 `RATE_LIMITED` | “Terlalu banyak percobaan” dan menunggu sesuai header `Retry-After` |
| 400 `VALIDATION_FAILED` | Pesan di bawah kolom yang bersangkutan |
| Jaringan putus | “Tidak dapat menghubungi server” dengan tombol coba lagi |

### Peran dan kemampuan

Peran berasal dari `/auth/me` (`role`, `crewMemberId`). Satu composable `usePermissions()` mengubah peran menjadi kemampuan bernama, sehingga komponen bertanya “bolehkah mempublikasikan?”, bukan “apakah peran saya SCHEDULER?”. Tabel ini mengikuti matriks backend (bagian 14 PRD backend); bila berbeda, backend yang benar.

| Kemampuan | ADMIN | SCHEDULER | CREW |
| --- | --- | --- | --- |
| `viewDraftRoster`, `viewViolations`, `viewAudit`, `viewReports` | Ya | Ya | Tidak |
| `editAssignments`, `runValidation`, `runSolver`, `publishPeriod` | Tidak | Ya | Tidak |
| `reopenPeriod` | Ya | Tidak | Tidak |
| `archivePeriod` | Ya | Ya | Tidak |
| `editPeriodFlightsPairings`, `editAbsences` | Ya | Ya | Tidak |
| `editCrewData`, `editReference`, `manageUsers`, `resetDemoData` | Ya | Tidak | Tidak |
| `approveLeave`, `approveSwap` | Tidak | Ya | Tidak |
| `requestLeave`, `requestSwap`, `viewMySchedule` | Tidak | Tidak | Ya |

Kemampuan dipakai untuk menyembunyikan tombol dan menu, bukan untuk keamanan. Bila API tetap membalas 403 `FORBIDDEN` (peran berubah di tengah sesi), tampilkan “Anda tidak punya izin untuk aksi ini” dan muat ulang `/auth/me`.

### Penjaga rute

- Setiap rute memuat `meta.roles`. Sebelum masuk, penjaga global memeriksa sesi (belum masuk menuju `/login?redirect=`) lalu peran (peran salah menuju halaman `/forbidden` dengan tombol kembali ke halaman awal).
- Halaman awal: SCHEDULER dan ADMIN menuju `/roster`; CREW menuju `/me`.
- Akun CREW yang `crewMemberId`-nya kosong tetap bisa masuk; `/me` menampilkan keadaan kosong “Akun ini belum terhubung ke data kru” saat API membalas 404.
- Objek milik kru lain dijawab backend dengan 404 (bukan 403). Layar detail menampilkan halaman “Tidak ditemukan” yang sama untuk keduanya.

### Akun demo di halaman masuk

Bila `VITE_DEMO_HINTS=true`, halaman masuk menampilkan tiga tombol “Isi akun demo” (admin, `scheduler1`, `ad-1001`) yang hanya mengisi kolom nama pengguna. Kata sandi demo dibaca pengguna dari README backend; tidak ditulis di kode atau bundel.

## 8. Peta rute dan navigasi

Aplikasi punya 22 rute; periode roster yang sedang dikerjakan ada di jalur, sedangkan filter, tanggal, dan pairing terpilih ada di query string sehingga setiap tampilan bisa dibagikan lewat tautan. Mode riwayat Vue Router memakai `createWebHistory`, dan nginx mengembalikan `index.html` untuk jalur yang tidak dikenal (bagian 20).

### Tabel rute

| Rute | Halaman | Peran | Bagian |
| --- | --- | --- | --- |
| `/login` | Masuk | Publik | 10 |
| `/forbidden`, `/404` | Tidak diizinkan, tidak ditemukan | Semua | 10 |
| `/` | Pengalihan ke halaman awal peran | Semua | 7 |
| `/periods` | Daftar periode, buat periode, ringkasan | S, A | 11 |
| `/periods/:periodId/roster` | Kalender roster, panel detail pairing, panel pelanggaran, aksi penerbitan | S, A | 11, 12 |
| `/periods/:periodId/violations` | Semua pelanggaran periode dengan filter | S, A | 12 |
| `/periods/:periodId/solver` | Auto-suggest: riwayat run, usulan, terima | S | 16 |
| `/me` | Jadwal pribadi, sisa batas jam | C | 14 |
| `/me/leave` | Cuti saya: ajukan, daftar, batalkan | C | 15 |
| `/me/swaps` | Tukar jadwal saya: ajukan, terima, tolak, batalkan | C | 15 |
| `/leave` | Antrean cuti untuk disetujui | S | 15 |
| `/swaps` | Antrean tukar jadwal untuk disetujui | S | 15 |
| `/crew`, `/crew/:crewId` | Daftar kru dan detail (profil, kualifikasi, kredensial, absensi, jadwal dan batas) | A, S | 13 |
| `/flights` | Penerbangan per periode | A, S | 13 |
| `/reference` | Bandara dan tipe pesawat beserta komplemen | A (ubah), S (lihat) | 13 |
| `/users` | Pengguna | A | 13 |
| `/audit` | Log audit dengan filter | A, S | 16 |
| `/reports/workload` | Laporan beban kerja per periode | A, S | 16 |
| `/notifications` | Semua notifikasi | Semua | 14 |

`/roster` (tanpa periode) adalah pintasan: mengalihkan ke periode `DRAFT` terbaru, atau ke yang terbaru bila tidak ada `DRAFT`, dan menampilkan keadaan kosong bila belum ada periode.

### Konvensi tautan

- Parameter jalur wajib UUID; nilai yang bukan UUID atau yang dijawab 404 menampilkan halaman `/404`.
- Query string yang dipakai bersama: `date` (`YYYY-MM-DD`, hari yang dipusatkan di kalender), `view` (`board` atau `list`), `pairing` (id pairing yang panelnya terbuka), `crew` (id kru yang disorot), `severity` (`ERROR` atau `WARNING`), `code`, `page`, `size`, `sort`. Nilai yang tidak valid dibuang diam-diam dan diganti nilai awal.
- Menutup panel menghapus `pairing` dari query, bukan menambah entri riwayat; membuka panel menambah entri sehingga tombol kembali menutupnya.
- Semua tautan internal memakai nama rute (`router.push({ name: 'period-roster', params, query })`), tidak menyusun string jalur.

### Kerangka navigasi

Kiri: bilah samping yang bisa dilipat. Atas: pemilih periode (hanya layar bersifat periode), lonceng notifikasi dengan jumlah belum dibaca, nama pengguna dan peran, tombol keluar. Isi bilah samping mengikuti peran:

| Peran | Menu (berurutan) |
| --- | --- |
| SCHEDULER | Roster, Periode, Cuti, Tukar jadwal, Kru, Penerbangan, Referensi (lihat), Audit, Laporan |
| ADMIN | Roster (baca), Periode, Kru, Penerbangan, Referensi, Pengguna, Audit, Laporan |
| CREW | Jadwal saya, Cuti saya, Tukar jadwal saya |

Menu yang tidak berlaku untuk peran tidak dirender, bukan dinonaktifkan. Menu yang rutenya belum selesai pada milestone berjalan juga tidak dirender (bendera per fitur di `app/featureFlags.ts`), sehingga demo tidak pernah menampilkan halaman setengah jadi.

## 9. Sistem desain dan komponen bersama

Tampilan harus tenang dan padat informasi, seperti alat operasional, bukan situs pemasaran: tabel dan kalender yang mudah dipindai, warna hanya untuk makna (status dan tingkat pelanggaran), dan tidak ada dekorasi yang bersaing dengan data. PrimeVue menyediakan komponen dasar; kustomisasi dilakukan lewat token, bukan menimpa kelas komponen.

### Token

Semua nilai visual ada di `src/shared/styles/tokens.css` sebagai variabel CSS, dan tema PrimeVue (Aura) dipetakan ke variabel yang sama. Komponen hanya memakai variabel ini.

| Kelompok | Token | Aturan |
| --- | --- | --- |
| Warna dasar | `--c-bg`, `--c-surface`, `--c-border`, `--c-text`, `--c-text-muted` | Kontras teks terhadap latar minimal 4,5 banding 1 |
| Warna aksi | `--c-primary`, `--c-primary-contrast` | Satu warna aksen; tombol utama hanya satu per layar |
| Warna makna | `--c-error`, `--c-warning`, `--c-success`, `--c-info`, tiap warna dengan varian `-bg` dan `-text` | Hanya untuk status dan pelanggaran; tidak untuk dekorasi |
| Tipografi | `--font-sans` (susunan huruf sistem), `--text-xs` 12, `--text-sm` 14 (isi), `--text-md` 16, `--text-lg` 20, `--text-xl` 24 | Angka tabel memakai `font-variant-numeric: tabular-nums` |
| Jarak | Kelipatan 4 px: `--space-1` sampai `--space-8` | Jarak antar bagian layar 24 px |
| Bentuk | `--radius` 8 px, `--shadow-1` untuk menu dan dialog saja | Kartu memakai batas, bukan bayangan |
| Gerak | Transisi 150 ms untuk panel dan hover; hormati `prefers-reduced-motion` | Tidak ada animasi yang menahan pengguna |

Warna tidak pernah menjadi satu-satunya penanda. Setiap status dan tingkat pelanggaran selalu memakai ikon dan teks di samping warna.

### Label dan nada status

Komponen `StatusBadge` memetakan nilai enum dari API ke label Indonesia dan nada warna. Peta ini hidup di satu berkas `shared/util/statusLabels.ts`; komponen tidak menulis label sendiri.

| Enum | Nilai: label (nada) |
| --- | --- |
| Periode | `DRAFT`: Draf (netral); `PUBLISHED`: Terbit (sukses); `ARCHIVED`: Arsip (netral pudar) |
| Cuti | `PENDING`: Menunggu (info); `APPROVED`: Disetujui (sukses); `REJECTED`: Ditolak (galat); `CANCELLED`: Dibatalkan (netral) |
| Tukar jadwal | `PENDING_PEER`: Menunggu rekan (info); `PENDING_SCHEDULER`: Menunggu scheduler (info); `APPROVED`: Disetujui (sukses); `REJECTED`: Ditolak (galat); `CANCELLED`: Dibatalkan (netral); `EXPIRED`: Kedaluwarsa (netral) |
| Solver run | `QUEUED`: Antre (netral); `RUNNING`: Berjalan (info); `SUCCEEDED`: Berhasil (sukses); `INFEASIBLE`: Tidak ada solusi (peringatan); `TIMEOUT`: Waktu habis (peringatan); `FAILED`: Gagal (galat); `CANCELLED`: Dibatalkan (netral) |
| Pelanggaran | `ERROR`: Galat (ikon silang, nada galat); `WARNING`: Peringatan (ikon segitiga, nada peringatan) |

### Komponen bersama

Komponen berikut ada di `src/shared/components/` dan dipakai lintas fitur. Fitur tidak membuat versi sendiri.

| Komponen | Fungsi dan kontrak |
| --- | --- |
| `AppShell` | Kerangka bagian 8: bilah samping, bilah atas, slot isi, penampung toast |
| `PeriodPicker` | Memilih periode; menulis `periodId` ke rute |
| `StatusBadge` | Props `kind` (period, leave, swap, solver) dan `value`; menampilkan label dan nada dari peta status |
| `SeverityBadge`, `ViolationItem`, `ViolationList` | Menampilkan `violations[]` dari API: ikon, kode, pesan Indonesia dari backend, nama kru, jendela waktu. Daftar bisa dikelompokkan per kru atau per kode (bagian 12) |
| `LimitMeter` | Batang pemakaian terhadap batas (props `used`, `limit`, `unit`); berubah ke nada peringatan pada 90 persen atau lebih (hanya untuk warna, sama dengan bawaan `warn-threshold-percent` backend; pelanggaran tetap ditentukan backend), dan ke nada galat pada 100 persen |
| `TimeText`, `DateText`, `DurationText` | Satu-satunya cara menampilkan instan, tanggal, dan durasi (bagian 18) |
| `PagedTable` | Pembungkus `DataTable` PrimeVue dengan paging sisi server, urutan, status muat, dan keadaan kosong |
| `ConfirmDialog` | Konfirmasi dengan judul, isi, dan tombol aksi bernama (bukan “Ya” atau “Tidak”) |
| `ReasonDialog` | Dialog dengan satu kolom alasan wajib, panjang menurut kontrak (misalnya `changeReason` 5 sampai 200 karakter, `reopen` `reason`, `reject` `note`) |
| `VersionConflictDialog` | Muncul pada 409 `VERSION_CONFLICT`, bagian 17 |
| `EmptyState`, `ErrorState`, `LoadingSkeleton` | Tiga keadaan wajib di setiap layar data. `ErrorState` menampilkan pesan dan `requestId`, dan tombol coba lagi |
| `FormField` | Label, kontrol, pesan galat, dan teks bantu dengan atribut ARIA yang benar |
| `NotificationBell` | Jumlah belum dibaca dan daftar singkat, bagian 14 |
| `UnsavedChangesGuard` | Memperingatkan sebelum meninggalkan formulir yang berubah |

### Tata letak dan responsivitas

| Lebar | Perilaku |
| --- | --- |
| 1280 px ke atas | Tata letak penuh untuk layar scheduler dan admin; panel detail muncul di sisi kanan kalender |
| 768 sampai 1279 px | Dapat dipakai dengan gulir; panel detail menjadi laci yang menutupi kalender; spanduk “Layar ini paling nyaman di lebar 1280 px ke atas” |
| Di bawah 768 px | Hanya layar kru (`/me`, `/me/leave`, `/me/swaps`, `/notifications`) yang dirancang; bilah samping menjadi menu laci |

### Keadaan layar

Setiap layar yang memuat data menangani empat keadaan: memuat (kerangka, bukan spinner penuh), kosong (kalimat yang menjelaskan dan tombol aksi bila ada), galat (`ErrorState`), dan berhasil. Tombol aksi yang memicu mutasi dinonaktifkan dan menampilkan penanda muat selama permintaan berjalan, untuk mencegah klik ganda.

## 10. Layar login dan shell aplikasi

Layar pertama yang dilihat peninjau harus bekerja tanpa penjelasan dan tidak pernah membocorkan alasan login gagal. Shell adalah kerangka yang membungkus semua layar lain.

### Halaman masuk (`/login`)

| Aspek | Spesifikasi |
| --- | --- |
| Endpoint | `POST /auth/login`; setelah sukses `GET /auth/me` bila `user` pada respons tidak lengkap |
| Kolom | Nama pengguna (wajib, tanpa spasi di tepi), kata sandi (wajib, dengan tombol lihat/sembunyikan). Atribut `autocomplete` `username` dan `current-password`. Panjang kata sandi tidak divalidasi di klien |
| Perilaku | Fokus awal di nama pengguna; Enter mengirim; tombol dinonaktifkan dan menampilkan penanda muat selama permintaan; galat tampil di wilayah `aria-live="polite"` di atas formulir |
| Tujuan sesudah masuk | Nilai `?redirect=` bila diawali satu `/` dan bukan `//` atau skema (cegah pengalihan terbuka); selain itu halaman awal peran |
| Sudah masuk | Membuka `/login` dengan sesi aktif langsung mengalihkan ke halaman awal |
| Galat | Tabel bagian 7 |
| Demo | Tombol isi akun demo bila `VITE_DEMO_HINTS=true`; spanduk “Aplikasi demo, seluruh data fiktif” |

### Shell

| Bagian | Spesifikasi |
| --- | --- |
| Bilah samping | Menu menurut peran (bagian 8); bisa dilipat, keadaan lipat disimpan di Pinia dan `localStorage` (preferensi UI, bukan token); menu aktif ditandai dan memakai `aria-current="page"` |
| Bilah atas | Pemilih periode pada rute berperiode, `NotificationBell`, nama pengguna dengan lencana peran, menu keluar |
| Notifikasi | `GET /notifications?unread=true&size=1` tiap 60 detik selama tab terlihat; jumlah belum dibaca diambil dari `page.totalElements`. Polling berhenti saat tab tersembunyi dan menyala lagi dengan satu pengambilan saat tab kembali terlihat |
| Judul dokumen | `<nama halaman> · Crew Roster`, diperbarui tiap rute; halaman berperiode memuat nama periode |
| Toast | Sukses hilang sendiri dalam 4 detik; galat bertahan sampai ditutup. Galat `INTERNAL_ERROR` menampilkan “Terjadi kesalahan tak terduga” beserta `requestId` sebagai kode rujukan yang bisa disalin |
| Penyangga galat | `onErrorCaptured` di `AppShell` menampilkan `ErrorState` bila komponen anak melempar galat render, tanpa menjatuhkan seluruh aplikasi |
| Tanpa jaringan | `useOnline` dari `@vueuse/core`; spanduk “Tidak ada koneksi” muncul dan mutasi dinonaktifkan sampai koneksi kembali |
| Fokus dan pembaca layar | Tautan “Lompat ke isi” sebagai elemen pertama; setelah pindah rute fokus dipindahkan ke judul halaman |

### Halaman `/forbidden` dan `/404`

Keduanya halaman pendek dengan satu kalimat penjelasan dan satu tombol kembali ke halaman awal. `/forbidden` dipakai bila penjaga rute menolak peran; `/404` dipakai bagi rute tidak dikenal, parameter jalur yang bukan UUID, dan objek yang dijawab API dengan 404, sebab untuk kru jawaban 404 juga menutupi objek kru lain.

### Tes layar ini

- Komponen: login sukses, login gagal tiap kode galat di tabel bagian 7, pengalihan `?redirect=` yang aman dan yang tidak aman, tombol dinonaktifkan saat memuat.
- Komponen: `AppShell` menampilkan menu sesuai tiap peran dan tidak menampilkan menu peran lain.
- E2E: masuk sebagai tiga peran dan mendarat di halaman awal yang benar; keluar menghapus sesi dan memblokir tombol kembali ke halaman terlindungi.

## 11. Layar kalender roster scheduler

Ini layar utama aplikasi dan inti demo: scheduler melihat seluruh roster sebulan, melihat di mana pelanggaran dan slot kosong berada, dan masuk ke satu pairing untuk menugaskan kru. Rute `/periods/:periodId/roster`, peran SCHEDULER (aksi penuh) dan ADMIN (baca, ditambah buka kembali dan arsip).

### Sumber data

Papan dibangun dari beberapa permintaan yang di-cache TanStack Query; layar tidak menghitung aturan apa pun, hanya menata data.

| Kebutuhan | Endpoint | Catatan |
| --- | --- | --- |
| Detail periode dan status | `GET /roster-periods/{id}` | Memuat `version` untuk aksi terbit dan arsip |
| Ringkasan | `GET /roster-periods/{id}/summary` | Jumlah pairing, slot total dan terisi, jumlah `ERROR` dan `WARNING` |
| Pairing periode | `GET /pairings?periodId=` (size 200) | Dipakai Daftar pairing dan penempatan di Papan |
| Penugasan periode | `GET /assignments?periodId=` (size 200) | Siapa di slot mana; dasar Papan kru |
| Kru aktif | `GET /crew-members?status=ACTIVE&size=200` | Baris Papan kru, dikelompokkan menurut posisi |
| Tipe pesawat dan komplemen | `GET /aircraft-types` | Jumlah slot per posisi tiap pairing |
| Pelanggaran | `GET /roster-periods/{id}/violations` | Penanda pada sel, pairing, dan kru; diambil ulang sesudah setiap perubahan penugasan |

Bila item `GET /pairings` pada `openapi.json` sudah memuat ringkasan slot terisi, pakai itu dan lewati penghitungan dari `assignments`. Bila ada kebutuhan data yang tidak bisa dipenuhi endpoint di atas, agent mencatatnya sebagai permintaan perubahan untuk backend (bagian 2) dan tidak menambal di klien.

### Kepala layar

- Nama periode, rentang tanggal, `StatusBadge`.
- Empat angka dari `summary`: pairing, slot terisi dari total, jumlah `ERROR`, jumlah `WARNING`. Angka `ERROR` memakai nada galat bila lebih dari nol; mengkliknya membuka panel pelanggaran terfilter.
- Aksi menurut status dan peran: **Terbitkan** (SCHEDULER, `DRAFT`), **Buka kembali** (ADMIN, `PUBLISHED`), **Arsipkan** (ADMIN dan SCHEDULER, `PUBLISHED`), **Auto-suggest** (SCHEDULER, `DRAFT`, menuju `/periods/:periodId/solver`), **Periksa ulang** (mengambil ulang pelanggaran dan ringkasan). Alur tiap aksi ada di bagian 12.
- Pengalih tampilan `view`: **Papan kru** dan **Daftar pairing**.

### Tampilan Papan kru (`view=board`)

Matriks dengan baris kru dan kolom tanggal, tampilan yang paling dikenal dalam perangkat penjadwalan kru.

| Aspek | Spesifikasi |
| --- | --- |
| Baris | Kru aktif, dikelompokkan per posisi dengan urutan CAPTAIN, FIRST\_OFFICER, PURSER, FLIGHT\_ATTENDANT; judul kelompok dengan jumlah; kolom pertama (nama dan nomor pegawai) menempel saat gulir mendatar |
| Kolom | Satu kolom per tanggal periode dalam zona `Asia/Jakarta`; header memuat tanggal dan singkatan hari; akhir pekan diarsir tipis; baris header menempel saat gulir menurun |
| Sel terisi | Kode singkat pairing (misalnya `014` dari `P2701-014`). Pairing yang melewati tengah malam atau lebih dari sehari mengisi semua tanggal yang disentuhnya; sel lanjutan memakai gaya bersambung tanpa label ulang |
| Sel absensi | Singkatan jenis absensi (`CT` cuti tahunan, `SK` sakit, `LT` pelatihan, `LN` lainnya) dengan latar abu-abu; dimuat belakangan dari absensi tiap kru dan boleh tertunda tanpa memblokir papan |
| Penanda pelanggaran | Titik kecil di sudut sel: merah bila ada `ERROR`, kuning bila hanya `WARNING`, berdasarkan `assignmentIds` dan jendela waktu pada pelanggaran. Pelanggaran yang tidak menempel pada sel (misalnya batas bulanan) tampil di akhir baris kru sebagai ikon dengan jumlahnya |
| Interaksi | Klik sel terisi membuka panel pairing (`pairing=<id>`); klik nama kru menyorot barisnya (`crew=<id>`) dan memfilter panel pelanggaran ke kru itu; sel kosong tidak interaktif |
| Filter | Pilih posisi, “hanya kru dengan pelanggaran”, pencarian nama atau nomor pegawai |
| Legenda | Di bawah papan: sel terisi, bersambung, absensi, titik merah, titik kuning |
| Keterbacaan | Setiap sel punya `aria-label` berisi kru, tanggal, dan isi; navigasi papan dengan tombol panah sebagai grid yang dapat difokus |

Penugasan tidak dilakukan lewat seret dan lepas di papan; itu di luar scope (bagian 3). Penugasan selalu lewat panel pairing.

### Tampilan Daftar pairing (`view=list`)

Tabel `PagedTable` (diurutkan menurut keberangkatan pertama, naik) dengan kolom:

| Kolom | Isi |
| --- | --- |
| Kode | Kode pairing |
| Tanggal | Tanggal dan jam keberangkatan pertama dalam WIB |
| Rute | Rangkaian bandara leg, misalnya `CGK-SUB-CGK` |
| Tipe pesawat | Kode tipe |
| Base | Kode bandara base |
| Slot | Terisi dari total, dengan batang mini; nada peringatan bila ada slot kosong |
| Pelanggaran | Jumlah `ERROR` dan `WARNING` yang melibatkan pairing itu |

Filter: “hanya yang belum penuh” (memakai `unfilled=true` pada API), “hanya yang bermasalah”, tipe pesawat, base, rentang tanggal. Klik baris membuka panel pairing.

### Halaman daftar periode (`/periods`)

Tabel periode (nama, rentang, status, aksi “Buka roster”). Tombol **Buat periode** (SCHEDULER dan ADMIN) membuka dialog dengan `name`, `startDate`, `endDate` (pemilih rentang tanggal) lalu `POST /roster-periods`. Galat `DUPLICATE_RESOURCE` (rentang tumpang tindih periode lain) tampil di bawah kolom tanggal dengan pesan dari API. Setelah sukses, buka roster periode baru.

### Pembaruan data

- Setelah setiap mutasi penugasan, invalidasi: pairing terkait, daftar penugasan periode, `summary`, `violations`, dan kandidat (tabel bagian 17).
- Selama layar terbuka, setiap 30 detik periksa `GET /audit-events?periodId=&since=<waktu periksa terakhir>&size=1`; bila ada kejadian dari pengguna lain, tampilkan spanduk “Rekan mengubah roster ini” dengan tombol Muat ulang yang menginvalidasi semua kunci periode.
- Pada periode `PUBLISHED` dan `ARCHIVED`, tampilan tetap bisa dibaca; ARCHIVED tidak menampilkan aksi tulis apa pun, dan PUBLISHED menampilkan aksi ubah dengan kewajiban alasan (bagian 12).

### Tes layar ini

- Unit: `buildBoardMatrix` memetakan penugasan ke sel dengan benar untuk pairing satu hari, pairing melewati tengah malam di zona `Asia/Jakarta`, dan pairing tiga hari; penanda pelanggaran menempel ke sel yang benar.
- Komponen: papan dengan fixture kecil menampilkan kelompok posisi berurutan; filter “hanya kru dengan pelanggaran” bekerja; daftar menampilkan jumlah slot dan menyaring `unfilled`.
- E2E: masuk sebagai `scheduler1`, buka periode Januari 2027, ringkasan sesuai data seed, ganti tampilan, klik sel membuka panel dengan `pairing` di URL.

## 12. Validasi, pelanggaran, dan penugasan

Semua keputusan “boleh atau tidak” datang dari backend; layar ini membuat keputusan itu terlihat dan mudah ditindaklanjuti. Pegangan utamanya adalah dry-run: scheduler selalu melihat hasil validasi **sebelum** menyimpan, dan ketika penyimpanan tetap ditolak (karena data berubah di antaranya), alasannya tampil lengkap.

### Panel pairing

Panel di sisi kanan Papan (laci pada layar sempit) dibuka lewat query `pairing=<id>` dan punya dua tab: **Pairing** dan **Pelanggaran**. Data dari `GET /pairings/{id}`.

| Bagian | Isi |
| --- | --- |
| Kepala | Kode pairing, tipe pesawat, base, rentang waktu dalam WIB, tombol tutup |
| Duty dan leg | Tiap duty: nomor, waktu lapor dan lepas (untuk kokpit dan kabin, dari API), daftar leg dengan nomor penerbangan, rute, berangkat dan tiba dalam WIB |
| Slot | Satu baris per slot menurut komplemen: posisi dan nomor slot, kru bila terisi (nama dan nomor pegawai), atau “Kosong” bila belum. Baris terisi memuat penanda pelanggaran yang melibatkan penugasan itu dan tombol **Ganti** dan **Hapus**. Baris kosong memuat tombol **Tugaskan** |
| Pelanggaran pairing | Daftar `ViolationItem` untuk pelanggaran yang `pairingIds`-nya memuat pairing ini |

Tombol tulis hanya tampil bagi SCHEDULER dan hanya pada periode `DRAFT` atau `PUBLISHED`; pada `ARCHIVED` tidak tampil.

### Alur menugaskan kru ke slot kosong

1. Klik **Tugaskan** pada slot kosong. Dialog **Pilih kru** terbuka dengan posisi slot terkunci.
2. Dialog memuat `GET /pairings/{id}/candidates?position=<posisi>`. Tabelnya menampilkan nama, nomor pegawai, lencana Layak atau Tidak layak (`eligible`), jumlah `ERROR` dan `WARNING`, dan `topViolation` sebagai penjelasan satu baris. Urutan dari backend dipertahankan (layak dulu, lalu sisa batas jam terbanyak). Kolom pencarian menyaring di klien berdasarkan nama dan nomor pegawai.
3. Memilih satu baris menjalankan dry-run `POST /assignments/validate` dengan `{ pairingId, crewMemberId, position, slotNo }` (bentuk persis mengikuti `openapi.json`). Hasil `{ allowed, errors, warnings, violations[] }` tampil di bawah tabel sebagai `ViolationList`.
4. Tombol **Tugaskan** aktif hanya bila `allowed` bernilai `true`. Bila ada `WARNING`, ia tetap aktif tetapi peringatannya tampil di atas tombol.
5. Klik **Tugaskan** mengirim `POST /assignments` dengan header `Idempotency-Key` yang dibuat saat dialog dibuka. Sukses (201) menutup dialog, menampilkan toast “Penugasan disimpan” (dengan jumlah peringatan bila ada `warnings[]`), dan menginvalidasi data periode.
6. Hasil lain:
   - 422 `ASSIGNMENT_REJECTED`: dialog tetap terbuka, daftar `violations` dari galat menggantikan hasil dry-run, dan tombol dinonaktifkan sampai pilihan diganti. Ini terjadi bila data berubah sesudah dry-run.
   - 409 `DUPLICATE_RESOURCE`: slot sudah diisi orang lain; dialog ditutup, data dimuat ulang, dan toast menjelaskan.
   - 409 `PERIOD_NOT_EDITABLE`: periode tidak lagi boleh diubah; muat ulang periode dan tampilkan pesan dari API.
   - 403 `FORBIDDEN`: bagian 7.

Saat periode `PUBLISHED`, dialog menambah kolom **Alasan perubahan** (wajib, 5 sampai 200 karakter) yang dikirim sebagai `changeReason`, dan menampilkan catatan “Kru terkait akan menerima notifikasi”. Dry-run ikut mengirim `changeReason`.

### Mengganti dan menghapus penugasan

| Aksi | Alur |
| --- | --- |
| Ganti | Dialog kandidat yang sama (posisi slot terkunci, kru yang sedang bertugas ditandai). Memilih kru dan menekan **Ganti** mengirim `PUT /assignments/{id}` dengan `{ crewMemberId }` dan `If-Match: "<version>"` dari penugasan yang sedang ditampilkan. Penggantian tidak punya dry-run sendiri; `eligible` dan `topViolation` pada kandidat hanya petunjuk, dan keputusan akhir ada pada respons PUT (422 `ASSIGNMENT_REJECTED` menampilkan `violations` seperti di atas) |
| Hapus | `ConfirmDialog` dengan nama kru dan kode pairing, lalu `DELETE /assignments/{id}` dengan `If-Match`. Pada periode `PUBLISHED`, dialog meminta alasan dan mengirimnya sebagai query `changeReason` |

Setelah dua aksi ini, kandidat, ringkasan, pelanggaran, dan pairing diambil ulang. 409 `VERSION_CONFLICT` ditangani sesuai bagian 17.

### Pelanggaran

Komponen `ViolationList` menampilkan objek pelanggaran dari API apa adanya. Satu pelanggaran memuat `code`, `severity`, `ruleId`, `crew` (`id`, `employeeNo`, `fullName`), `assignmentIds`, `pairingIds`, `windowStart`, `windowEnd`, `actual`, `limit`, `unit`, dan `message` yang sudah berbahasa Indonesia.

| Aspek | Spesifikasi |
| --- | --- |
| Tampilan satu item | Ikon dan lencana tingkat, `message` sebagai teks utama, di bawahnya nama kru dengan nomor pegawai, kode aturan (misalnya `R05`), dan jendela waktu dalam WIB. Bila `actual` dan `limit` ada, tampilkan batang kecil `LimitMeter` |
| Pesan | Dari API tanpa diubah. Klien tidak menyusun kalimat pelanggaran sendiri |
| Pengelompokan | Pilihan: per kru (bawaan) atau per kode. Urutan: `ERROR` sebelum `WARNING`, lalu kode, lalu waktu |
| Filter | `severity`, kru, `code`; dikirim sebagai parameter `GET /roster-periods/{id}/violations` agar jumlah yang dikembalikan sama dengan yang difilter |
| Tindak lanjut | Klik item membuka pairing pertama dari `pairingIds` di panel dan menyorot baris kru di Papan |
| Halaman penuh | `/periods/:periodId/violations` memakai komponen yang sama dengan ruang lebih lega dan filter di atas |

`LIMIT_NEARLY_REACHED` adalah `WARNING` dan tidak menghalangi penugasan atau penerbitan.

### Aksi periode

| Aksi | Peran dan status | Alur |
| --- | --- | --- |
| Terbitkan | SCHEDULER, `DRAFT` | Dialog konfirmasi menampilkan ringkasan (jumlah `ERROR`, `WARNING`, slot kosong dari `summary`) dan konsekuensi: kru mendapat notifikasi dan perubahan sesudahnya wajib beralasan. Angka itu hanya panduan; keputusan ada di backend. Tombol **Terbitkan** mengirim `POST /roster-periods/{id}/publish` dengan `If-Match` dari `version` periode dan `Idempotency-Key`. Sukses: toast, status menjadi Terbit. 422 `PERIOD_HAS_ERRORS`: dialog kedua menampilkan `violations` penyebab penolakan dengan tombol **Lihat di roster** |
| Buka kembali | ADMIN, `PUBLISHED` | `ReasonDialog` dengan alasan wajib; `POST /roster-periods/{id}/reopen` `{ reason }`. Status kembali Draf |
| Arsipkan | ADMIN dan SCHEDULER, `PUBLISHED` | `ConfirmDialog` yang menyatakan periode menjadi baca-saja permanen; `POST /roster-periods/{id}/archive` |

409 `STATE_TRANSITION_INVALID` (status berubah di antaranya) memuat ulang periode dan menampilkan pesan dari API.

### Tes layar ini

- Komponen: dialog kandidat memuat daftar, memilih baris memicu dry-run, tombol Tugaskan mati saat `allowed` bernilai `false`; `changeReason` hanya muncul pada periode terbit dan menolak kurang dari 5 karakter.
- Komponen: `ViolationList` mengelompokkan per kru dan per kode, urutan `ERROR` lebih dulu, dan tidak mengubah teks pesan.
- Komponen: dialog terbitkan menampilkan violations dari galat `PERIOD_HAS_ERRORS` apa adanya.
- E2E: skenario emas T1 sampai T8 dari data seed backend (bagian 19).

## 13. Data master: kru, penerbangan, pairing, referensi, pengguna

Layar-layar ini prioritas P2: data seed sudah lengkap, jadi demo bisa berjalan tanpanya, tetapi aplikasi terasa utuh hanya bila datanya bisa dikelola. Semuanya memakai pola yang sama: tabel berpaging di halaman, formulir di dialog, versi `If-Match` pada setiap pembaruan. Nama kolom dan bidang formulir mengikuti skema `openapi.json`; tabel di bawah hanya menyebut apa yang dipakai.

### Pola formulir bersama

- Satu skema Zod per formulir di folder fiturnya; bentuknya mencerminkan batas di kontrak (wajib, panjang, tipe), tetapi backend tetap penentu.
- Galat 400 `VALIDATION_FAILED` dipetakan ke kolom lewat `details[].field`; galat tanpa kolom tampil sebagai ringkasan di atas formulir.
- 409 `DUPLICATE_RESOURCE` tampil di kolom yang relevan bila diketahui (nomor pegawai, kode pairing), atau sebagai ringkasan.
- 409 `VERSION_CONFLICT` memunculkan `VersionConflictDialog` (bagian 17); formulir tidak menimpa diam-diam.
- Dialog dengan perubahan belum disimpan meminta konfirmasi sebelum ditutup (`UnsavedChangesGuard`).
- Tombol simpan mati selama permintaan berjalan; sesudah sukses, dialog menutup dan daftar diambil ulang.

### Kru (`/crew`, `/crew/:crewId`)

| Bagian | Spesifikasi |
| --- | --- |
| Daftar | `GET /crew-members` dengan filter `status`, `roleGroup`, `position`, `q` (nama atau nomor pegawai). Kolom: nomor pegawai, nama, kelompok, posisi, base, status. Tombol **Tambah kru** untuk ADMIN. Posisi harus sesuai kelompok; pilihan posisi di formulir menyesuaikan kelompok yang dipilih, dan `VALIDATION_FAILED` dari API tetap ditampilkan bila tidak cocok |
| Detail | Kepala nama, nomor pegawai, `StatusBadge` Aktif atau Nonaktif; lima tab di bawah |
| Tab Profil | Tampilan baca dan formulir ubah (ADMIN): nama, kelompok, posisi, base, status; `PUT /crew-members/{id}` dengan `If-Match`. Catatan di bawah kolom status: “Menonaktifkan kru tidak menghapus penugasannya; validasi akan menandainya” |
| Tab Kualifikasi | Tabel type rating (tipe pesawat, berlaku dari, sampai). ADMIN menambah (`POST`) dan menghapus (`DELETE`) |
| Tab Kredensial | Tabel jenis, nomor referensi, berlaku dari, berlaku sampai, **sisa hari** dari `daysUntilExpiry`. Sisa 30 hari atau kurang memakai nada peringatan dan nilai negatif nada galat (angka tampilan saja; pelanggaran ditentukan backend). ADMIN menambah (`POST`) dan memperbarui, misalnya perpanjangan (`PUT`) |
| Tab Absensi | Tabel jenis, mulai, selesai, filter `from` dan `to`. ADMIN dan SCHEDULER menambah (`POST`) dan menghapus (`DELETE`). Absensi yang berasal dari cuti disetujui tidak bisa dihapus lewat jalur ini; bila skema menandai asalnya, sembunyikan tombol hapus dan beri keterangan “Berasal dari cuti”. Galat `DUPLICATE_RESOURCE` berarti tumpang tindih |
| Tab Jadwal dan batas | Memakai komponen jadwal dan batas jam dari bagian 14 dengan `GET /crew-members/{id}/schedule` dan `/limits` (termasuk penugasan `DRAFT`) |

### Penerbangan (`/flights`)

Tabel `GET /flights` untuk satu periode (`PeriodPicker` wajib terisi) dengan filter rentang tanggal, status, dan “belum masuk pairing” (`unassigned=true`). ADMIN dan SCHEDULER menambah (`POST`), mengubah (`PUT` dengan `If-Match`), dan menghapus (`DELETE`, hanya bila belum masuk pairing). Aksi tulis hanya pada periode `DRAFT`; pada periode lain tombol tulis tidak ditampilkan. Jam berangkat dan tiba diisi dalam WIB di formulir dan dikirim sebagai instan UTC lewat util waktu. Mengubah penerbangan yang sudah masuk pairing menghitung ulang pairing dan penugasannya di backend dan bisa ditolak; pesan galat ditampilkan apa adanya.

### Pairing: buat, ubah leg, hapus

Dimulai dari tampilan Daftar pairing (tombol **Buat pairing**) dan panel pairing (**Ubah leg**, **Hapus pairing**), hanya SCHEDULER dan ADMIN, hanya periode `DRAFT`.

| Aspek | Spesifikasi |
| --- | --- |
| Kolom | Kode, base, tipe pesawat, dan penyusun leg |
| Penyusun leg | Panel kiri: penerbangan yang belum masuk pairing (`GET /flights?periodId=&unassigned=true`). Panel kanan: leg terpilih, dikelompokkan per duty (`dutyNo`) dan berurutan per `legNo`. Tombol tambah ke duty, pindah ke duty lain, naik dan turun, keluarkan. Tanpa seret dan lepas |
| Simpan | Buat: `POST /pairings` dengan `{ periodId, code, baseAirportId, aircraftTypeId, legs: [ { flightId, dutyNo, legNo } ] }`. Ubah: `PUT /pairings/{id}/legs` dengan `If-Match` |
| Galat susunan | 422 `PAIRING_INVALID` memuat daftar aturan susunan leg yang dilanggar; tampil sebagai daftar bernomor di atas penyusun, dan dialog tidak menutup |
| Pairing yang sudah bertugas | Mengubah leg menghitung ulang span penugasan dan memvalidasi ulang kru; hasil `ERROR` membatalkan perubahan dengan `PAIRING_INVALID` yang memuat `violations`, ditampilkan dengan `ViolationList` |
| Hapus | `DELETE /pairings/{id}` hanya bila tanpa penugasan; jika tidak, tombol dinonaktifkan dengan keterangan |

### Referensi (`/reference`)

Dua tab. **Bandara**: tabel `GET /airports` dengan pencarian `q`; ADMIN menambah dan mengubah (`POST`, `PUT` dengan `If-Match`). **Tipe pesawat**: tabel `GET /aircraft-types` dengan komplemen sebagai deretan lencana (posisi dan jumlah); ADMIN menambah dan mengubah tipe, dan dialog **Ubah komplemen** berisi baris posisi dan jumlah yang dikirim utuh lewat `PUT /aircraft-types/{id}/complements` (mengganti seluruh komplemen). Peran lain hanya membaca.

### Pengguna (`/users`)

Hanya ADMIN. Tabel `GET /users` dengan filter `role` dan `enabled`. Dialog **Tambah pengguna** (`username`, `password` minimal 10 karakter, `role`, dan `crewMemberId` bila peran CREW lewat pilihan kru) dan **Ubah pengguna** (`role`, `enabled`, kata sandi baru opsional, `crewMemberId`; `PATCH` dengan `If-Match`). Kata sandi tidak pernah ditampilkan atau disimpan di klien, tidak muncul di log, dan kolomnya bertipe `password` dengan `autocomplete="new-password"`.

### Tes layar ini

- Komponen: pemetaan `details[].field` ke kolom, pilihan posisi mengikuti kelompok, tombol hapus absensi tersembunyi untuk absensi yang berasal dari cuti, penyusun leg menghasilkan urutan `dutyNo` dan `legNo` yang benar.
- Komponen: `PAIRING_INVALID` menampilkan daftar aturan dan tidak menutup dialog.
- E2E: ADMIN membuat kru dan kredensial, scheduler membuat pairing dari dua penerbangan bebas, pairing yang terlalu pendek ditolak dengan alasan.

## 14. Jadwal pribadi kru, sisa batas jam, dan notifikasi

Layar ini dipakai kru di ponsel, sehingga dirancang mulai dari lebar 360 px. Pertanyaan yang harus terjawab dalam satu layar: kapan saya terbang berikutnya, dan berapa jam terbang yang masih boleh saya ambil. Rute `/me`, peran CREW.

### Sumber data

| Kebutuhan | Endpoint | Bentuk yang dipakai |
| --- | --- | --- |
| Jadwal | `GET /me/schedule?from=&to=` | `items[]` (pairing: `pairingId`, `pairingCode`, `position`, `duties[]` dengan `dutyNo`, `report`, `release`, `fdpMinutes`, `flightMinutes`, `legs[]`) dan `absences[]` |
| Sisa batas jam | `GET /me/limits?asOf=` | `applicable` dan `limits[]` (`code`, `label`, `usedMinutes`, `limitMinutes`, `remainingMinutes`, `windowStart`, `windowEnd`) |
| Periode terbit | `GET /roster-periods` | Untuk kru hanya periode `PUBLISHED`; dipakai menentukan bulan awal dan keadaan kosong |
| Notifikasi | `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all` | Bagian di bawah |

Hanya periode `PUBLISHED` yang dilihat kru; penugasan `DRAFT` tidak pernah muncul di layar ini.

### Tata letak `/me`

| Bagian | Spesifikasi |
| --- | --- |
| Bulan | Pemilih bulan (sebelumnya, berikutnya, nama bulan dan tahun) yang menulis `from` dan `to` ke query. Bulan awal: bulan berjalan bila memotong periode terbit; bila tidak, bulan awal periode terbit terbaru; bila tidak ada periode terbit, keadaan kosong “Belum ada jadwal terbit” |
| Batas jam | Tiga kartu `LimitMeter` untuk `FLIGHT_TIME_7D`, `FLIGHT_TIME_MONTH`, dan `FLIGHT_TIME_YEAR` dengan label dari API, terpakai dan sisa dalam jam dan menit (`DurationText`), dan jendela waktunya dalam WIB. Judul “Per \<tanggal>” menyebut `asOf`: hari yang dipilih, bila tidak ada maka hari ini bila ada di bulan terlihat, bila tidak akhir bulan terlihat |
| Kru kabin | Bila `applicable` bernilai `false`, ganti kartu dengan satu catatan: “Batas jam terbang kumulatif berlaku untuk kru kokpit. Untuk kru kabin, batas tugas dan istirahat diperiksa saat roster disusun” |
| Tampilan | Dua tab: **Agenda** (bawaan di bawah 768 px) dan **Kalender** (bawaan 768 px ke atas) |
| Unduh | Tombol **Unduh kalender (.ics)** untuk bulan terlihat (bagian 16) |

**Agenda.** Daftar menurut tanggal dalam WIB. Tiap hari yang punya tugas menampilkan kartu duty: kode pairing, posisi, `Lapor 04:00` dan `Bebas tugas 18:30`, rute berantai (misalnya `CGK → SUB → CGK`), lalu leg dengan nomor penerbangan, rute, dan jam berangkat dan tiba. Dua lencana kecil menampilkan waktu tugas (`fdpMinutes`) dan jam terbang (`flightMinutes`). Absensi tampil sebagai kartu abu-abu dengan jenis dan rentang tanggal. Hari tanpa kegiatan tidak ditampilkan; gulir awal menuju hari ini atau hari tugas berikutnya.

**Kalender.** Kisi bulan Senin sampai Minggu; sel hari memuat kode pairing (satu baris per duty) atau singkatan absensi, dan hari ini ditandai. Mengetuk sel membuka lembar bawah dengan rincian yang sama seperti kartu agenda.

### Notifikasi

- `NotificationBell` di bilah atas memuat lima notifikasi terbaru dalam menu tarik-turun, dengan tautan **Lihat semua** ke `/notifications`.
- `/notifications` adalah tabel berpaging (terbaru dulu) dengan filter “hanya belum dibaca”, tombol **Tandai semua dibaca** (`POST /notifications/read-all`), dan penandaan satu notifikasi saat dibuka (`POST /notifications/{id}/read`, pembaruan optimistis pada hitungan belum dibaca).
- Mengetuk notifikasi membawa pengguna ke layar yang relevan menurut `type`; tipe yang tidak dikenal hanya ditandai dibaca. Peta tipe ke tujuan ada di `features/notifications/notificationTarget.ts`:

| Tipe | Tujuan |
| --- | --- |
| `ROSTER_PUBLISHED`, `ASSIGNMENT_CHANGED` | `/me` pada bulan yang disebut notifikasi |
| `LEAVE_DECIDED` | `/me/leave` |
| `SWAP_REQUESTED`, `SWAP_ACCEPTED`, `SWAP_DECLINED`, `SWAP_CANCELLED`, `SWAP_APPROVED`, `SWAP_REJECTED`, `SWAP_EXPIRED` | `/me/swaps` untuk CREW, `/swaps` untuk SCHEDULER |
| `CREDENTIAL_EXPIRING_SOON`, `CREDENTIAL_EXPIRED` | Tanpa tujuan (hanya ditandai dibaca) |

Pesan notifikasi ditampilkan dari API apa adanya. Bila skema memuat bidang tujuan atau parameter tambahan, agent memakainya sebagai pengganti tebakan dari teks.

### Tes layar ini

- Unit: pemilihan bulan awal (bulan berjalan memotong periode, bulan berjalan di luar periode, tanpa periode terbit); pemetaan `report` dan `release` UTC ke WIB termasuk duty yang melewati tengah malam; peta tipe notifikasi ke tujuan.
- Komponen: kartu batas jam menampilkan sisa dan jendela; keadaan kru kabin; keadaan kosong tanpa periode terbit; agenda dan kalender menampilkan data yang sama.
- E2E: masuk sebagai `ad-1001` sesudah scheduler menerbitkan periode, melihat jadwal dan batas jam, menerima notifikasi `ROSTER_PUBLISHED` pada polling berikutnya, dan menandainya dibaca. Pada ukuran layar 375 px tidak ada gulir mendatar.

## 15. Cuti dan tukar jadwal

Dua alur ini prioritas P1. Keduanya adalah mesin status yang melibatkan dua peran, jadi aturan terpentingnya: **tombol aksi hanya muncul bila status dan peran mengizinkan, dan setiap aksi tetap bisa ditolak backend** (status berubah di antaranya). Nama rute persis ada di bagian 8; bagian ini memakai `/me/leave` dan `/me/swaps` untuk kru, serta halaman cuti dan tukar jadwal milik scheduler.

### Status dan label

Label dan nada dari `statusLabels.ts` (bagian 9). Urutan transisi mengikuti diagram status backend.

| Objek | Alur | Status akhir |
| --- | --- | --- |
| Cuti | `PENDING` → `APPROVED`, `REJECTED`, atau `CANCELLED` | Ketiganya |
| Tukar jadwal | `PENDING_PEER` → `PENDING_SCHEDULER` → `APPROVED` | `APPROVED`, `REJECTED`, `CANCELLED`, `EXPIRED` |

### Cuti: sisi kru (`/me/leave`)

| Bagian | Spesifikasi |
| --- | --- |
| Daftar | `GET /leave-requests` (backend menyaring ke milik sendiri untuk CREW), tabel berpaging dengan jenis, rentang tanggal, status, alasan, tanggal diajukan. Filter status |
| Ajukan | Tombol **Ajukan cuti** membuka dialog: jenis (pilihan dari skema), tanggal mulai, tanggal selesai (kalender, tanpa jam), catatan opsional. Kolom selesai tidak boleh sebelum mulai (cek klien sekadar kenyamanan; backend tetap menentukan). `POST /leave-requests` |
| Hasil ajukan | Sukses menampilkan toast. Bila respons memuat `conflicts[]` (penugasan yang bertabrakan dengan rentang itu), dialog hasil menampilkan daftar pairing yang bertabrakan dengan kalimat “Cuti diajukan, tetapi bertabrakan dengan penugasan berikut. Scheduler akan menanganinya”. Pengajuan tetap tersimpan; ini peringatan, bukan galat |
| Batalkan | Pada status `PENDING`: `ConfirmDialog` lalu `POST /leave-requests/{id}/cancel`. Status lain tidak menampilkan tombol |

### Cuti: sisi scheduler

| Bagian | Spesifikasi |
| --- | --- |
| Daftar | Semua pengajuan, filter status (bawaan `PENDING`), kru, dan rentang tanggal. Urutan: yang menunggu paling lama di atas |
| Rincian | Baris dapat dibuka menjadi panel: data pengajuan, dan daftar `conflicts[]` bila ada (diambil ulang dari rincian pengajuan) |
| Setujui | `POST /leave-requests/{id}/approve`. Bila ada bentrokan, dialog konfirmasi menyebut jumlah penugasan yang bertabrakan sebelum mengirim. Sukses membuat absensi untuk kru itu (backend) dan menginvalidasi data absensi dan roster |
| Tolak | `ReasonDialog` (alasan wajib) lalu `POST /leave-requests/{id}/reject` dengan `{ reason }` |
| Galat khusus | 409 `LEAVE_CONFLICTS_WITH_ASSIGNMENTS` pada persetujuan berarti backend menolak karena bentrok dan menyertakan daftarnya; tampilkan daftar itu dalam dialog dengan tautan ke pairing di roster, dengan petunjuk “Ganti atau hapus penugasan tersebut, lalu setujui ulang” |

Bila skema ternyata mengizinkan persetujuan dengan penanda paksa, tombol tambahan **Setujui tetap** boleh ditambahkan dengan konfirmasi tegas; selama skema tidak memuatnya, jangan diadakan.

### Tukar jadwal: sisi kru (`/me/swaps`)

Dua tab: **Masuk** (permintaan dari rekan kepada saya) dan **Keluar** (permintaan saya). Data dari `GET /swap-requests` dengan filter peran yang ditawarkan skema.

| Aksi | Siapa dan kapan | Alur |
| --- | --- | --- |
| Ajukan | Kru dengan penugasan terbit | Dari kartu duty di `/me` tombol **Tukar**. Dialog bertahap: (1) pilih penugasan sendiri yang akan ditukar; (2) pilih rekan dan penugasan rekan tujuan dari daftar yang diberikan backend atau dari pilihan kru dan jadwal rekan sesuai skema; (3) tinjau dan kirim. `POST /swap-requests` dengan `Idempotency-Key`. 422 `SWAP_ILLEGAL` menampilkan `violations` mengapa tukar itu mustahil (misalnya melanggar batas jam salah satu pihak) dan dialog tetap terbuka |
| Terima | Rekan, `PENDING_PEER` | Kartu menampilkan apa yang diberikan dan diterima dalam WIB. Tombol **Terima** (`POST /swap-requests/{id}/accept`), **Tolak** (`/decline`, alasan opsional). Menerima memindahkan permintaan ke `PENDING_SCHEDULER` |
| Batalkan | Pengaju, status `PENDING_PEER` atau `PENDING_SCHEDULER` | `ConfirmDialog`, `POST /swap-requests/{id}/cancel` |

Kartu permintaan menampilkan jalur status sebagai tiga langkah (Rekan, Scheduler, Selesai) dengan langkah aktif disorot, dan, untuk status akhir selain `APPROVED`, alasan dari API.

### Tukar jadwal: sisi scheduler (`/swaps`)

| Bagian | Spesifikasi |
| --- | --- |
| Daftar | Filter status (bawaan `PENDING_SCHEDULER`). Kolom: pengaju, rekan, dua penugasan yang ditukar, status, diajukan, kedaluwarsa |
| Rincian | Panel yang menampilkan kedua penugasan berdampingan, dan hasil validasi pra-persetujuan: pelanggaran yang akan muncul bila ditukar (diambil dari `violations` pada rincian permintaan bila skema menyediakannya) |
| Setujui | `POST /swap-requests/{id}/approve` dengan `If-Match`. Pada periode `PUBLISHED`, backend menulis audit dan mengirim notifikasi ke kedua kru. 422 `SWAP_ILLEGAL` (pelanggaran muncul sejak diajukan) menampilkan `violations` dan tidak mengubah status |
| Tolak | `ReasonDialog` (alasan wajib), `POST /swap-requests/{id}/reject` |

Sesudah semua aksi, daftar swap, notifikasi, dan (bila disetujui) roster, jadwal pribadi, dan batas jam diinvalidasi. Tabel pemetaan lengkapnya ada di bagian 17.

### Kedaluwarsa

Status `EXPIRED` ditetapkan backend pada waktu tertentu; klien tidak menghitungnya. Bila skema memuat `expiresAt`, tampilkan hitung mundur teks (“Berakhir dalam 2 hari”) dengan `date-fns` dan jangan menonaktifkan tombol berdasarkan jam klien; biarkan backend yang menjawab.

### Tes layar ini

- Unit: fungsi `canCancelLeave`, `canAcceptSwap`, `canApproveSwap` (tabel status dan peran ke boolean) mencakup setiap kombinasi.
- Komponen: dialog ajukan cuti menampilkan peringatan `conflicts[]`; dialog tolak butuh alasan; kartu swap menyorot langkah aktif.
- Komponen: `SWAP_ILLEGAL` dan `LEAVE_CONFLICTS_WITH_ASSIGNMENTS` menampilkan daftar dari galat apa adanya.
- E2E: kru A mengajukan tukar ke kru B, B menerima, scheduler menyetujui, lalu jadwal keduanya berubah dan keduanya menerima notifikasi `SWAP_APPROVED`. Skenario kedua: cuti diajukan, ditolak dengan alasan, kru melihat alasannya.

## 16. Solver, audit, laporan beban kerja, dan unduhan iCal

Solver adalah fitur paling mencolok di demo, tetapi di klien ia hanyalah proses tak serempak: mulai, tunggu sambil polling, tinjau usulan, terima. Klien tidak menilai kualitas usulan; ia menampilkan apa yang dilaporkan backend.

### Solver

Layar solver dibuka dari header roster (bagian 11) pada periode `DRAFT`, hanya untuk SCHEDULER. Rute persisnya ada di bagian 8.

| Bagian | Spesifikasi |
| --- | --- |
| Formulir mulai | `timeLimitSeconds` (bilangan bulat, rentang dari skema, bawaan dari skema), `lockExisting` (kotak centang “Pertahankan penugasan yang sudah ada”, bawaan menyala), `weights.fairness` (penggeser 0 sampai nilai maksimum skema, label “Pemerataan beban”). Tombol **Jalankan solver** mengirim `POST /roster-periods/{id}/solver-runs` dengan `Idempotency-Key`. Respons 202 memuat id run |
| Satu run aktif | 409 `SOLVER_RUN_ACTIVE` berarti sudah ada run `QUEUED` atau `RUNNING` pada periode itu: halaman beralih menampilkan run aktif tersebut (id dari rincian galat bila ada, atau dari daftar run) dan formulir dinonaktifkan |
| Panel status | Menampilkan `StatusBadge` run, waktu mulai dan lama berjalan (dihitung dari `startedAt` dan jam server dari header `Date` bila ada, selain itu jam klien dan label “perkiraan”), serta bilah indeterminate saat `QUEUED` atau `RUNNING`. Tombol **Batalkan** (`POST /solver-runs/{id}/cancel`) saat `QUEUED` atau `RUNNING`, dengan konfirmasi |
| Polling | `GET /solver-runs/{id}` setiap 2 detik saat `QUEUED` atau `RUNNING`, berhenti pada status akhir, dan berhenti saat tab disembunyikan lalu langsung menarik sekali ketika tab terlihat lagi (`refetchInterval` fungsi dari status, `refetchIntervalInBackground: false`). Polling berhenti pula saat halaman ditinggalkan. Lompat 5 menit tanpa perubahan menaikkan interval menjadi 5 detik |
| Status akhir | `SUCCEEDED`: ringkasan dan usulan. `INFEASIBLE`: pesan “Tidak ada solusi yang memenuhi semua aturan” dengan penjelasan dari API bila ada dan saran umum (kurangi pemakaian `lockExisting`, tambah kru, atau perlonggar jadwal). `TIMEOUT`: usulan terbaik sampai batas waktu bila ada, dengan label jelas “Waktu habis”. `FAILED`: pesan dari API; kode `WORKER_LOST` menampilkan “Proses solver terhenti, coba jalankan ulang”. `CANCELLED`: pesan netral |
| Riwayat | Daftar run periode ini (jika endpoint daftar tersedia di skema) dengan status, waktu, dan tautan membuka kembali hasilnya |

### Usulan

Bila run `SUCCEEDED` atau `TIMEOUT` dengan usulan, `GET /solver-runs/{id}/suggestions` ditampilkan sebagai tabel berpaging: pairing, posisi, kru yang diusulkan, ringkasan pelanggaran per usulan (jumlah `ERROR` dan `WARNING`, dan `ViolationList` pada baris yang dibuka).

| Aksi | Alur |
| --- | --- |
| Pilih | Kotak centang per baris, kotak “pilih semua pada halaman ini”, dan penghitung terpilih. Pilihan bertahan antarhalaman dalam satu tampilan |
| Terima semua | `POST /solver-runs/{id}/accept` dengan `{ mode: "ALL" }` setelah konfirmasi yang menyebut jumlah usulan |
| Terima terpilih | `{ mode: "SELECTED", suggestionIds: [...] }`, minimal satu |
| Hasil | Respons memuat daftar yang berhasil diterapkan dan `rejected[]` (usulan yang ditolak validasi karena roster berubah). Dialog ringkasan menampilkan “Diterapkan N, ditolak M” dan, untuk setiap yang ditolak, alasannya dengan `ViolationList`. Roster, ringkasan, dan pelanggaran diinvalidasi |

Usulan tidak menyentuh roster sampai diterima. Banner tetap di halaman: “Usulan belum diterapkan ke roster” selama ada usulan yang belum diterima. Jika periode berhenti `DRAFT` selagi halaman terbuka, tombol terima dinonaktifkan dan data dimuat ulang.

### Audit (`/audit`)

SCHEDULER dan ADMIN. Tabel berpaging `GET /audit-events`, terbaru dulu, dengan filter periode (`periodId`), jenis aksi, pelaku, rentang waktu (`from`, `to`). Kolom: waktu (WIB), pelaku (username dan peran), aksi, objek (jenis dan tautan ke objek bila ada layarnya), dan alasan perubahan bila ada. Baris dapat dibuka untuk melihat `before` dan `after` sebagai pasangan kunci dan nilai yang mudah dibaca (JSON ditampilkan lipat, tidak mentah di halaman utama). Tidak ada ekspor di MVP. Data audit tidak pernah dimodifikasi dari klien dan tidak ada tombol hapus.

### Laporan beban kerja (`/reports`)

SCHEDULER dan ADMIN. Pilih periode, lalu `GET /reports/workload?periodId=`. Tampilan:

- Tabel per kru: nama, posisi, jumlah pairing, jam terbang, jam tugas (FDP), hari bebas; dapat diurutkan dan diberi filter posisi.
- Satu grafik batang horizontal jam terbang per kru, memakai PrimeVue Chart atau SVG sederhana, dengan sumbu bertulisan jam dan tabel tetap tersedia sebagai pengganti teks bagi pembaca layar. Grafik ini sengaja satu; jangan menambah ragam grafik.
- Ringkasan di atas: rata-rata dan simpangan jam terbang antarkru (dihitung dari data API di klien, label “dihitung di klien”) sebagai petunjuk pemerataan.

Nama kolom persisnya mengikuti skema. Jika backend menyediakan hasil sudah teragregasi, klien tidak menghitung ulang kecuali dua angka ringkasan di atas.

### Unduhan iCal

Tombol di `/me` (bagian 14) mengunduh `GET /me/schedule.ics?from=&to=` sebagai blob lewat klien API yang sama (header Bearer wajib, jadi bukan tautan langsung). Nama berkas `jadwal-<bulan>.ics`. Sebuah fungsi `downloadBlob` di `shared/util` membuat tautan objek sementara dan mencabutnya sesudah dipakai. Saat 401 klien memperbarui token lalu mengulang sekali, seperti panggilan lain. Isi berkas tidak diurai di klien.

### Tes layar ini

- Unit: fungsi polling yang memetakan status ke interval atau `false`; pemetaan status akhir ke pesan.
- Komponen: formulir solver menormalkan nilai di luar rentang; satu run aktif menonaktifkan formulir; ringkasan penerimaan menampilkan diterapkan dan ditolak; banner usulan belum diterapkan.
- MSW: urutan `QUEUED`, `RUNNING`, `SUCCEEDED`, lalu `INFEASIBLE`, `TIMEOUT`, `FAILED` dengan `WORKER_LOST`; polling berhenti pada status akhir.
- E2E: scheduler menjalankan solver pada periode seed yang separuh terisi, menerima semua usulan, lalu jumlah slot kosong pada ringkasan berkurang.

## 17. Galat, konkurensi, idempotensi, dan invalidasi data

Bagian ini adalah satu-satunya tempat yang menentukan bagaimana setiap kode galat backend ditampilkan. Layar lain merujuk ke sini; jangan menulis penanganan galat khusus di komponen kecuali bagian layar menyebutnya.

### Tiga tingkat penanganan

1. **Middleware klien** (bagian 6) mengubah setiap respons non-2xx menjadi `ApiError` berisi `status`, `code`, `message`, `requestId`, `details[]`, `violations[]`, dan `currentVersion` bila ada. Ia juga menangani 401 (perbarui token, ulangi sekali).
2. **Penangan global** di `app/errorHandling.ts` mengurus galat yang tidak ditangkap layar: toast untuk yang bersifat sementara, halaman penuh untuk yang fatal.
3. **Penangan lokal** di layar atau komposabel untuk kode yang punya makna bisnis (tabel di bawah).

Galat jaringan (tanpa respons) dan 5xx diperlakukan sama: pesan “Tidak dapat menghubungi server. Coba lagi” atau “Terjadi kesalahan di server” dengan tombol **Coba lagi** dan `requestId` kecil yang dapat disalin. Kueri tidak diulang otomatis untuk 4xx; untuk jaringan dan 5xx, `vue-query` mengulang dua kali dengan jeda eksponensial, hanya untuk GET. Mutasi tidak pernah diulang otomatis.

### Matriks kode galat

| Kode (status) | Tampilan | Tindak lanjut |
| --- | --- | --- |
| `VALIDATION_FAILED` (400) | Pesan di kolom lewat `details[].field`; ringkasan di atas formulir untuk sisanya | Fokus ke kolom bermasalah pertama |
| `MALFORMED_REQUEST` (400) | Toast “Permintaan tidak dapat dibaca” dan `requestId` | Ini bug klien; dilaporkan ke log konsol dev |
| `UNAUTHENTICATED` (401) | Ditangani middleware: perbarui lalu ulang sekali. Gagal: sesi berakhir, alihkan ke `/login?redirect=` dengan toast “Sesi berakhir” | Bagian 7 |
| `INVALID_CREDENTIALS` (401, login) | Pesan di formulir login, sama untuk nama pengguna salah dan kata sandi salah | Tidak mengosongkan nama pengguna |
| `ACCOUNT_LOCKED` (423) | Pesan di formulir login memakai teks dari API | Tombol masuk tetap aktif |
| `FORBIDDEN` (403) | Toast “Anda tidak punya akses untuk aksi ini” | Bila terjadi pada pemuatan halaman, alihkan ke `/forbidden`. Tanda ada kekurangan di peta izin klien |
| `NOT_FOUND` (404) | Pada halaman rincian: halaman `/404` khusus objek. Pada aksi: toast dan muat ulang daftar | Objek kru lain juga 404 (disengaja) |
| `VERSION_CONFLICT` (409) | `VersionConflictDialog` (di bawah) | Bagian berikut |
| `DUPLICATE_RESOURCE` (409) | Pesan di kolom bila diketahui, selain itu ringkasan | Formulir tetap terbuka |
| `PERIOD_NOT_EDITABLE` (409) | Toast dari API, muat ulang periode (UI lalu menyembunyikan tombol tulis) |  |
| `STATE_TRANSITION_INVALID` (409) | Toast dari API, muat ulang objek | Status berubah di antaranya |
| `SOLVER_RUN_ACTIVE` (409) | Bagian 16 |  |
| `ASSIGNMENT_REJECTED` (422) | `ViolationList` dari `violations`, dialog tetap terbuka | Bagian 12 |
| `PAIRING_INVALID` (422) | Daftar aturan dan `violations`, dialog tetap terbuka | Bagian 13 |
| `PERIOD_HAS_ERRORS` (422) | Dialog kedua dengan `violations` | Bagian 12 |
| `SWAP_ILLEGAL` (422) | `ViolationList`, dialog tetap terbuka | Bagian 15 |
| `LEAVE_CONFLICTS_WITH_ASSIGNMENTS` | Daftar penugasan bentrok | Bagian 15 |
| `IDEMPOTENCY_KEY_REUSED` (422) | Toast “Permintaan ini sudah dikirim dengan isian berbeda. Muat ulang dan coba lagi” | Kunci baru dibuat untuk percobaan berikutnya. Ini menandakan bug klien bila muncul tanpa perubahan isian |
| `PRECONDITION_REQUIRED` (428) | Toast umum dan log dev | Bug klien: `If-Match` terlewat. Dicegah oleh tes (di bawah) |
| `RATE_LIMITED` (429) | Toast “Terlalu banyak permintaan, coba lagi sebentar” | Hormati `Retry-After` bila ada: tombol aksi dinonaktifkan sebentar |
| `INTERNAL_ERROR` (500) | Pesan umum dan `requestId` | Tombol Coba lagi |

Kode yang tidak dikenal diperlakukan menurut kelas status (4xx umum atau 5xx) dengan pesan dari API; jangan mengerjakan percabangan berdasarkan teks pesan.

### Versi dan `If-Match`

- Setiap objek yang dapat diubah membawa `version` di rincian atau di header `ETag`. Klien menyimpannya bersama datanya (tipe `Versioned<T>` di `shared/api`), dan fungsi `XApi` yang mengubah menerima versi sebagai argumen eksplisit. Antarmuka tidak punya cara memanggil `PUT` atau `DELETE` tanpa versi, sehingga 428 tak mungkin terjadi lewat jalur normal.
- Header dikirim sebagai `If-Match: "<version>"`, dengan tanda kutip.
- Nilai versi diambil dari data **yang sedang ditampilkan pengguna** dan bukan dari cache terbaru, supaya pengguna yang menyimpan di atas data yang usang mendapat 409 alih-alih menimpa diam-diam.

### VersionConflictDialog

Muncul pada 409 `VERSION_CONFLICT`. Isi:

1. Judul “Data sudah diubah orang lain” dan penjelasan satu kalimat.
2. Bila `currentVersion` ada dan data terbaru dapat diambil, tampilkan ringkasan beda ringan (dua kolom: isian Anda, data sekarang) untuk bidang yang berubah. Bila data kompleks, cukup daftar bidang yang berbeda.
3. Tombol **Muat ulang data** (bawaan): membuang perubahan, mengambil ulang, menutup formulir. Tombol **Terapkan perubahan saya ke data terbaru**: mengambil ulang, mengisi ulang formulir dengan isian pengguna di atas versi baru, lalu pengguna menekan simpan lagi. Tombol kedua tidak menyimpan otomatis.

Penyimpanan otomatis tanpa konfirmasi pengguna setelah konflik tidak pernah dilakukan.

### Idempotensi

- `Idempotency-Key` dibuat dengan `crypto.randomUUID()` (kurang dari 80 karakter) oleh fungsi `useIdempotencyKey()`, **satu kunci per niat pengguna**: dibuat ketika dialog dibuka (atau tombol ditekan untuk aksi tanpa dialog) dan dipakai ulang bila pengguna menekan lagi setelah galat jaringan atau 5xx atas isian yang sama.
- Kunci diganti baru bila isian berubah, atau setelah sukses atau galat 4xx.
- Hanya endpoint yang dicantumkan kontrak yang diberi kunci: penugasan, solver, tukar jadwal, dan terbitkan. Endpoint lain tidak dikirimi header itu.
- Tombol aksi dinonaktifkan selama permintaan berjalan sebagai pelindung kedua terhadap klik ganda.

### Invalidasi data setelah mutasi

Satu tabel pemetaan tunggal, di `shared/query/invalidation.ts`, memasangkan setiap mutasi dengan kunci kueri yang diinvalidasi. Komposabel mutasi memanggilnya; komponen tidak memanggil `invalidateQueries` sendiri.

| Mutasi | Kunci yang diinvalidasi |
| --- | --- |
| Buat, ganti, hapus penugasan | `pairings` (periode itu), `period-summary`, `violations`, `candidates` pairing terkait, `audit` |
| Terbitkan, buka kembali, arsipkan | `roster-periods`, `period-summary`, `pairings`, `notifications` |
| Buat, ubah, hapus penerbangan atau pairing | `flights`, `pairings`, `period-summary`, `violations` |
| Terima usulan solver | `pairings`, `period-summary`, `violations`, `audit`, `solver-run` |
| Setujui atau tolak cuti | `leave-requests`, `absences`, `period-summary`, `violations`, `notifications` |
| Aksi tukar jadwal | `swap-requests`, `notifications`; bila disetujui juga `pairings`, `my-schedule`, `my-limits`, `violations`, `audit` |
| Ubah kru, kualifikasi, kredensial, absensi | `crew`, kru itu, `candidates`, `violations` |
| Tandai notifikasi dibaca | `notifications`, `unread-count` (optimistis) |

Pembaruan optimistis hanya untuk penandaan notifikasi. Mutasi roster tidak optimistis, karena hasilnya bergantung pada validasi backend.

### Polling

Tiga polling saja, semuanya lewat komposabel `usePolling` yang menghentikan diri saat tab tersembunyi: notifikasi belum dibaca setiap 60 detik, perubahan roster oleh rekan setiap 30 detik (`GET /audit-events?periodId=&since=&size=1`), dan status solver setiap 2 detik hanya saat berjalan. Tidak ada polling lain.

### Tes bagian ini

- Unit: tiap kode di matriks menghasilkan jenis tampilan yang benar (fungsi `describeError(apiError)` murni dan diuji dengan tabel).
- Unit: `useIdempotencyKey` memakai ulang kunci selama isian sama dan menggantinya saat isian berubah.
- Tes arsitektur: semua fungsi `XApi` yang melakukan `PUT`, `PATCH`, atau `DELETE` pada sumber berversi punya parameter `version`; skrip kecil memeriksa antarmuka terhadap `openapi.json` (operasi yang menyebut `If-Match`).
- Komponen: `VersionConflictDialog` tidak menyimpan otomatis dan membuang atau mengisi ulang sesuai tombol.
- MSW: 409 pada `PUT /assignments/{id}` memunculkan dialog dan aksi “terapkan ulang” mengirim versi baru.

## 18. Waktu, zona, bahasa, dan aksesibilitas

Aplikasi penjadwalan penerbangan hidup dari waktu, dan galat zona waktu adalah galat yang paling diam dan paling mahal. Karena itu seluruh logika waktu hanya boleh berada di satu modul, dan modul itu diuji paling ketat.

### Aturan waktu

| Aturan | Isi |
| --- | --- |
| Wire format | Instan selalu UTC ISO dengan `Z` (`2027-02-01T21:00:00Z`). Tanggal murni `YYYY-MM-DD`. Klien tidak pernah mengirim atau menerima jam lokal tanpa zona |
| Zona tampilan | Semua jam yang tampil ke pengguna ditampilkan dalam `Asia/Jakarta` (WIB, UTC+7, tanpa waktu musim panas), apa pun zona peramban. Tidak ada pemilih zona di MVP |
| Satu modul | `shared/util/time.ts` menjadi satu-satunya tempat yang boleh memanggil `date-fns` dan `@date-fns/tz`. Aturan ESLint melarang impor `date-fns` di luar modul itu dan melarang `new Date(` serta `Date.now()` di luar modul itu dan `shared/util/clock.ts` |
| Jam | `clock.ts` menyediakan `now()` yang dapat diganti di tes, sehingga tes tidak bergantung pada jam mesin |
| Hari | “Hari” dalam roster berarti hari kalender WIB. Duty yang melewati tengah malam WIB tampil pada hari mulainya dan diberi tanda “+1” di jam selesainya |
| Rentang bulan | `from` dan `to` untuk jadwal dihitung dari awal dan akhir bulan WIB, lalu dikirim sebagai instan UTC atau tanggal sesuai kontrak |
| Pengisian formulir | Input tanggal dan jam di formulir (misalnya penerbangan) berarti WIB. Fungsi `wibToUtcIso(date, time)` mengubahnya |

Fungsi minimal di `time.ts`: `formatDate`, `formatTime` (HH:mm), `formatDateTime`, `formatDay` (Sen, 1 Feb), `formatMonth`, `startOfMonthWib`, `endOfMonthWib`, `wibToUtcIso`, `utcIsoToWibParts`, `eachDayWib(from, to)`, `isSameDayWib`, `minutesToDuration` (“7 j 30 m”), dan `daysUntil`. Semuanya murni (kecuali yang memakai `now()`).

### Komponen waktu

`TimeText`, `DateText`, dan `DurationText` (bagian 9) membungkus fungsi di atas. Elemen `<time datetime="...">` memuat nilai ISO asli supaya mesin dan pembaca layar mengerti. Jam selalu menyertakan “WIB” pada tempat pertama sebuah layar (judul bagian) dan tidak diulang di setiap sel.

### Tes waktu (wajib, di `time.test.ts`)

- Konversi dua arah pada contoh 22:30 UTC menjadi 05:30 WIB hari berikutnya.
- Batas bulan: 31 Jan 2027 17:30 UTC adalah 1 Feb 00:30 WIB sehingga masuk Februari.
- Duty melewati tengah malam WIB mendapat tanda +1.
- Hari pada awal dan akhir tahun.
- Zona peramban diganti (`TZ=America/New_York` dan `TZ=Pacific/Auckland` pada Vitest) tanpa mengubah keluaran.
- `minutesToDuration` pada 0, 59, 60, 61, dan 1.800 menit.

### Bahasa

- Satu bahasa, `id`, lewat `vue-i18n` agar teks tidak tersebar di templat. Pesan di `src/shared/i18n/id/*.ts`, dikelompokkan per fitur (`common`, `auth`, `roster`, `crew`, `leave`, `swap`, `solver`, `errors`).
- Teks pelanggaran, galat, dan notifikasi **dari API** tampil apa adanya dan tidak dipindah ke berkas pesan.
- Kunci pesan berbentuk `fitur.bagian.kunci`. Tes memeriksa tidak ada kunci yang dipakai tetapi tidak ada, dan tidak ada kunci yatim; satu skrip `pnpm i18n:check` dijalankan di CI.
- Format angka dan tanggal memakai `Intl` dengan locale `id-ID`. Jam memakai 24 jam. Pemisah ribuan titik, desimal koma, dan jam terbang ditampilkan sebagai jam dan menit, bukan desimal.
- Gaya bahasa: formal ringan, kalimat pendek, hindari singkatan yang tidak umum, istilah penerbangan dipertahankan (pairing, duty, roster) dengan penjelasan pada tempat pertama muncul (tooltip atau teks pendamping).

### Aksesibilitas

Targetnya WCAG 2.1 AA untuk layar kru dan scheduler, dalam batas wajar untuk sebuah proyek portofolio.

| Area | Aturan |
| --- | --- |
| Warna | Kontras teks 4,5:1 dan komponen UI 3:1 pada token. Status dan pelanggaran tidak pernah hanya berbeda warna: selalu ada ikon dan teks |
| Papan roster | Berupa tabel semantik dengan `th scope`, bukan kumpulan `div`. Sel yang interaktif dapat difokuskan; navigasi panah antarsel dengan pola `roving tabindex`. Pelanggaran punya teks tersembunyi bagi pembaca layar (“Kru X, 3 Februari, 1 pelanggaran”) |
| Papan sebagai pengganti | Tampilan **Daftar pairing** adalah jalur lengkap tanpa matriks; semua aksi tulis tersedia di sana, sehingga papan dapat dilewati bagi yang membutuhkan |
| Dialog dan laci | Fokus pindah ke dalam saat dibuka, terperangkap, dan kembali ke pemicu saat ditutup. Esc menutup, kecuali dialog dengan perubahan belum disimpan (meminta konfirmasi) |
| Formulir | Setiap kolom punya label tertaut, galat dihubungkan lewat `aria-describedby` dan diumumkan (`role="alert"` pada ringkasan), fokus ke kolom salah pertama sesudah kirim gagal |
| Toast | Wilayah `aria-live="polite"`; galat penting `assertive` |
| Tabel | Judul tabel, `caption` bagi pembaca layar, urutan yang dapat diurutkan diumumkan lewat `aria-sort` |
| Polling | Perubahan yang diumumkan (banner “Rekan mengubah roster ini”) memakai wilayah live, bukan fokus yang dipindahkan |
| Gerak | Menghormati `prefers-reduced-motion` (tanpa animasi bilah dan transisi) |
| Ukuran target | Target sentuh minimal 44 px pada layar kru |
| Bahasa dokumen | `<html lang="id">` |

Pemeriksaan: `eslint-plugin-vuejs-accessibility` aktif di CI, `axe` dijalankan pada E2E untuk halaman utama setiap peran (tidak boleh ada pelanggaran tingkat serius atau kritis), dan satu uji manual dengan keyboard saja (daftar pada bagian 22).

### Tes bagian ini

- Unit: seluruh daftar di atas untuk `time.ts`; `i18n:check` lulus.
- Komponen: dialog menjebak dan mengembalikan fokus; `LimitMeter` memuat teks, bukan hanya warna.
- E2E dengan `axe`: login, `/me`, roster (kedua tampilan), dan tabel kru.

## 19. Strategi tes dan skenario E2E

Tujuan tes frontend bukan angka cakupan, melainkan keyakinan bahwa (1) kontrak backend dipakai dengan benar, (2) aturan tampilan yang rawan salah (waktu, status, izin) terkunci oleh tes murni, dan (3) alur utama demo berjalan utuh terhadap backend sungguhan.

### Tingkatan

| Tingkat | Alat | Apa yang diuji | Sasaran |
| --- | --- | --- | --- |
| Unit | Vitest | Fungsi murni: `time.ts`, `statusLabels`, `describeError`, `buildBoardMatrix`, izin, pemetaan notifikasi, kebijakan polling, `useIdempotencyKey` | Semua modul murni dicakup; ambang cakupan baris 90% hanya untuk folder `shared/util` dan fungsi murni fitur |
| Komponen | Vitest, Vue Test Utils, MSW | Komponen bersama dan dialog utama: perilaku, bukan tampilan piksel. Respons backend disimulasikan MSW dengan contoh dari `openapi.json` | Setiap komponen bersama punya tes; setiap dialog tulis punya tes jalur sukses dan satu jalur galat |
| Kontrak | Skrip + `openapi.json` | Antarmuka `XApi` cocok dengan operasi di kontrak; mutasi berversi punya parameter versi; tidak ada pemanggilan jalur yang tak ada di kontrak | Berjalan di CI sebagai tes biasa |
| Arsitektur | `eslint-plugin-boundaries`, tes impor | Arah dependensi bagian 4; hanya `apis.ts` dan tes mengimpor `*Impl` | Gagal CI bila dilanggar |
| E2E | Playwright | Alur lengkap melalui peramban terhadap backend sungguhan dengan data seed | Delapan skenario emas (di bawah) dan satu skenario demo |
| Aksesibilitas | `axe` di Playwright | Halaman utama tiap peran | Nol pelanggaran serius dan kritis |

Tes visual berbasis tangkapan layar tidak dipakai: biayanya pemeliharaan lebih besar daripada manfaatnya untuk proyek ini.

### MSW: aturan pemakaian

- Penangan MSW berada di `src/test/msw/` dan dihasilkan sedekat mungkin dari contoh dalam `openapi.json`; bentuk data tangan hanya bila skema tidak memberi contoh.
- Satu pabrik data (`src/test/factories`) per objek kontrak: `makePairing()`, `makeViolation()`, `makeSolverRun()`, dst. Pabrik memakai tipe hasil generasi sehingga bentuk yang salah gagal saat kompilasi.
- Penangan galat tersedia sebagai fungsi (`errorHandler('VERSION_CONFLICT', 409, {currentVersion: 4})`) memakai bentuk JSON galat bagian 6.
- Tes tidak boleh memanggil jaringan sungguhan; MSW dikonfigurasi `onUnhandledRequest: 'error'`.
- Penyedia API untuk tes dipasang lewat `provideApis(testApis)`; tes komponen yang tidak mengenai HTTP dapat memasang `XApi` palsu di tempat `*Impl` (inilah alasan antarmuka itu ada).

### E2E: lingkungan

1. Backend dijalankan lewat `docker compose` dari repo backend (atau berkas compose di `e2e/` yang memakai citra rilis backend) dengan profil `demo` sehingga data seed terisi.
2. Playwright membaca `E2E_BASE_URL` dan `E2E_API_URL`, serta nama pengguna dan kata sandi demo dari variabel lingkungan; **kata sandi tidak ditulis di repo**.
3. Setiap berkas uji memulai dengan `POST /admin/demo-data/reset` memakai akun admin (hanya pada lingkungan demo), sehingga skenario tidak bergantung urutan.
4. Login sekali per peran lewat `storageState` yang dibuat saat setup dan tidak di-commit.
5. Gagal uji menyimpan jejak, video, dan tangkapan layar sebagai artefak CI.

### Delapan skenario emas

Masing-masing berupa satu berkas di `e2e/tests/` dan menjadi kriteria penerimaan milestone yang disebut di bagian 21.

| ID | Peran | Skenario | Milestone |
| --- | --- | --- | --- |
| T1 | semua | Login berhasil per peran, login salah menampilkan pesan yang sama untuk nama dan kata sandi, rute terlarang menampilkan halaman akses ditolak, keluar membersihkan sesi | FM0 |
| T2 | scheduler | Membuka roster periode seed, melihat ringkasan dan pelanggaran, berpindah antara Papan dan Daftar pairing | FM1 |
| T3 | scheduler | Menugaskan kru ke slot kosong: dry-run layak lalu tersimpan; kandidat tak layak tampil dengan alasan; penugasan ilegal ditolak dengan pelanggaran | FM1 |
| T4 | scheduler dan kru | Menerbitkan periode: menolak saat ada `ERROR` dengan daftar penyebab; sesudah diperbaiki berhasil; kru kemudian melihat jadwal dan notifikasi | FM1 dan FM2 |
| T5 | scheduler | Mengubah penugasan pada periode terbit: wajib alasan; kru terkait menerima notifikasi; entri audit tercatat | FM2 |
| T6 | kru | Melihat jadwal dan sisa batas jam, mengunduh iCal, mengajukan dan membatalkan cuti | FM2 dan FM3 |
| T7 | kru dan scheduler | Alur tukar jadwal penuh sampai disetujui, jadwal keduanya berubah; satu varian ditolak | FM3 |
| T8 | scheduler | Dua tab membuka entitas sama: simpan di tab pertama, simpan di tab kedua menghasilkan dialog konflik versi dan pengguna memilih muat ulang | FM1 |

Skenario tambahan **Demo** (`demo.spec.ts`, bagian 22) menjalankan jalur yang ditunjukkan ke perekrut: scheduler masuk, menjalankan solver pada periode setengah terisi, menerima usulan, menerbitkan, lalu kru masuk dan melihat jadwalnya.

### Aturan menulis E2E

- Pemilih memakai peran dan label (`getByRole`, `getByLabel`), tidak memakai kelas CSS. Atribut `data-testid` hanya untuk tempat yang tidak punya peran bermakna (sel papan, misalnya).
- Tidak ada `waitForTimeout`; tunggu kondisi (`expect(...).toBeVisible()`).
- Data yang dibutuhkan dibuat lewat API di `beforeEach` (fixture), bukan lewat klik UI, kecuali yang diuji memang alurnya.
- Tes tidak bergantung pada kredensial atau id tertentu; mereka membaca dari seed berdasarkan nama pengguna kru yang sudah dikenal (`ad-1001`, `scheduler1`).
- Satu skenario, satu niat; panjang maksimal sekitar 40 baris per tes.

### Tes khusus risiko

- Sesi: token kedaluwarsa memicu satu permintaan perbarui meski tiga permintaan gagal bersamaan (satu panggilan `/auth/refresh`); gagal perbarui mengakhiri sesi dan mengalihkan dengan `redirect` aman.
- Pengalihan terbuka: `?redirect=//evil.example` dan `?redirect=https://evil.example` diabaikan.
- Token tidak bocor: tes memeriksa `localStorage` kosong, token akses tidak ada di `sessionStorage`, dan tidak muncul di URL.
- Kata sandi demo tidak ada di berkas `dist/` hasil build (skrip `grep` di CI).

### Tes bagian ini

Bagian ini sendiri diverifikasi oleh daftar centang di bagian 22: semua skenario T1 sampai T8 hijau terhadap seed v1.0.0 backend.

## 20. Build, Docker, CI/CD, dan penerapan

Tujuannya: siapa pun dapat menjalankan frontend dan backend bersama dengan satu perintah, dan perekrut dapat membuka demo hidup lewat satu tautan. Semua nilai konfigurasi masuk lewat lingkungan; tidak ada rahasia di repo atau di bundel.

### Skrip `package.json`

| Skrip | Fungsi |
| --- | --- |
| `dev` | Vite dev server dengan proksi `/api` ke `VITE_DEV_PROXY_TARGET` |
| `build` | `vue-tsc --noEmit` lalu `vite build` |
| `preview` | Menyajikan hasil build secara lokal |
| `gen:api` | Membuat `src/api/schema.d.ts` dari `contract/openapi.json` |
| `lint` | ESLint (termasuk `boundaries` dan aksesibilitas) |
| `format:check` | Prettier tanpa menulis |
| `typecheck` | `vue-tsc --noEmit` |
| `test` | Vitest sekali jalan |
| `test:cov` | Vitest dengan cakupan |
| `i18n:check` | Pemeriksa kunci pesan |
| `check:contract` | Skrip tes kontrak (bagian 19) |
| `e2e` | Playwright terhadap `E2E_BASE_URL` |
| `verify` | Rangkaian: `gen:api` (lalu `git diff --exit-code`), `lint`, `typecheck`, `test`, `i18n:check`, `check:contract`, `build` |

`verify` adalah satu perintah yang sama dengan yang dijalankan CI, dan agent menjalankannya sebelum melapor selesai pada setiap milestone.

### Variabel lingkungan

| Variabel | Dibaca saat | Isi |
| --- | --- | --- |
| `VITE_API_BASE_URL` | build | Bawaan `/api/v1` (relatif, supaya satu citra bekerja di mana saja di belakang proksi) |
| `VITE_DEMO_HINTS` | build | `true` menampilkan tombol bantu pengisi nama pengguna (bagian 7). Hanya pada build demo |
| `VITE_APP_VERSION` | build | Diisi dari tag git; tampil di kaki halaman dan galat |
| `VITE_DEV_PROXY_TARGET` | dev | Alamat backend lokal, bawaan `http://localhost:8080` |
| `E2E_BASE_URL`, `E2E_API_URL`, `E2E_ADMIN_USER`, `E2E_ADMIN_PASSWORD`, `E2E_DEMO_PASSWORD` | e2e | Hanya di mesin dan secrets CI, tidak pernah di repo |

Semua `VITE_*` terlihat oleh siapa pun yang membuka bundel. Karena itu **tidak ada** `VITE_*` yang berisi kata sandi, kunci, atau token. Berkas `.env.example` memuat semua nama dengan nilai contoh yang aman, dan `.env*` ada di `.gitignore`.

### Docker

Citra dibuat bertahap (multi-stage):

1. **Build**: citra Node LTS (versi dari ADR), `corepack enable`, `pnpm install --frozen-lockfile`, `pnpm build`.
2. **Runtime**: citra nginx ringan, menyalin `dist/` dan `nginx.conf`, berjalan sebagai pengguna non-root, tanpa Node di citra akhir.

`nginx.conf` memuat:

- Fallback SPA: permintaan tanpa berkas cocok mengarah ke `index.html` (`try_files $uri /index.html`), kecuali yang diawali `/api`.
- Proksi `/api/` ke layanan backend (`proxy_pass http://backend:8080`) bila dijalankan lewat compose; nama host dapat dikonfigurasi lewat templat lingkungan nginx. Tanpa proksi ini tidak ada masalah CORS, dan itu keputusan yang dipilih (bagian 23).
- Cache: berkas bernama hash di `/assets/` dengan `Cache-Control: public, max-age=31536000, immutable`; `index.html` dengan `no-cache`.
- Kompresi gzip untuk teks.
- Header keamanan: `Content-Security-Policy` (`default-src 'self'`; `img-src 'self' data:`; `style-src 'self' 'unsafe-inline'` karena PrimeVue memakai gaya sebaris; `connect-src 'self'`; `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` yang menutup fitur yang tidak dipakai. Kebijakan diuji dengan membuka seluruh layar utama dan memastikan konsol bebas pelanggaran CSP.
- Titik kesehatan `/healthz` yang mengembalikan 200.

`docker-compose.yml` di repo ini menjalankan tiga layanan untuk demo lokal: `db` (PostgreSQL), `backend` (citra rilis atau build dari repo backend, profil `demo`), dan `web` (citra ini). Satu perintah, `docker compose up`, menghasilkan aplikasi di `http://localhost:8081`. Kata sandi database dan kata sandi demo dibaca dari berkas `.env` lokal yang tidak di-commit.

### CI (GitHub Actions)

| Alur kerja | Pemicu | Langkah |
| --- | --- | --- |
| `ci.yml` | pull request dan push ke cabang selain `main` | Pasang Node dan pnpm dengan cache, `pnpm install --frozen-lockfile`, `pnpm verify`, unggah laporan cakupan |
| `e2e.yml` | pull request ke `main` dan pemicu manual | Naikkan backend lewat compose, tunggu `/actuator/health` atau titik kesehatan backend, jalankan Playwright, unggah jejak saat gagal |
| `release.yml` | tag `v*` | `verify`, bangun citra, dorong ke registri kontainer (GHCR), buat catatan rilis |

Pengamanan CI: izin token minimal (`contents: read`), tindakan pihak ketiga dikunci ke SHA atau versi tetap, rahasia hanya lewat `secrets`, dan langkah `grep` yang gagal bila string kata sandi demo muncul di `dist/`. Cabang `main` terlindungi: `ci` dan `e2e` harus hijau.

### Penerapan demo

Satu pilihan bawaan yang murah, tetapi agent tidak menerapkan ke layanan apa pun tanpa perintah pengguna:

1. Dokumentasikan di `docs/deploy.md` dua jalur: (a) satu VPS kecil dengan `docker compose` dan Caddy atau nginx berikut sertifikat TLS, (b) PaaS yang menjalankan citra kontainer.
2. Siapkan berkas konfigurasi untuk jalur (a) dan kerangka untuk jalur (b), tetapi **jangan menjalankan penerapan, membuat akun, atau mendaftarkan domain**; itu langkah pengguna.
3. Bila demo dibuka publik: build dengan `VITE_DEMO_HINTS=true`, backend dengan data seed fiktif saja, dan kata sandi demo dibagikan hanya kepada orang yang diundang (bukan di README publik).
4. Pasang batasan: `POST /admin/demo-data/reset` tidak dapat dipanggil dari luar jaringan, atau akun admin tidak dibagikan.

### README

README repo frontend memuat, dalam bahasa Indonesia atau Inggris yang konsisten dengan repo backend: tangkapan layar (dua sampai empat) di `docs/img/`, tujuan proyek, daftar fitur menurut peran, diagram lapisan (§5), cara menjalankan (compose satu perintah dan dev manual), akun demo (nama pengguna, bukan kata sandi), cara menjalankan tes, keputusan desain utama dengan tautan ke ADR, batasan yang diketahui, dan tautan ke README backend. Bagian “Yang akan saya kerjakan berikutnya” memuat hal yang sengaja dipotong.

### Tes bagian ini

- `docker compose up` dari klon bersih menghasilkan aplikasi yang dapat dimasuki dalam kurang dari lima menit.
- `curl -I` ke berkas `index.html` dan `assets/*.js` menunjukkan header cache dan keamanan yang benar.
- CI hijau pada cabang kosong dan merah ketika aturan batas lapisan sengaja dilanggar (diuji sekali, lalu dicabut).

## 21. Milestone dan prompt siap pakai

Frontend dikerjakan dalam lima milestone, tanggal 1 sampai 14 Februari 2027 (1 Februari adalah hari Senin). Setiap milestone berakhir dengan keadaan yang dapat dijalankan dan `pnpm verify` hijau; tidak ada milestone yang berakhir dengan kode setengah jadi.

### Jadwal

| Milestone | Tanggal | Isi | Skenario E2E | Prioritas |
| --- | --- | --- | --- | --- |
| FM0 Fondasi | 1 sampai 2 Feb | Repo, perkakas, klien API dan tipe, lapisan `XApi`, sesi dan login, rute dan shell, komponen bersama, util waktu | T1 | P0 |
| FM1 Roster | 3 sampai 7 Feb | Daftar periode, kalender roster (daftar pairing dan panel dahulu, Papan matriks kemudian), validasi dan penugasan, pelanggaran, terbitkan | T2, T3, T4 (bagian scheduler), T8 | P0 |
| FM2 Kru | 8 sampai 9 Feb | Jadwal pribadi, batas jam, notifikasi, perubahan pada periode terbit dengan alasan | T4 (bagian kru), T5, T6 (sebagian) | P0 |
| FM3 Alur lanjutan | 10 sampai 12 Feb | Cuti, tukar jadwal, solver | T6 (sisanya), T7, Demo | P1 |
| FM4 Penyelesaian | 13 sampai 14 Feb | Data master, audit, laporan, iCal, polesan aksesibilitas, Docker dan CI, penerapan demo, README | Seluruh T1 sampai T8 hijau | P2 dan penutup |

Jadwal ini padat dan disengaja: kontrak backend sudah beku, sehingga tidak ada pekerjaan menunggu. Bila terlambat, buang dari bawah menurut urutan potong (bagian 3): pengguna, laporan, audit, referensi, penerbangan dan pairing CRUD, solver, tukar jadwal, cuti. P0 tidak pernah dipotong. Papan matriks dapat diganti oleh tampilan Daftar pairing saja pada FM1 bila waktunya habis; keputusan itu dicatat di `docs/adr/` dan README.

### Pembuka umum untuk setiap sesi

Setiap prompt milestone di bawah dimulai dengan kalimat pembuka ini. Tempel utuh.

```text
Baca CLAUDE.md, docs/PRD.md (PRD teknis frontend, salinan dari dokumen ini) dan contract/openapi.json. Kamu mengerjakan satu milestone, bukan seluruh proyek. Kerjakan hanya yang disebut di milestone ini. Jangan mengarang endpoint, bidang, atau kode galat yang tidak ada di contract/openapi.json. Bila kontrak dan PRD berbeda, kontrak yang menang: hentikan, tuliskan perbedaannya di docs/CONTRACT_QUESTIONS.md, ambil asumsi paling aman, dan lanjutkan. Jangan ubah folder contract/. Jalankan `pnpm verify` sebelum melapor. Laporkan: apa yang selesai, apa yang tidak, asumsi yang kamu ambil, dan hasil verify.
```

### FM0 Fondasi

```text
[Pembuka umum]

Milestone FM0 (PRD bagian 4 sampai 10, 17 dan 18):
1. Inisialisasi repo roster-web sesuai bagian 4: pilih versi stabil terbaru dan catat di docs/adr/0001-versions.md. Pasang semua perkakas (ESLint flat, Prettier, vue-tsc, eslint-plugin-boundaries, vuejs-accessibility, Vitest, MSW, Playwright). Buat skrip package.json bagian 20.
2. Salin contract/openapi.json dari repo backend (tag v0.5.0 atau yang lebih baru), buat `pnpm gen:api`, dan satu klien openapi-fetch dengan middleware bagian 6 (header, X-Request-Id, ApiError, 401 sekali ulang).
3. Buat antarmuka XApi dan XApiImpl untuk tag auth dan referensi, penyedia di src/app/providers/apis.ts, aturan boundaries bagian 4 dan 5, serta tes arsitektur.
4. Sesi dan login bagian 7, termasuk single-flight refresh dan pengalihan aman, usePermissions, dan guard rute.
5. Peta rute bagian 8 (halaman kosong bertuliskan nama untuk yang belum dikerjakan), AppShell, navigasi per peran, /login, /forbidden, /404.
6. tokens.css, statusLabels, komponen bersama bagian 9 yang dibutuhkan FM1, time.ts beserta tesnya (bagian 18), i18n dan i18n:check.
7. Buat .env.example, .gitignore, README awal, dan ci.yml.

Done bila: verify hijau, skenario T1 hijau terhadap backend lokal, tes waktu dan sesi lulus, tak ada import *Impl di luar apis.ts dan tes.
```

### FM1 Roster

```text
[Pembuka umum]

Milestone FM1 (PRD bagian 11, 12, 17 dan tes 19):
1. Tambah PeriodsApi, PairingsApi, AssignmentsApi, dan lainnya yang dibutuhkan lewat pola XApi/XApiImpl dan komposabel useXQuery/useXMutation.
2. /periods (daftar dan dialog buat).
3. Kalender roster: header, ringkasan, tampilan Daftar pairing dengan panel pairing LEBIH DULU; setelah itu Papan kru (buildBoardMatrix dengan tesnya). Jangan menyentuh Papan sebelum Daftar pairing, panel, dan penugasan berfungsi penuh.
4. Dialog Pilih kru dengan kandidat dan dry-run, buat, ganti, hapus penugasan, ReasonDialog untuk periode terbit.
5. Violations panel dan /periods/:periodId/violations.
6. Terbitkan, buka kembali, arsipkan.
7. Matriks galat bagian 17: describeError, VersionConflictDialog, useIdempotencyKey, tabel invalidasi, usePolling untuk banner perubahan rekan.
8. E2E T2, T3, T4 (sampai terbit), T8.

Done bila: scheduler dapat menyusun periode seed sampai terbit tanpa memakai selain UI; E2E T2, T3, T8 hijau; verify hijau.
```

### FM2 Kru

```text
[Pembuka umum]

Milestone FM2 (PRD bagian 14 dan 17):
1. MeApi dan NotificationsApi, halaman /me (Agenda dan Kalender), kartu batas jam termasuk kru kabin, pemilih bulan dengan aturan bulan awal.
2. NotificationBell, /notifications, peta tujuan notifikasi, polling 60 detik.
3. Pastikan perubahan pada periode terbit (FM1) mengirim alasan dan memunculkan notifikasi pada kru terkait dalam E2E.
4. Uji ukuran layar 375 px tanpa gulir mendatar.
5. E2E T4 (bagian kru), T5, dan T6 yang belum memerlukan cuti.

Done bila: kru ad-1001 melihat jadwal dan sisa batas jam setelah scheduler menerbitkan; T4, T5 hijau; axe nol pelanggaran serius pada /me; verify hijau.
```

### FM3 Alur lanjutan

```text
[Pembuka umum]

Milestone FM3 (PRD bagian 15, 16 (solver saja) dan 17):
1. LeaveApi dan layar cuti kru dan scheduler, termasuk conflicts[] dan LEAVE_CONFLICTS_WITH_ASSIGNMENTS.
2. SwapApi dan layar tukar jadwal kru dan scheduler, jalur status tiga langkah, SWAP_ILLEGAL.
3. SolverApi dan layar solver: formulir, polling dengan kebijakan bagian 16, usulan, terima ALL dan SELECTED, rejected[].
4. Tes MSW urutan status solver, tes fungsi canXxx.
5. E2E T6 (cuti), T7, dan skenario Demo.

Done bila: skenario Demo hijau terhadap seed; semua status akhir solver tampil dengan pesan yang benar di tes MSW; verify hijau.
```

### FM4 Penyelesaian

```text
[Pembuka umum]

Milestone FM4 (PRD bagian 13, 16 (audit, laporan, iCal), 18, 20, 22):
1. Layar data master: kru dan tab-tabnya, penerbangan, pembuat pairing, referensi, pengguna, dengan pola formulir bagian 13.
2. Audit, laporan beban kerja (satu grafik), unduhan iCal.
3. Polesan aksesibilitas bagian 18 dan jalankan axe pada semua halaman utama tiap peran.
4. Dockerfile, nginx.conf, docker-compose.yml, e2e.yml dan release.yml, docs/deploy.md. JANGAN menerapkan ke layanan mana pun.
5. README lengkap dengan tangkapan layar, docs/adr untuk keputusan yang diambil, dan bagian batasan yang diketahui.
6. Jalankan daftar rilis bagian 22 dan laporkan setiap butir lulus atau tidak.

Done bila: seluruh T1 sampai T8 dan Demo hijau; docker compose up dari klon bersih berfungsi; daftar rilis bagian 22 lengkap.
```

### Bila Claude Code tersangkut

Tiga kegagalan berturut-turut pada hal yang sama, atau lebih dari 45 menit pada satu butir: hentikan, tulis di `docs/BLOCKERS.md` apa yang dicoba dan hasilnya, ambil jalan paling sederhana yang memenuhi aturan CLAUDE.md, dan lanjut ke butir berikutnya. Jangan melonggarkan aturan lint, boundaries, atau tes agar hijau; tandai tes yang dilewati dengan alasan tertulis dan laporkan.

## 22. Definition of done dan daftar rilis

Sebuah milestone dinyatakan selesai hanya bila seluruh butir DoD-nya lulus dan bukti disebut dalam laporan agent. “Seharusnya jalan” tidak dihitung.

### DoD per milestone

| Milestone | Butir yang harus lulus |
| --- | --- |
| Semua | `pnpm verify` hijau; tidak ada `// @ts-ignore`, `any` eksplisit, atau `eslint-disable` tanpa komentar alasan; tidak ada `console.log` tersisa; tidak ada TODO tanpa nomor catatan di `docs/BLOCKERS.md`; commit kecil dengan pesan jelas; bukan push ke `main` |
| FM0 | Skenario T1 hijau; aturan boundaries aktif dan diuji; `*Impl` hanya diimpor `apis.ts` dan tes; `time.test.ts` lengkap; sesi: satu panggilan refresh untuk tiga 401 bersamaan; token tidak ada di `localStorage` |
| FM1 | T2, T3, T8 hijau; T4 hijau sampai tahap terbit; dialog kandidat memakai dry-run; setiap mutasi roster memakai `Idempotency-Key` bila kontrak mensyaratkan dan `If-Match` bila berversi; alasan perubahan wajib pada periode terbit; konflik versi memunculkan dialog |
| FM2 | T4 penuh, T5 hijau; layar `/me` tanpa gulir mendatar pada 375 px; notifikasi muncul pada polling berikutnya; kru kabin menampilkan catatan, bukan kartu kosong; axe nol pelanggaran serius pada `/me` |
| FM3 | T7 dan Demo hijau; seluruh status akhir solver ditangani dan diuji MSW; polling berhenti pada status akhir dan saat tab tersembunyi; `SWAP_ILLEGAL` dan `LEAVE_CONFLICTS_WITH_ASSIGNMENTS` menampilkan daftar dari API |
| FM4 | T1 sampai T8 dan Demo hijau terhadap seed v1.0.0; compose satu perintah berfungsi dari klon bersih; semua butir daftar rilis di bawah |

### Daftar rilis `v1.0.0` (frontend)

Dijalankan berurutan pada FM4 dan dilaporkan satu per satu.

**Kontrak dan arsitektur**

- [ ] `contract/openapi.json` sama dengan yang dirilis backend `v1.0.0`; `gen:api` tidak menghasilkan diff.
- [ ] Tidak ada panggilan HTTP di luar `*ApiImpl`; tidak ada jalur yang tidak ada di kontrak.
- [ ] Semua fungsi `PUT`, `PATCH`, `DELETE` pada sumber berversi menerima versi.
- [ ] Tidak ada aturan roster yang dihitung di klien (pencarian `7`, `1000`, `FDP` dan angka batas dalam `src/` hanya ada di kode tampilan bersih dan tes).

**Keamanan**

- [ ] Tidak ada rahasia, kata sandi, atau token di repo, bundel `dist/`, atau log. `grep` CI hijau.
- [ ] `localStorage` kosong setelah sesi; token akses hanya di memori; token penyegar hanya di `sessionStorage` dan dihapus saat keluar.
- [ ] Pengalihan `?redirect=` terbuka ditolak (dua contoh uji).
- [ ] CSP aktif dan konsol bebas pelanggaran pada seluruh layar utama.
- [ ] Tombol dan rute menurut peran sudah diuji, dan diingat bahwa ini hanya kenyamanan, bukan keamanan.

**Fungsional**

- [ ] Seluruh P0 dan P1 berfungsi; P2 yang terpotong tercantum di README bagian “Belum dikerjakan”.
- [ ] Seluruh matriks galat bagian 17 memiliki tes.
- [ ] Sepuluh pesan galat acak diperiksa secara manual: pengguna bisa menjelaskan apa yang salah dan apa yang harus dilakukan.
- [ ] Waktu: nilai UTC dari API tampil WIB pada roster, jadwal pribadi, notifikasi, audit; formulir penerbangan mengirim UTC yang benar.

**Kualitas**

- [ ] Uji manual hanya dengan keyboard: login, membuka roster, menugaskan kru lewat Daftar pairing dan dialog, menerbitkan, keluar.
- [ ] Uji manual pada ponsel (atau emulasi 375 px): login kru, `/me`, notifikasi, ajukan cuti.
- [ ] Axe nol pelanggaran serius dan kritis pada halaman utama tiap peran.
- [ ] Waktu muat halaman login dan `/me` pada koneksi 4G tersimulasi di bawah 3 detik (Lighthouse atau catatan manual, dilaporkan angkanya).
- [ ] Ukuran bundel awal dicatat (dengan pemisahan kode per rute) dan tidak memuat pustaka grafik di halaman selain laporan.

**Pengiriman**

- [ ] README lengkap (bagian 20) dengan 2 sampai 4 tangkapan layar nyata.
- [ ] `docs/adr/` memuat versi, dan keputusan yang menyimpang dari PRD.
- [ ] `docker compose up` dari klon bersih berfungsi; CI dan E2E hijau pada `main`.
- [ ] Tag `v1.0.0` dibuat setelah semuanya di atas lulus.

### Laporan akhir agent

Setelah FM4 agent menulis `docs/FINAL_REPORT.md`: tabel layar (selesai, sebagian, tidak dikerjakan), hasil setiap butir daftar rilis dengan bukti (perintah dan keluarannya), daftar asumsi yang dibuat, daftar pertanyaan kontrak di `CONTRACT_QUESTIONS.md`, dan tiga hal yang akan diperbaiki lebih dulu bila ada waktu tambahan. Laporan tidak boleh mengklaim butir lulus tanpa bukti.

## 23. Asumsi, risiko, dan hal yang harus diverifikasi

Bagian ini jujur tentang apa yang belum pasti. Beberapa butir bergantung pada bentuk data backend yang baru final saat kontrak dibekukan; yang lain adalah pertukaran yang disengaja. Agent membaca bagian ini sebelum FM0 dan memperbaruinya di akhir.

### Asumsi

| # | Asumsi | Bila salah |
| --- | --- | --- |
| A1 | Backend `v0.5.0` atau lebih baru sudah membekukan `contract/openapi.json` dan semua endpoint di bagian 6 ada | Catat selisih di `CONTRACT_QUESTIONS.md`, tahan layar terkait, dan jangan meniru endpoint |
| A2 | Nama bidang dan bentuk objek di PRD ini (mis. isi `ViolationItem`, `/me/schedule`, `/me/limits`) sama dengan kontrak | Kontrak menang; sesuaikan tipe, bukan kontrak |
| A3 | Bentuk item `GET /pairings` (daftar) cukup untuk Daftar pairing: kode, rentang, jumlah slot terisi dan kosong | Bila kurang, Papan dan Daftar mengambil rincian per pairing dengan batas kesamaan (maksimal 6 permintaan serentak). Minta perubahan backend, jangan membangun jalan pintas |
| A4 | Tidak ada endpoint massal untuk absensi seluruh kru dalam satu periode | Lapisan absensi di Papan dimuat malas per kru yang terlihat |
| A5 | Data seed v1.0.0 memuat satu periode `DRAFT` yang separuh terisi dan satu periode terbit, dengan akun demo per kru | E2E dan skenario Demo disesuaikan dengan seed nyata; bila seed kurang, tambahkan permintaan ke backend |
| A6 | Token penyegar dikembalikan di badan JSON, bukan cookie (keputusan backend) | Bila backend beralih ke cookie HttpOnly, hapus `sessionStorage` dan sesuaikan bagian 7 |
| A7 | Satu pengembang dan satu agent per milestone, tanpa tinjauan sejawat | Tidak ada konsekuensi desain, tetapi kualitas bergantung pada DoD |
| A8 | Desain tampilan sederhana berbasis PrimeVue Aura tanpa desainer | Cukup untuk portofolio; polesan visual di luar cakupan |
| A9 | Nama pengguna kru berpola nomor pegawai huruf kecil (`ad-1001`) dan kata sandi demo dari README backend | Perbarui E2E dan README |

### Risiko dan penanganan

| # | Risiko | Dampak | Penanganan |
| --- | --- | --- | --- |
| R1 | Dua minggu terlalu pendek untuk 22 rute | Tinggi | Urutan prioritas dan urutan potong (bagian 3 dan 21). Daftar pairing lebih dulu daripada Papan. P2 dikerjakan terakhir dan dapat dipotong |
| R2 | Token penyegar di `sessionStorage` dapat dicuri lewat XSS | Sedang | CSP ketat, tidak ada `v-html` tanpa sanitasi (aturan lint), tidak ada skrip pihak ketiga, tidak ada token di URL. Keputusan dicatat di ADR. Pada produksi nyata cookie `HttpOnly` dengan `SameSite` lebih baik; itu keputusan bersama backend |
| R3 | Perubahan kontrak backend setelah pembekuan | Tinggi | `gen:api` dan diff CI menangkapnya; tipe gagal dikompilasi sehingga ketahuan segera |
| R4 | Bentuk daftar dan bidang tak terduga di skema | Sedang | Bagian 6 dan A2: kontrak menang. Pabrik MSW memakai tipe hasil generasi |
| R5 | Papan matriks makan waktu dan rawan galat tampilan | Sedang | Dikerjakan setelah Daftar pairing; fungsi `buildBoardMatrix` murni dan diuji. Dapat diganti Daftar saja |
| R6 | Galat zona waktu | Tinggi bila terjadi | Satu modul, tes dengan zona peramban berbeda, larangan `Date` mentah lewat ESLint |
| R7 | Perlombaan penyegaran token menyebabkan seluruh rantai token dicabut backend | Tinggi | Janji tunggal untuk penyegaran (bagian 7) dengan tes tiga 401 serentak |
| R8 | Banyak permintaan kecil (N+1) pada lapisan absensi dan kandidat | Sedang | Pemuatan malas dan batas kesamaan; catat sebagai batasan di README |
| R9 | Polling membebani backend atau baterai ponsel | Rendah | Hanya tiga polling, berhenti saat tab tersembunyi, interval longgar |
| R10 | Agent menghitung aturan penerbangan sendiri di klien | Tinggi | Aturan #5 CLAUDE.md dan butir daftar rilis; klien hanya menampilkan `violations` |
| R11 | Penyimpangan antara PRD ini dan kenyataan di repo | Sedang | Agent mencatat penyimpangan di `docs/adr/` dan laporan akhir |
| R12 | Aksesibilitas hanya sebagian | Rendah | Target dicantumkan jujur (bagian 18) dan diuji sebagian dengan `axe` dan uji keyboard; selebihnya masuk “Belum dikerjakan” |
| R13 | Data demo dianggap nyata atau memuat data maskapai asli | Hukum, reputasi | Hanya data fiktif; tidak memakai nama maskapai atau data internal; sebutkan nama om dan sepupu pada materi hanya dengan izin mereka |
| R14 | Aturan penerbangan yang ditampilkan dianggap otoritatif | Reputasi | README dan layar “Tentang” menyatakan bahwa aturan disederhanakan dan bukan untuk operasi nyata. Angka CASR di backend belum diverifikasi terhadap sumber resmi (lihat PRD backend bagian 25) |

### Hal yang harus diverifikasi sebelum atau saat FM0

1. Versi pustaka terbaru dan kompatibilitasnya (Vue, Vite, PrimeVue, vue-query, openapi-fetch, VeeValidate, date-fns tz) sebelum dikunci di ADR 0001. Jangan menebak nomor versi dari PRD.
2. Isi sebenarnya `contract/openapi.json`: bentuk daftar `/pairings`, `/solver-runs`, `/swap-requests`, `/leave-requests`, bidang `expiresAt`, dan ada atau tidaknya endpoint daftar run solver.
3. Apakah dry-run `POST /assignments/validate` menerima `changeReason` dan apakah `slotNo` diperlukan.
4. Cara backend menyampaikan asal absensi dari cuti (agar tombol hapus dapat disembunyikan).
5. Nama rute dan bentuk parameter kueri tiap daftar (`page`, `size`, `sort`, filter) sebagaimana tertulis di skema, bukan di PRD.
6. Perilaku `Retry-After` pada 429 di backend.
7. Apakah backend mengizinkan akses dari asal (origin) selain proksi nginx; bila hanya lewat proksi, pengembangan lokal memakai proksi Vite.

### Pertanyaan terbuka untuk pemilik proyek

- Apakah demo hidup akan dibuka publik, dan bila ya, di mana (VPS atau PaaS)? PRD ini menyiapkan berkasnya dan tidak menerapkan apa pun.
- Apakah README berbahasa Indonesia, Inggris, atau dua-duanya? Perekrut internasional lebih mudah dengan Inggris; PRD ini mengikuti bahasa README backend.
- Apakah nama om dan sepupu boleh disebut di README sebagai penasihat domain? Bila belum ada izin, jangan ditulis.
- Setelah 14 Februari: apakah ada waktu untuk tema gelap, PWA, atau notifikasi dorong? Semua itu di luar cakupan saat ini.
