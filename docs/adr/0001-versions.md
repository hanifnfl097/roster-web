# ADR 0001: Versi pustaka

Status: diterima (FM0, 24 Desember 2026)

## Konteks

PRD bagian 4 menetapkan stack tanpa nomor versi. Agent memilih versi stabil terbaru saat FM0, memeriksa
`peerDependencies` tiap paket agar saling cocok, lalu mematok versi persis (`pnpm add -E`). Lockfile
`pnpm-lock.yaml` di-commit dan CI memakai `--frozen-lockfile`.

## Keputusan

| Paket                                     | Versi             | Catatan                                                                      |
| ----------------------------------------- | ----------------- | ---------------------------------------------------------------------------- |
| Node                                      | 24.14 (LTS)       | `.nvmrc`; dipakai CI                                                         |
| pnpm                                      | 10.32.1           | `packageManager` di `package.json`                                           |
| vue                                       | 3.5.48            |                                                                              |
| vite / @vitejs/plugin-vue                 | 8.4.5 / 6.1.2     |                                                                              |
| typescript                                | **5.9.3**         | Bukan 7: typescript-eslint menuntut `<6.1`, openapi-typescript menuntut `^5` |
| vue-tsc                                   | 3.4.4             |                                                                              |
| vue-router                                | 5.7.6             |                                                                              |
| pinia                                     | 4.1.1             | Hanya untuk sesi dan preferensi UI                                           |
| @tanstack/vue-query                       | 5.108.9           |                                                                              |
| openapi-typescript / openapi-fetch        | 7.13.0 / 0.17.0   |                                                                              |
| primevue                                  | **4.5.5**         | Bukan 5: lihat di bawah                                                      |
| @primeuix/themes                          | **2.0.3**         | Pasangan PrimeVue 4 (preset Aura)                                            |
| primeicons                                | **7.0.0**         | Bukan 8: lisensi sama dengan PrimeVue 5                                      |
| vee-validate / @vee-validate/zod          | 4.15.1            |                                                                              |
| zod                                       | **3.25.76**       | Bukan 4: `@vee-validate/zod` menuntut `zod ^3.24`                            |
| date-fns / @date-fns/tz                   | 4.4.0 / 1.5.0     |                                                                              |
| vue-i18n                                  | 11.5.3            |                                                                              |
| chart.js                                  | 4.6.3             | FM4b, disetujui; MIT; dimuat malas hanya di laporan lewat PrimeVue Chart     |
| @vueuse/core                              | 15.1.0            |                                                                              |
| vitest / @vitest/coverage-v8              | 5.1.2             |                                                                              |
| @vue/test-utils                           | 2.6.0             |                                                                              |
| msw                                       | 3.0.13            | API v3: `onUnhandledFrame` menggantikan `onUnhandledRequest`                 |
| jsdom                                     | 31.3.0            |                                                                              |
| @playwright/test / @axe-core/playwright   | 1.66.1 / 4.14.1   |                                                                              |
| eslint / @eslint/js                       | 10.17.0 / 10.0.1  | Konfigurasi flat                                                             |
| typescript-eslint                         | 8.77.0            |                                                                              |
| eslint-plugin-vue / vue-eslint-parser     | 10.14.0 / 10.5.1  |                                                                              |
| eslint-plugin-boundaries                  | 7.4.5             | Aturan `boundaries/dependencies` dengan `policies`                           |
| eslint-import-resolver-typescript         | 4.4.6             | Disetujui pemilik proyek; dibutuhkan boundaries untuk alias `@/`             |
| eslint-plugin-vuejs-accessibility         | 2.6.3             |                                                                              |
| @vue/eslint-config-typescript / -prettier | 14.9.0 / 10.2.0   |                                                                              |
| prettier                                  | 3.10.3            |                                                                              |
| globals / @types/node                     | 17.15.1 / 24.19.5 |                                                                              |

### PrimeVue 4, bukan 5

PrimeVue 5.x dan primeicons 8.x (rilis Juli 2026) tidak lagi berlisensi MIT: keduanya memakai lisensi
PrimeUI yang menuntut license key (versi Community gratis untuk perorangan, tetapi perlu pendaftaran dan
perpanjangan tahunan; tanpa key muncul pemberitahuan lisensi). Pemilik proyek memilih tetap pada jalur
MIT: PrimeVue 4.5.5, `@primeuix/themes` 2.0.3, dan primeicons 7.0.0. Seluruh paket Prime di lockfile
berlisensi MIT. Komponen yang dipakai di FM0 (Button, InputText, Message, Dialog, Skeleton, Toast) punya
API yang sama di kedua versi.

### Citra Docker (FM4b)

| Citra                               | Tag            | Peran                                                  |
| ----------------------------------- | -------------- | ------------------------------------------------------ |
| node                                | 24.14.0-alpine | Tahap build, sama dengan `.nvmrc`                      |
| nginxinc/nginx-unprivileged         | 1.29-alpine    | Runtime tanpa root (uid 101); `apk upgrade` saat build |
| postgres                            | 16             | Database compose, sama dengan backend                  |
| ghcr.io/hanifnfl097/aerodemo-api    | 1.1.0          | `ROSTER_IMAGE_TAG`                                     |
| ghcr.io/hanifnfl097/aerodemo-solver | 1.1.0          | `ROSTER_IMAGE_TAG`                                     |
| cloudflare/cloudflared              | 2026.12.2      | Hanya profil `tunnel`                                  |

## Konsekuensi

- Pembaruan mayor TypeScript dan zod menunggu typescript-eslint, openapi-typescript, dan
  `@vee-validate/zod` mendukungnya.
- Pembaruan ke PrimeVue 5 butuh keputusan lisensi terlebih dahulu.
