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
