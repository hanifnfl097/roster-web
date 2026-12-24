# Crew Roster Web

Antarmuka web untuk [Crew Roster Manager](https://github.com/hanifnfl097/aerodemo): menyusun, memvalidasi,
dan menerbitkan roster bulanan pilot dan awak kabin maskapai fiktif **AeroDemo Airways**.

> Data seluruhnya fiktif. Ini demo portofolio, **bukan alat operasional maskapai**. Semua aturan roster
> dihitung backend; frontend hanya menampilkan hasil dan penjelasannya.

Status: **FM4a (data master)**. Login dan sesi (FM0); roster periode, penugasan dengan
dry-run aturan, pelanggaran, terbit, buka kembali, arsipkan (FM1); jadwal pribadi kru `/me`, lonceng dan
halaman notifikasi, menu laci di ponsel (FM2); pengajuan dan persetujuan cuti, tukar jadwal dari kartu duty
sampai disetujui scheduler, dan auto-suggest (solver) dengan polling, usulan, dan terima semua atau sebagian
(FM3); data master: kru dengan lima tab (profil, kualifikasi, kredensial, absensi, jadwal dan batas),
penerbangan per periode, penyusun pairing (buat, ubah leg, hapus), referensi bandara dan tipe pesawat
beserta komplemen, dan pengguna (FM4a). Audit, laporan beban kerja, dan compose satu perintah menyusul di FM4b
([docs/PRD-frontend.md](docs/PRD-frontend.md)). Butuh backend **v1.1.0** atau lebih baru.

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

## Menjalankan (dev)

Butuh Node 24 dan pnpm 10 (`corepack enable`), serta backend yang berjalan di `http://localhost:8080`
(lihat README backend).

```bash
pnpm install
cp .env.example .env.local   # opsional; bawaan sudah menunjuk backend lokal
pnpm dev                     # http://localhost:5173, /api diproksikan ke backend
```

Compose satu perintah (frontend + backend + database) menyusul di FM4b.

## Akun demo

Nama pengguna: `admin`, `scheduler1`, `scheduler2`, `ad-1001` sampai `ad-1049` (kru). Kata sandi demo
ada di [README backend](https://github.com/hanifnfl097/aerodemo#readme); tidak ditulis di repo ini atau
di bundel.

## Tes

| Perintah      | Isi                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| `pnpm verify` | Sama dengan CI: tipe kontrak terbaru, lint, format, typecheck, Vitest + cakupan, i18n, tes kontrak, build |
| `pnpm test`   | Vitest (unit dan komponen, API dipalsukan dengan MSW)                                                     |
| `pnpm e2e`    | Playwright terhadap backend E2E (di bawah)                                                                |

E2E memakai backend terpisah agar data demo di mesin Anda tidak tersentuh:

```bash
cp e2e/.env.e2e.example e2e/.env.e2e        # isi nilai acak
docker compose -f e2e/docker-compose.yml up -d   # API di 127.0.0.1:8095, plus solver
pnpm exec playwright install chromium
pnpm e2e
docker compose -f e2e/docker-compose.yml down -v
```

Skenario T1 sampai T9 dan Demo; Demo menjalankan solver sungguhan, sehingga rangkaian penuh butuh sekitar
6 menit. Image backend mengikuti `ROSTER_IMAGE_TAG` (bawaan `1.1.0`).

## Keputusan desain

- [ADR 0001: versi pustaka](docs/adr/0001-versions.md)
- [ADR 0002: penyesuaian terhadap PRD](docs/adr/0002-prd-adjustments.md)
- [Pertanyaan kontrak](docs/CONTRACT_QUESTIONS.md)

## Batasan yang diketahui

- Hanya bahasa Indonesia dan tema terang.
- Lama berjalan solver adalah perkiraan dari jam peramban (ADR 0002 butir 41).
- Dialog Ganti pada posisi yang sudah penuh tidak menampilkan petunjuk kelayakan (ADR 0002 butir 21).
- Bundel awal belum dipecah per rute untuk pustaka UI (peringatan ukuran chunk Vite); dirapikan di FM4b.

## Lisensi

MIT, sama dengan backend.
