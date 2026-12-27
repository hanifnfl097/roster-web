# Laporan rilis v1.0.0 (frontend)

> **v1.4.2** (28 Desember 2026): grafik beban kerja tidak lagi melebarkan halaman 375 px sesaat sebelum chart.js
> selesai dimuat; kanvasnya dikunci selebar wadah (ADR 0002 butir 75, tes baru di `t11-mobile-layout`). Backend
> tetap v1.4.1.

> **v1.4.1** (27 Desember 2026): halaman scheduler dan admin tidak lagi menggulir mendatar di layar 375 px; tabel
> dan papan kru menggulir di wadahnya sendiri (ADR 0002 butir 73, `t11-mobile-layout`). Versi API bawaan 1.4.1, yang
> menulis posisi kabin "Pramugari/a" di CSV dan notifikasi (butir 74). Flake `t6-leave` tidak terulang dalam 20 kali
> jalan beruntun, sehingga tesnya tidak diubah.

> **v1.4.0** (27 Desember 2026): tombol "Unduh CSV" di toolbar halaman roster periode untuk admin dan scheduler,
> memanggil `GET /reports/roster.csv` backend v1.4.0 (ADR 0002 butir 72). Butuh backend v1.4.0; kontrak disalin
> byte-identik dari tag backend `v1.4.0`.

> **v1.3.0** (27 Desember 2026): kartu duty kru menampilkan rekan sepenerbangan (posisi, nama, nomor pegawai) dari
> `ScheduleItem.crewmates` backend v1.3.0 (ADR 0002 butir 71). Butuh backend v1.3.0; kontrak disalin byte-identik
> dari tag backend `v1.3.0`.

> **v1.2.1** (26 Desember 2026): sel kalender bulanan kru menampilkan kode pairing pendek (`T1-2`, bukan
> `P2701-T1-2`), sehingga terbaca utuh di layar 375 px (ADR 0002 butir 70). Kode lengkap tetap ada di label
> aksesibel, petunjuk kursor, dan rincian hari.

> **v1.2.0** (26 Desember 2026) membawa dua perubahan (ADR 0002 butir 68 dan 69):
>
> - Teks dasar akun kru kini 16 px di semua lebar layar, termasuk di dialog. Teks kecil naik ke 14 px. Scheduler
>   dan admin tetap 14 px.
> - Semua input tanggal memakai pemilih tanggal berbahasa Indonesia (dd/mm/yyyy, minggu dimulai Senin). Nilai yang
>   dikirim ke API tetap `YYYY-MM-DD`.

> **Setelah v1.1.2** (26 Desember 2026, tanpa rilis, perilaku aplikasi tidak berubah): suite E2E dirapikan.
>
> - Tes kedua T5 kini mencari notifikasi "Perubahan jadwal pairing". Sebelumnya tes itu lulus berkat notifikasi
>   terbit periode yang sama; serial mode membuat retry menjalankan ulang kedua tes T5.
> - Fixture `freshPage` (`e2e/support/fixtures.ts`) menutup setiap konteks peramban saat teardown.
> - Helper fixture API dan axe tidak lagi disalin per berkas, dan T8 mencocokkan nomor pegawai, bukan kelas CSS.

> **v1.1.2** (26 Desember 2026) memberi label terlihat pada semua filter Select di halaman daftar, seperti Log audit,
> Kru, Pelanggaran periode, dan Pengguna (ADR 0002 butir 67). Labelnya pendek tanpa awalan "Filter".

> **v1.1.1** (25 Desember 2026) memperbaiki temuan audit UI/UX (ADR 0002 butir 65 dan 66):
>
> - garis input 4,76:1 (sebelumnya 1,48:1) dan cincin fokus input 2 px;
> - label terlihat di filter Daftar pairing;
> - nomor pegawai utuh di dialog kandidat;
> - target tombol galat minimal 44×32 px;
> - spanduk tablet 768 sampai 1279 px;
> - teks catatan minimal 12 px.
>
> Pengukuran ini dijaga `e2e/tests/a11y-visual.spec.ts`.

