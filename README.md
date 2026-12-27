# Crew Roster Web

Antarmuka web untuk [Crew Roster Manager](https://github.com/hanifnfl097/aerodemo): menyusun, memvalidasi,
dan menerbitkan roster bulanan pilot dan awak kabin maskapai fiktif **AeroDemo Airways**.

> Data seluruhnya fiktif. Ini demo portofolio, **bukan alat operasional maskapai**. Semua aturan roster
> dihitung backend; frontend hanya menampilkan hasil dan penjelasannya.

Status: **v1.4.2**, seluruh fase 2 (FM0 sampai FM4) selesai. v1.1.0 menambah petunjuk kelayakan di dialog Ganti dan
pilihan urutan log audit; v1.1.1 memperbaiki temuan audit UI/UX (kontras garis input, cincin fokus, label filter,
spanduk tablet); v1.1.2 memberi label terlihat pada semua filter Select di halaman daftar; v1.2.0 menaikkan teks dasar
akun kru menjadi 16 px dan mengganti input tanggal bawaan peramban dengan pemilih tanggal berbahasa Indonesia; v1.2.1
memakai kode pairing pendek di kalender bulanan kru; v1.3.0 menampilkan rekan sepenerbangan di kartu duty kru;
v1.4.0 menambah tombol Unduh CSV roster periode untuk admin dan scheduler; v1.4.1 menghapus gulir mendatar di
halaman scheduler dan admin pada layar ponsel 375 px; v1.4.2 mencegah grafik beban kerja melebarkan halaman sesaat
sebelum pustaka grafiknya selesai dimuat.
Butuh backend **v1.4.0** atau lebih baru (v1.4.1 menulis posisi kabin "Pramugari/a" di CSV dan notifikasi).
Spesifikasi: [docs/PRD-frontend.md](docs/PRD-frontend.md); laporan rilis: [docs/FINAL_REPORT.md](docs/FINAL_REPORT.md).

## Fitur menurut peran

| Peran     | Yang bisa dilakukan                                                                                                                                                                                                                                                                                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scheduler | Membuat periode; menyusun roster lewat Daftar pairing dan Papan kru dengan dry-run aturan sebelum menugaskan; melihat pelanggaran; menerbitkan, membuka kembali, dan mengarsipkan; auto-suggest (solver) dan menerima usulan semua atau sebagian; menyetujui cuti dan tukar jadwal; data master kru, penerbangan, pairing, dan referensi; audit; laporan beban kerja |
| Admin     | Sama dengan scheduler untuk periode, roster, data master, audit, dan laporan, tanpa antrean cuti dan tukar; mengelola pengguna dan perannya                                                                                                                                                                                                                          |
| Kru       | Jadwal pribadi `/me` (agenda dan kalender WIB, sisa batas jam terbang, unduh iCal); mengajukan cuti; mengajukan tukar jadwal dari kartu duty; notifikasi                                                                                                                                                                                                             |

Semua aturan roster dihitung backend. Peran di frontend hanya menyembunyikan tombol dan rute; otorisasi tetap
di backend.

![Roster periode 2027-01, tampilan Daftar pairing dengan panel pairing](docs/img/roster-list.png)

![Roster periode 2027-01, tampilan Papan kru](docs/img/roster-board.png)

![Auto-suggest periode 2027-01: run selesai, usulan siap diterima](docs/img/solver.png)

<img src="docs/img/me-mobile.png" alt="Jadwal saya di layar ponsel 375 px: sisa batas jam terbang dan agenda" width="320">

## Stack

Vue 3 (`<script setup>`, TypeScript strict), Vite, Vue Router, Pinia (sesi saja), TanStack Vue Query,
openapi-typescript + openapi-fetch (tipe dari kontrak backend), PrimeVue 4 (Aura), VeeValidate + Zod,
date-fns + @date-fns/tz, vue-i18n. Tes: Vitest + Vue Test Utils + MSW, Playwright + axe. Versi dan
alasannya: [ADR 0001](docs/adr/0001-versions.md).

## Lapisan

```mermaid
flowchart LR
  app["app<br/>router, shell, provider"] --> features["features/*<br/>layar per fitur"]
  app --> shared
  features --> shared["shared<br/>util, session, komponen, i18n"]
  features --> api["api<br/>XApi + XApiImpl"]
  shared --> api
  api --> gen["api/generated<br/>tipe dari openapi.json"]
```

- Komponen tidak memanggil `fetch`; semua akses lewat antarmuka `XApi` yang disuntik. `XApiImpl` hanya
  diimpor oleh `src/app/providers/apis.ts` dan tes.
- Tipe API hanya dari `contract/openapi.json` lewat `pnpm gen:api`; berkas hasil generator tidak disunting.
- Waktu disimpan sebagai Instant UTC dan ditampilkan dalam WIB lewat satu modul (`shared/util/time.ts`).
- Access token hanya di memori; refresh token di `sessionStorage`. Peran hanya menyembunyikan UI;
  otorisasi tetap di backend.

Aturan ini dijaga oleh ESLint (`eslint-plugin-boundaries`, `no-restricted-*`) dan `src/test/architecture.test.ts`.

## Menjalankan (satu perintah)

Butuh Docker dengan plugin compose. Menjalankan database, API, pekerja solver, dan web dari citra rilis
backend dan build lokal frontend:

```bash
cp .env.compose.example .env      # isi setiap nilai "replace" dengan nilai acak; jangan di-commit
docker compose up -d --build --wait
# buka http://localhost:8081
docker compose down               # tambah -v untuk menghapus data
```

Hanya web yang membuka port host; API dan database tetap di jaringan compose. Demo publik (VPS dengan Caddy,
PaaS, atau tautan sementara lewat Cloudflare quick tunnel dengan `docker compose --profile tunnel up -d`)
dijelaskan di [docs/deploy.md](docs/deploy.md).

## Menjalankan (dev)

Butuh Node 24 dan pnpm 10 (`corepack enable`), serta backend yang berjalan di `http://localhost:8080`
(lihat README backend). Untuk sekadar mencoba, jalur satu perintah di atas lebih mudah.

```bash
pnpm install
cp .env.example .env.local   # opsional; bawaan sudah menunjuk backend lokal
pnpm dev                     # http://localhost:5173, /api diproksikan ke backend
```

## Akun demo

Nama pengguna: `admin`, `scheduler1`, `scheduler2`, `ad-1001` sampai `ad-1049` (kru). Kata sandi demo
ada di [README backend](https://github.com/hanifnfl097/aerodemo#readme); tidak ditulis di repo ini atau
di bundel. Pada compose satu perintah, kata sandinya adalah `ROSTER_DEMO_PASSWORD` yang Anda isi di `.env`.

## Tes

| Perintah      | Isi                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| `pnpm verify` | Sama dengan CI: tipe kontrak terbaru, lint, format, typecheck, Vitest + cakupan, i18n, tes kontrak, build |
| `pnpm test`   | Vitest (unit dan komponen, API dipalsukan dengan MSW)                                                     |
| `pnpm e2e`    | Playwright terhadap backend E2E (di bawah)                                                                |
| `pnpm build`  | Typecheck lalu build produksi ke `dist/`                                                                  |

E2E memakai backend terpisah agar data demo di mesin Anda tidak tersentuh:

```bash
cp e2e/.env.e2e.example e2e/.env.e2e        # isi nilai acak
docker compose -f e2e/docker-compose.yml up -d   # API di 127.0.0.1:8095, plus solver
pnpm exec playwright install chromium
pnpm e2e
docker compose -f e2e/docker-compose.yml down -v
```

Skenario T1 sampai T9, Demo, dan a11y (axe dan CSP pada halaman utama tiap peran); Demo menjalankan solver
sungguhan, sehingga rangkaian penuh butuh sekitar 7 menit. Image backend mengikuti `ROSTER_IMAGE_TAG` (bawaan
`1.4.1`).

Waktu muat pada 4G tersimulasi diukur terhadap citra web (`docker compose up`), tidak berjalan di CI biasa:

```bash
E2E_PERF=1 E2E_BASE_URL=http://localhost:8081 pnpm exec playwright test e2e/tests/perf.spec.ts
```

Hasil terakhir: `/login` siap dalam 2,0 s dan `/me` dalam 2,6 s (batas PRD 3 s); chart.js hanya terunduh di
halaman laporan.

## Rilis

Tag `v*` menjalankan `.github/workflows/release.yml`: `pnpm verify`, pemeriksaan kata sandi demo di bundel, build
citra `ghcr.io/hanifnfl097/roster-web` (amd64 dan arm64) yang dipindai Trivy, lalu GitHub Release.

## Keputusan desain

- [ADR 0001: versi pustaka](docs/adr/0001-versions.md)
- [ADR 0002: penyesuaian terhadap PRD](docs/adr/0002-prd-adjustments.md)
- [Pertanyaan kontrak](docs/CONTRACT_QUESTIONS.md)
- [Penerapan demo](docs/deploy.md)
- [Laporan rilis v1.0.0 dan v1.1.0](docs/FINAL_REPORT.md)
- Backend: [hanifnfl097/aerodemo](https://github.com/hanifnfl097/aerodemo#readme)

## Batasan yang diketahui

- Hanya bahasa Indonesia dan tema terang.
- Lama berjalan solver adalah perkiraan dari jam peramban (ADR 0002 butir 41).
- Pelaku di audit hanya username; kontrak tidak memuat perannya (ADR 0002 butir 50).
- Tabel laporan tanpa jumlah pairing per kru; skema laporan tidak memilikinya (ADR 0002 butir 53).
- Penyusun pairing memakai tombol, bukan seret dan lepas (ADR 0002 butir 47).

## Yang akan saya kerjakan berikutnya

Hal yang sengaja dipotong dari v1.0.0 (petunjuk kelayakan Ganti dan urutan audit sudah masuk v1.1.0):

1. Peran pelaku di audit, bila backend menambahkannya ke kontrak.
2. Ekspor audit dan laporan (CSV), di luar MVP PRD.
3. Tema gelap dan antarmuka bahasa Inggris; struktur i18n dan token warna sudah siap.
4. Seret dan lepas di penyusun pairing dan Papan kru, dengan alternatif keyboard yang setara.
5. Pengukuran waktu muat otomatis di CI (Lighthouse CI terhadap citra rilis) dan uji visual.

## Lisensi

MIT, sama dengan backend.