> **v1.1.0** (25 Desember 2026, butuh backend v1.2.0). Ada dua tambahan:
>
> - Dialog Ganti memakai `candidates?slotNo=` dan menampilkan kelayakan kandidat pengganti (ADR 0002 butir 63).
> - Log audit punya pilihan urutan "Terbaru dulu" atau "Terlama dulu" (butir 64).
>
> Kontrak disalin dari backend tag v1.2.0, dan bawaan `ROSTER_IMAGE_TAG` menjadi `1.2.0`. Hasil verifikasinya:
>
> - `pnpm verify` hijau: 58 berkas tes, 380 tes, i18n 900 kunci, kontrak 86 dari 87 operasi.
> - `pnpm e2e` terhadap backend 1.2.0: 34 lulus, 3 dilewati (`perf`).
>
> E2E T8 menemukan satu kasus. Di tab basi, backend menawarkan penghuni lama sebagai kandidat. Dialog kini menyaring
> penghuni slot menurut datanya sendiri. Laporan di bawah adalah laporan v1.0.0.

Daftar rilis PRD frontend 22, dijalankan pada FM4b (24 Desember 2026) terhadap backend v1.1.0. Setiap butir
memuat bukti: perintah, tes, atau berkas. Penyimpangan dari PRD ada di
[ADR 0002](adr/0002-prd-adjustments.md); versi di [ADR 0001](adr/0001-versions.md).

Lingkungan uji:

- `pnpm verify` di mesin pengembang dan CI;
- stack E2E `e2e/docker-compose.yml` (backend 1.1.0) dengan Vite dev server;
- salinan bersih repo dengan `docker compose up` (citra nginx di `localhost:8081`) untuk CSP, header, dan
  waktu muat.

## Kontrak dan arsitektur

| Butir                                                       | Hasil | Bukti                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contract/openapi.json` sama dengan rilis backend           | Lulus | Byte-identik dengan `docs/api/openapi.json` di tag backend `v1.1.0` (`cmp`). Rilis frontend memakai v1.1.0, bukan v1.0.0, karena tukar jadwal dari UI kru butuh v1.1.0 (ADR 0002 butir 34 dan 38). `pnpm gen:api:check` di `verify` tidak menghasilkan diff                                                                                                                             |
| Tidak ada HTTP di luar `*ApiImpl`; jalur hanya dari kontrak | Lulus | Tidak ada `fetch(`, `XMLHttpRequest`, atau axios di `src/` selain `src/api/client.ts`. `eslint-plugin-boundaries` dan `src/test/architecture.test.ts` menolak impor `*Impl` di luar penyedia. `check:contract`: 86 pemanggilan cocok dengan 87 operasi kontrak; satu operasi tanpa pemanggil adalah reset data demo (tidak ada layarnya)                                                |
| `PUT`, `PATCH`, `DELETE` berversi menerima versi            | Lulus | `scripts/check-contract.mjs` gagal bila operasi ber-`If-Match` tidak mengirim `ifMatch(version)` atau metodenya tidak menerima `version: number`; hijau di `verify`                                                                                                                                                                                                                     |
| Tidak ada aturan roster di klien                            | Lulus | Pencarian `\b(7\|1000\|30)\b\|FDP` di `src/` (tanpa tes, i18n, berkas hasil generator) hanya menemukan kode tampilan: konversi milidetik, minggu kalender, `slice(0, 7)` untuk `YYYY-MM`, komentar, dan `CREDENTIAL_WARN_DAYS` yang hanya mewarnai sisa hari kredensial (ADR 0002 butir 46). Laporan hanya menghitung rata-rata dan simpangan baku jam terbang, dengan label (butir 53) |

## Keamanan

| Butir                                                                                                   | Hasil | Bukti                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tidak ada rahasia di repo, `dist/`, atau log                                                            | Lulus | gitleaks bersih sebelum setiap push dan di job `Secret scan` CI. `ci.yml` dan `release.yml` gagal bila kata sandi demo ada di `dist/`; `release.yml` juga memeriksa bundel di dalam citra. `.env*` di `.gitignore`; `VITE_*` tidak memuat rahasia (`src/shared/util/env.ts`) |
| `localStorage` tanpa token; access token di memori; refresh di `sessionStorage` dan dihapus saat keluar | Lulus | E2E `t1-auth.spec.ts` (keluar lalu Kembali): tidak ada kunci token di `localStorage`, `roster.refresh` ada saat masuk dan hilang saat keluar. `localStorage` hanya memuat preferensi sidebar (`AppShell.test.ts`). Tes `sessionService.test.ts` dan `sessionStore`           |
| Pengalihan `?redirect=` terbuka ditolak                                                                 | Lulus | `src/shared/util/redirect.test.ts` menolak antara lain `//evil.example` dan `https://evil.example`; `src/app/router/guards.test.ts` ("honouring only safe redirects") memastikan penjaga rute memakai hasilnya                                                               |
| CSP aktif, konsol bebas pelanggaran di layar utama                                                      | Lulus | `e2e/tests/a11y.spec.ts` dijalankan terhadap citra nginx: setiap halaman dipantau dengan `securitypolicyviolation` dan galat konsol CSP; 4 dari 4 tes lulus (login, 14 layar scheduler, 5 layar admin, 4 layar kru). Header: ADR 0002 butir 58                               |
| Tombol dan rute menurut peran diuji (hanya kenyamanan)                                                  | Lulus | `navigation.test.ts` (menu per peran), `guards.test.ts` (rute per peran ke `/forbidden`), `permissions.test.ts`, E2E T1 (kru ke `/users` menjadi Tidak diizinkan). Otorisasi tetap di backend; README menyatakannya                                                          |

Tambahan FM4b:

- nginx menjawab 404 untuk `/api/v1/admin/` (reset demo tidak terbuka dari luar);
- batas laju login berlaku per IP pengunjung, diuji: IP A kena 429 setelah 10 percobaan, IP B tidak (butir 61 dan 62);
- citra web berjalan sebagai uid 101 dengan Trivy 0 CRITICAL yang dapat diperbaiki.

## Fungsional

| Butir                                                   | Hasil                  | Bukti                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seluruh P0 dan P1 berfungsi; P2 terpotong dicatat       | Lulus                  | Semua rute PRD 8 memakai layar nyata; `PlaceholderView` tinggal di rute `home`, yang selalu dialihkan ke `/roster` atau `/me` menurut peran. `featureFlags.ts` semuanya `true`. P2 (data master, audit, laporan, iCal) selesai; yang sengaja dipotong ada di README "Yang akan saya kerjakan berikutnya"                          |
| Seluruh matriks galat bagian 17 punya tes               | Lulus                  | 21 dari 21 kode punya tes. Semua di `describeError.test.ts`, ditambah tes perilaku per kode, mis. `VERSION_CONFLICT` di `AssignDialog.test.ts` dan `crew.test.ts`, `PAIRING_INVALID` di `PairingBuilderDialog.test.ts`, `RATE_LIMITED` di `LoginView.test.ts`, `UNAUTHENTICATED` di `client.test.ts` dan `sessionService.test.ts` |
| Sepuluh pesan galat acak diperiksa                      | Lulus, satu diperbaiki | Lihat tabel di bawah                                                                                                                                                                                                                                                                                                              |
| Waktu UTC tampil WIB; formulir penerbangan mengirim UTC | Lulus                  | Satu modul `shared/util/time.ts` (`time.test.ts`, termasuk batas hari WIB). Tes komponen roster, `/me`, notifikasi, dan audit memeriksa jam WIB; `flights.test.ts` memeriksa badan permintaan UTC dari jam WIB; filter tanggal audit memakai hari penuh WIB (butir 51)                                                            |

Sepuluh pesan, diambil acak dengan benih tetap dari 101 kunci pesan galat dan peringatan di `src/shared/i18n/id/`:

| Kunci                              | Pesan                                                                                               | Penilaian                                                                                                                                                                             |
| ---------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users.passwordTooShort`           | Kata sandi minimal {min} karakter.                                                                  | Jelas: apa yang salah dan batasnya                                                                                                                                                    |
| `solver.outcome.succeededEmpty`    | Solver selesai tanpa usulan baru.                                                                   | Jelas; keadaan, bukan galat                                                                                                                                                           |
| `swaps.rejected`                   | Tukar jadwal ditolak.                                                                               | Jelas; alasan dari scheduler tampil di bawahnya                                                                                                                                       |
| `crew.empty`                       | Tidak ada kru yang cocok                                                                            | Jelas; filter di atasnya menunjukkan apa yang diubah                                                                                                                                  |
| `leave.blockedHint`                | Ganti atau hapus penugasan tersebut, lalu setujui ulang.                                            | Jelas: langkah berikutnya disebut                                                                                                                                                     |
| `leave.conflictBody`               | Cuti diajukan, tetapi bertabrakan dengan penugasan berikut. Scheduler akan menanganinya.            | Jelas: apa yang terjadi dan siapa yang menindaklanjuti                                                                                                                                |
| `errors.server`                    | Terjadi kesalahan di server.                                                                        | **Kurang**: tanpa langkah berikutnya di toast. Diubah menjadi "…Coba lagi sebentar; bila berulang, sebutkan kode rujukan kepada admin." Kode rujukan (`requestId`) tampil di bawahnya |
| `leave.approveWithConflicts`       | Cuti ini bertabrakan dengan {n} penugasan. Persetujuan akan ditolak selama penugasan itu masih ada. | Jelas: jumlah, akibat, dan apa yang harus diselesaikan                                                                                                                                |
| `reference.complementInvalidCount` | Jumlah harus bilangan bulat lebih dari 0.                                                           | Jelas                                                                                                                                                                                 |
| `rosterUi.list.errorsShort`        | {n} galat                                                                                           | Jelas sebagai lencana; rincian ada di `ViolationList` saat dibuka                                                                                                                     |

Penjelasan pelanggaran aturan berasal dari backend (`messages_id.properties`) dan sudah ditinjau di fase 1.

## Kualitas

| Butir                                                                                      | Hasil | Bukti                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------ | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hanya keyboard: login, roster, tugaskan lewat Daftar pairing dan dialog, terbitkan, keluar | Lulus | Diotomasi sebagai `e2e/tests/t10-keyboard.spec.ts`: fokus hanya berpindah dengan Tab, Shift+Tab, dan panah; aksi dengan Enter dan Spasi; tanpa klik. Enam kursi diisi lewat dialog kandidat, periode diterbitkan, lalu keluar. Lulus dua kali berturut-turut terhadap citra nginx dan di rangkaian E2E penuh      |
| Ponsel 375 px: login kru, `/me`, notifikasi, ajukan cuti                                   | Lulus | `t6-my-schedule.spec.ts` dan `t6-leave.spec.ts` dengan viewport 375 × 740: tanpa gulir mendatar, menu menjadi laci, `/me/leave` dan `/me/swaps` muat. Tangkapan `docs/img/me-mobile.png`                                                                                                                          |
| Axe nol pelanggaran serius dan kritis di halaman utama tiap peran                          | Lulus | `a11y.spec.ts`: login; scheduler (periode, roster Daftar dan Papan, pelanggaran, solver, cuti, tukar, kru, penerbangan, referensi dua tab, audit dengan baris terbuka, laporan, notifikasi); admin (periode, kru, pengguna, audit, laporan); kru (`/me`, cuti, tukar, notifikasi). Ditambah axe di T2, T6, dan T9 |
| `/login` dan `/me` di bawah 3 s pada 4G tersimulasi                                        | Lulus | `e2e/tests/perf.spec.ts` (`E2E_PERF=1`) terhadap citra nginx, profil "Slow 4G" Lighthouse lewat CDP (RTT 150 ms, 1,6 Mbit/s), cache mati. Tiga kali jalan: **`/login` 1,99 s, 2,00 s, 2,02 s** (transfer 233 kB); **`/me` 2,58 s, 2,58 s, 2,60 s** (333 kB). Sebelum perbaikan FM4b `/me` 3,6 s (butir 57)        |
| Ukuran bundel awal dicatat; pustaka grafik hanya di laporan                                | Lulus | Muatan awal 683,6 kB mentah, **190,3 kB gzip**; chunk terbesar 372 kB; tanpa peringatan Vite. chart.js (`auto-*.js`, 73,6 kB gzip) dimuat malas; `perf.spec.ts` memastikan tidak terunduh di `/login`, `/me`, dan `/periods`, dan terunduh di laporan. Rute dimuat per halaman (butir 56)                         |

## Pengiriman

| Butir                                                                      | Hasil | Bukti                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| README lengkap (bagian 20) dengan 2 sampai 4 tangkapan layar               | Lulus | `README.md`: tujuan, fitur per peran, diagram lapisan, compose satu perintah dan dev, akun demo (tanpa kata sandi), tes, rilis, ADR, batasan, tautan backend, dan "Yang akan saya kerjakan berikutnya". Empat tangkapan nyata di `docs/img/`                                                                                                                                                                                       |
| `docs/adr/` memuat versi dan penyimpangan dari PRD                         | Lulus | ADR 0001 (versi, termasuk chart.js dan citra Docker) dan ADR 0002 (62 butir)                                                                                                                                                                                                                                                                                                                                                       |
| `docker compose up` dari klon bersih berfungsi; CI dan E2E hijau di `main` | Lulus | Salinan bersih (`git ls-files` ke folder sementara, `.env` acak): keempat layanan sehat dalam 86 s (batas PRD 5 menit). `curl` menunjukkan header cache dan keamanan, `/healthz` 200, SPA fallback, dan proksi API. Di PR #6: `Secret scan`, `Verify`, dan `E2E (Playwright)` hijau. Di `main` setelah merge (`dfb5231`): `ci.yml` hijau. `e2e.yml` hanya berjalan pada PR; isi `main` sama dengan kepala PR #6 yang E2E-nya hijau |
| Tag `v1.0.0` setelah semua di atas lulus                                   | Lulus | Tag `v1.0.0` pada `dfb5231` setelah persetujuan pemilik proyek. `release.yml` hijau: verify, grep kata sandi di citra, Trivy 0 CRITICAL, citra `ghcr.io/hanifnfl097/roster-web:1.0.0` dan `latest` untuk `linux/amd64` dan `linux/arm64` (diperiksa dengan `docker manifest inspect` tanpa login), dan GitHub Release `v1.0.0` dengan lampiran `contract/openapi.json`                                                             |

## Hasil perintah

- `pnpm verify`: hijau; 58 berkas tes, 378 tes Vitest, i18n 899 kunci, kontrak 86 dari 87 operasi, build tanpa peringatan.
- `pnpm e2e` terhadap stack E2E (backend 1.1.0): 34 lulus, 3 dilewati (`perf.spec.ts`, hanya dengan `E2E_PERF=1`), dari 37.
  Dijalankan dalam dua bagian (T3 sampai T9; lalu a11y, Demo, T1, T2, T10), karena proses latar belakang dihentikan
  sistem saat memori menipis.
- gitleaks pada perubahan yang di-stage: tidak ada kebocoran.
- Trivy pada citra web: 0 CRITICAL yang dapat diperbaiki.
- CI PR #6: `Secret scan`, `Verify`, `E2E (Playwright)` hijau. CI `main` (`dfb5231`): `ci.yml` hijau.
- `release.yml` pada tag `v1.0.0`: hijau; citra multi-arsitektur dan GitHub Release terbit.

## Temuan saat menjalankan daftar ini

- **Daftar audit gagal 400 terhadap backend nyata**: klien mengirim `sort=occurredAt,desc`, yang dideklarasikan
  kontrak tetapi ditolak backend. Tes MSW tidak menangkapnya; spec a11y menangkapnya. Diperbaiki, dicatat di
  CONTRACT_QUESTIONS butir 7.
- **Batas laju login dibagi semua pengunjung** di belakang nginx. Diperbaiki dengan `realip` (butir 61).
- **Citra dasar nginx membawa satu CVE CRITICAL** yang sudah ada perbaikannya. Diperbaiki dengan `apk upgrade` (butir 60).
- **`/me` 3,6 s pada 4G.** Diperbaiki dengan pramuat rute, dialog tukar yang dimuat malas, dan `inlineChunks` (butir 57).
