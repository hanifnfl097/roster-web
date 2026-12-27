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
    `PUT /assignments/{id}` (422 menampilkan `violations`). Lihat CONTRACT_QUESTIONS butir 5. _Digantikan butir 63
    sejak v1.1.0._
22. **Tema menggelapkan dua warna redup Aura** (`button.outlined.secondary`, `togglebutton`) dari
    `surface.500` ke `surface.600`, karena kontrasnya 4,3:1 di atas latar abu muda dan axe menolaknya.
23. **Vite `optimizeDeps.entries` memuat `src/features/*/index.ts`.** Fitur dimuat malas oleh router;
    tanpa ini server dev baru menemukan dependensinya saat rute dibuka dan impor dinamis pertama gagal.

## FM2

24. **Tipe notifikasi mengikuti kontrak** (`CREDENTIAL_EXPIRING`, `ROSTER_PUBLISHED`, `ASSIGNMENT_CHANGED`,
    `SWAP_REQUESTED`, `SWAP_DECIDED`, `LEAVE_DECIDED`). Judul dan isi tampil apa adanya dari API; tipe
    yang belum dikenal tetap tampil dan hanya ditandai dibaca. Menutup CONTRACT_QUESTIONS butir 2.
25. **"Terbit" bagi kru berarti PUBLISHED atau ARCHIVED.** `GET /me/schedule` memuat keduanya, jadi bulan
    awal `/me` dan keadaan kosong "Belum ada jadwal terbit" memakai aturan yang sama.
26. **Bulan tujuan notifikasi roster diambil dari `payload.periodId`** lalu `startDate` periodenya, dari
    daftar `GET /roster-periods` yang sudah ter-cache (dimuat ulang bila periodenya belum ada). Payload
    lain tidak dibaca.
27. **Notifikasi yang tujuannya belum dibangun hanya ditandai dibaca.** Rute PlaceholderView ditandai
    `meta.placeholder`; cuti dan tukar jadwal (FM3) otomatis menjadi tujuan setelah layarnya ada.
28. **`/notifications` berupa daftar berpaging, bukan tabel.** Judul, isi, dan waktu dalam tabel bergulir
    mendatar di layar 375 px; daftar kartu memenuhi syarat tanpa gulir mendatar.
29. **Jumlah belum dibaca dari `GET /notifications?unread=true&size=1`** (`page.totalElements`), karena
    kontrak tidak punya endpoint jumlah. Polling 60 detik lewat `usePolling`; bila jumlah berubah, daftar
    lonceng dimuat ulang. E2E memajukan jam dengan `page.clock`.
30. **Kartu batas jam menampilkan semua batas dari `GET /me/limits`**, dengan label dari API. Backend
    mengirim juga batas 24 jam selain tiga batas yang disebut PRD; frontend tidak menyaringnya.
31. **Tampilan ponsel (di bawah 768 px):** menu menjadi laci dari tombol di bilah atas, nama pengguna hanya
    untuk pembaca layar, tombol Keluar tanpa teks (tetap ber-`aria-label`), kartu batas jam dua kolom.
32. **Unduhan iCal masuk FM2.** Berkas diambil lewat klien API (header Bearer) sebagai Blob, lalu diunduh
    sebagai `jadwal-YYYY-MM.ics`.
33. **Hari yang dipilih di Kalender disimpan di URL** (`date`) dan menjadi `asOf` kartu batas jam.

## FM3

34. **Kontrak backend v1.1.0.** `contract/` disalin dari tag `v1.1.0` (perubahan aditif):
    - `ScheduleItem.assignmentId`;
    - `GET /me/swap-options`;
    - ringkasan pihak dan penugasan di `SwapRequestResponse`.

    E2E memakai image `1.1.0` serta layanan `solver` di `e2e/docker-compose.yml`.

35. **`SICK` tidak bisa dipilih saat mengajukan cuti.** Backend menolaknya (`sickNotRequestable`); sakit
    dicatat scheduler sebagai absensi. Pilihan yang tersedia: cuti tahunan, pelatihan, dan lainnya.
36. **Bentrok cuti ditampilkan dari dua sumber:**
    - `conflicts[]` pada respons pengajuan dan rincian ditampilkan sebagai peringatan, dan pengajuan tetap
      tersimpan;
    - menyetujui cuti yang masih bentrok ditolak backend dengan 422 `LEAVE_CONFLICTS_WITH_ASSIGNMENTS`,
      yang berisi `violations`, bukan `conflicts[]`, dan ditampilkan apa adanya beserta petunjuk.
    - Tombol Setujui tetap ada; bila ada bentrok, frontend meminta konfirmasi dulu.
37. **Menolak tukar jadwal oleh rekan (decline) tanpa alasan**, karena operasinya tidak punya badan
    permintaan. Alasan hanya diminta scheduler saat menolak.
38. **Tombol Tukar ada di kartu duty `/me`.** Tombol ini hanya muncul bila semua syarat terpenuhi:
    - periodenya `PUBLISHED`;
    - laporan duty belum lewat;
    - penugasannya punya `assignmentId`.

    Syarat pemberitahuan minimum dibaca dari `minNoticeOk` di `swap-options`; frontend tidak menghitung
    angkanya sendiri.

39. **Usulan solver dipaging di klien (20 per halaman)**, karena `GET /solver-runs/{id}/suggestions`
    tidak berpaging. Pilihan bertahan antarhalaman.
40. **Pelanggaran per usulan dicocokkan di klien** dari `violations` respons usulan, dengan dua aturan:
    - pelanggaran dipasangkan ke usulan bila kru sama dan pairing beririsan;
    - pelanggaran tanpa kru dipasangkan lewat `pairingIds`.
41. **Lama berjalan solver adalah perkiraan dari jam klien** (label "perkiraan"), karena klien API tidak
    membuka header `Date`. Polling berjalan tiap 2 detik, melambat menjadi 5 detik setelah 5 menit tanpa
    perubahan, berhenti di status akhir, dan berhenti selama tab tersembunyi.
42. **Skenario Demo menghapus `P2701-T7-1` lewat tombol Hapus pairing di panel** setelah solver, karena
    pairing itu mustahil diisi. Sampai FM3 langkah ini memakai fixture API; sejak FM4a lewat UI. Batas waktu solver di Demo 120
    detik; tes menunggu hasilnya sampai 3 menit. Batas job E2E di CI naik menjadi 30 menit.
43. **Kontras warna tema:** teks Toast dan Message memakai warna `.700`/`.800`, dan tombol bahaya memakai
    `red.700`. Warna bawaan Aura di bawah 4,5:1, temuan axe di T6.
44. **Layar Penerbangan memilih periode lewat `?period=`**, bawaan periode DRAFT terbaru (atau terbaru bila tidak
    ada DRAFT). Tombol tulis dan hapus hanya untuk periode DRAFT; hapus hanya untuk penerbangan tanpa pairing.
    Jam di formulir dalam WIB dan dikirim sebagai UTC.
45. **Tab Jadwal di detail kru memakai ulang agenda dan kartu batas dari `features/me`** (lewat `index.ts`) dengan
    sumber `/crew-members/{id}/schedule` dan `/limits`, bukan komponen baru.
46. **Ambang 30 hari kredensial hanya untuk tampilan** (nada peringatan); aturan kedaluwarsa tetap milik backend
    lewat `daysUntilExpiry` dan pelanggaran rule engine.
47. **Penyusun pairing tanpa seret dan lepas:** tombol tambah ke duty, pindah duty, naik/turun, dan keluarkan.
    `legNo` berurutan untuk seluruh pairing (unik per pairing, PRD backend 7.4) dan `dutyNo` mulai 1 per duty;
    keduanya dihitung fungsi murni `buildLegs()`. Ubah leg dan Hapus pairing hanya di periode DRAFT; hapus
    dimatikan selama ada penugasan. 422 `PAIRING_INVALID` menampilkan `details[]` dan `violations[]` apa
    adanya, dan dialog tetap terbuka.
48. **Komplemen tipe pesawat dikirim utuh** (`PUT /aircraft-types/{id}/complements`), diurutkan menurut urutan
    posisi; validasi klien hanya kelengkapan baris, posisi ganda, dan jumlah bilangan bulat positif.

49. **Daftar audit tanpa `sort`.** Backend selalu mengurutkan terbaru dulu dan menolak setiap `sort` dengan 400,
    walau kontrak mendeklarasikannya (CONTRACT_QUESTIONS butir 7). Ditemukan oleh spec a11y terhadap backend nyata.
    _Digantikan butir 64 sejak v1.1.0._
50. **Pelaku audit hanya username** (atau "Sistem" bila kosong). PRD meminta username dan peran, tetapi `AuditEvent` tidak
    memuat peran.
51. **Alasan audit dibaca dari `after`**: `changeReason` untuk penugasan dan `reason` untuk `PERIOD_REOPENED`; selain itu
    kosong. Rentang tanggal filter berarti hari penuh WIB: `from` pukul 00.00 WIB, `to` pukul 23.59.59 WIB, dikirim UTC.
52. **Rincian audit dibuka di baris** (bukan halaman baru): tabel sebelum/sesudah yang menandai nilai berubah, `requestId`, dan
    JSON mentah dalam `<details>`. Objek bertaut hanya bila layarnya ada dan peran boleh membukanya; kejadian
    `*_DELETED` dan penugasan tidak bertaut.
53. **Tabel laporan tanpa kolom "jumlah pairing"**, karena `CrewWorkload` tidak memilikinya. Sebagai gantinya tampil
    `dutyDays` dan `layoverNights` dari skema. Dua angka ringkasan (rata-rata dan simpangan baku populasi jam terbang)
    dihitung di klien dengan label; ringkasan per posisi memakai `positions[]` backend apa adanya.
54. **Periode bawaan laporan** adalah periode PUBLISHED terbaru (atau terbaru bila belum ada), disimpan di `?period=`.
55. **Grafik laporan satu seri**, batang horizontal urut menurun, warna `#257de0` (lolos pemeriksa palet pada latar
    terang), tanpa legenda dan tanpa animasi. Dibungkus `role="img"` dengan ringkasan; tabel adalah alternatif teksnya.
    chart.js 4.6.3 dimuat malas oleh PrimeVue Chart dan hanya terunduh di halaman laporan (diuji di `perf.spec.ts`).
56. **Pemecahan bundel**: Rolldown (Vite 8) memakai `codeSplitting`, bukan `manualChunks`. Satu grup `vendor-vue`
    (vue, router, Pinia, i18n) dan `inlineChunks` 8 KiB. Grup TanStack dan PrimeUIX diukur lalu ditolak karena menarik
    modul rute malas ke muatan awal. Muatan awal 168,4 kB gzip (satu chunk 625 kB, peringatan Vite) menjadi 190,3 kB gzip
    tanpa chunk di atas 500 kB; imbalannya `/me` turun dari 3,6 s menjadi 2,6 s pada 4G (butir 57).
57. **Waktu muat diukur terhadap citra nginx** (gzip, sama dengan produksi), bukan `vite preview`, dengan profil
    Lighthouse "Slow 4G" lewat CDP. Dua perbaikan agar `/me` di bawah 3 s: komponen rute mulai diunduh sebelum
    pemulihan sesi selesai (`preloadRouteComponents`), dan dialog tukar di `/me` dimuat malas saat Tukar ditekan.
58. **CSP** persis PRD 20, ditambah `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `font-src 'self' data:`
    (primeicons), `X-Frame-Options: DENY`, dan `Cross-Origin-Opener-Policy: same-origin`. Konsol bebas pelanggaran
    di seluruh layar utama tiap peran (`a11y.spec.ts` terhadap citra nginx).
59. **Compose empat layanan** (`db`, `api`, `solver`, `web`), bukan tiga: auto-suggest butuh solver. Hanya `web` membuka
    port host (8081); API hanya terjangkau lewat proksi `/api/`, jadi `/actuator` dan reset demo tidak terbuka dari
    luar. Profil `tunnel` (cloudflared) mengarah ke `web`, bukan ke API.
60. **Citra web menambal paket Alpine saat build** (`apk upgrade`), karena citra dasar nginx membawa satu CVE CRITICAL
    yang sudah ada perbaikannya; rilis gagal bila Trivy menemukan CRITICAL yang dapat diperbaiki.
61. **IP klien asli lewat nginx.** nginx memakai `realip` hanya dari jaringan privat (Caddy di host, cloudflared di compose)
    dan menimpa `X-Forwarded-For`, sehingga compose memasang `ROSTER_SECURITY_TRUSTFORWARDEDHEADERS=true`. Tanpa ini
    semua pengunjung berbagi satu batas laju login, dan satu orang bisa mengunci login semua orang. Diuji: IP A kena 429
    setelah 10 percobaan, IP B tidak.
62. **`/api/v1/admin/` dijawab 404 oleh nginx**, jadi reset data demo tidak dapat dipanggil dari luar (PRD 20). Tidak ada
    layar yang memakainya; E2E memanggil API langsung.

## v1.1.0 (butuh backend v1.2.0)

63. **Dialog Ganti memakai `GET /pairings/{id}/candidates?position=&slotNo=`.** Untuk slot terisi, backend menilai
    kandidat seolah ia menggantikan penghuni slot, sama seperti `PUT /assignments/{id}`; penghuni dan kru lain di
    pairing tidak ditawarkan. Tabel Ganti kini menampilkan kelayakan, jumlah pelanggaran, dan alasan utama, dan tombol
    Ganti mati untuk kandidat `eligible=false`. Keputusan akhir tetap dari respons PUT. Dialog tugaskan juga mengirim
    `slotNo`. Daftar cadangan kru aktif (butir 21) dihapus. Penghuni slot menurut data dialog juga disaring di klien:
    bila tab basi (slot sudah diganti di tab lain), backend menawarkan penghuni lama sebagai kandidat, dan memilihnya
    tidak berarti penggantian. Pilihan lain berakhir di dialog konflik 409 seperti biasa (ditemukan E2E T8).
64. **Urutan log audit dapat dipilih**: "Terbaru dulu" (bawaan) atau "Terlama dulu", disimpan di URL sebagai
    `order=oldest`. Hanya urutan terlama yang mengirim `sort=occurredAt,asc`; bawaan tidak mengirim `sort`, sehingga
    perilakunya sama dengan sebelumnya. Backend menerima `sort` hanya untuk `occurredAt` (backend ADR 0002 butir 85).

## v1.1.1 (perbaikan audit UI/UX)

65. **Token kolom isian di tema.** Garis bawaan Aura (`surface.300`) hanya 1,48:1 di atas putih, di bawah 3:1 untuk
    batas komponen (WCAG 1.4.11); `formField.borderColor` menjadi `surface.500` (4,76:1) untuk semua input, select,
    textarea, dan checkbox. Cincin fokus kolom isian bawaan Aura lebarnya 0, sehingga fokus hanya terlihat dari warna
    garis 1 px; kini 2 px warna primer dengan offset 2 px, sama dengan outline global (WCAG 2.4.7). Diukur di
    `e2e/tests/a11y-visual.spec.ts`, karena axe tidak memeriksanya.
66. **Spanduk "Layar ini paling nyaman di lebar 1280 px ke atas"** untuk SCHEDULER dan ADMIN di lebar 768 sampai
    1279 px (PRD tata letak). Tampil lewat media query CSS saja, tanpa JS dan tanpa tombol tutup; kru tidak
    melihatnya, karena layarnya dirancang mulai 360 px. Filter Daftar pairing juga diberi label terlihat, tombol
    angka galat diberi target minimal 44×32 px, nomor pegawai di dialog kandidat tidak lagi dipenggal, dan teks
    catatan minimal 12 px (aturan global `small` di `base.css`, karena bawaan peramban menghasilkan 11,7 px untuk teks
    bantuan dan galat form).

## v1.1.2 (label filter halaman daftar)

67. **Semua filter Select di halaman daftar punya label terlihat** (Log audit, Kru, Penerbangan, Kotak masuk cuti,
    Cuti saya, Beban kerja, Pelanggaran periode, Kotak masuk tukar jadwal, Pengguna). Setiap filter dibungkus
    `.filter-field` dengan `<label for>` dan Select memakai `aria-labelledby`, menggantikan `aria-label` yang tak
    terlihat; placeholder bukan label. PrimeVue tetap mengisi `aria-label` kombobox dengan opsi terpilih, tetapi
    `aria-labelledby` didahulukan, jadi nama aksesibelnya teks label. Teks label dipendekkan tanpa awalan "Filter"
    ("Status", bukan "Filter status"), karena filter sudah berada dalam satu grup. Dijaga
    `src/app/filterLabels.test.ts` dan `e2e/tests/a11y-visual.spec.ts`, termasuk kontrol tiap baris filter Log audit yang rata bawah (baris boleh melipat bila font lebih lebar).

## v1.2.0 (teks kru 16 px dan pemilih tanggal)

68. **Teks dasar 16 px untuk akun CREW di semua lebar layar.** `src/app/documentRole.ts` memasang
    `<html data-role>` dari peran sesi, dan `html[data-role='crew']` menaikkan `--text-sm` ke 1rem, `--text-xs` ke
    0,875rem, dan `--text-md` ke 1,125rem; judul tidak berubah. Penanda di `<html>` (bukan di shell) agar Dialog,
    Drawer, dan overlay yang dirender ke `body` ikut membesar. SCHEDULER dan ADMIN tetap 14 px karena tabel dan papan
    yang padat. Isian dan tombol PrimeVue sudah 16 px secara bawaan. Dijaga `documentRole.test.ts` dan
    `e2e/tests/a11y-visual.spec.ts`.
69. **Pemilih tanggal `DateField` menggantikan 24 input tanggal bawaan peramban** (dialog dan filter). Komponen ini
    membungkus `DatePicker` PrimeVue (PRD bagian 4, tanpa dependensi baru) dengan v-model string `YYYY-MM-DD` atau
    `''` seperti sebelumnya, sehingga skema form, query string, dan API tidak berubah. Konversi ada di
    `shared/util/time.ts` (`isoDateToPickerDate`, `pickerDateToIsoDate`) dengan komponen tanggal lokal, jadi hari
    tidak bergeser oleh zona. Tampilan `dd/mm/yyyy` dengan placeholder `hh/bb/tttt`; kalender berbahasa Indonesia
    dimulai Senin (kunci tanggal di `primevue-id.json`). Atribut `aria-*` dari `FormField` diteruskan ke isian. Escape
    saat kalender terbuka hanya menutup kalender, bukan dialog (perilaku bawaan DatePicker 4.5.5, dijaga tes).
    Input jam tetap bawaan peramban. Dijaga `DateField.test.ts`, `time.test.ts`, dan `a11y-visual.spec.ts`.

## v1.2.1 (kode pendek di kalender kru)

70. **Sel kalender bulanan kru menampilkan kode pairing pendek** (`P2701-T1-2` menjadi `T1-2`), sama dengan Papan
    kru. Dengan teks kecil 14 px (butir 68), kode lengkap terpotong menjadi "P2…" di sel 375 px; awalan periode
    hanya mengulang bulan di judul kalender. `shortPairingCode` pindah ke `src/shared/util/pairingCode.ts` agar
    dipakai kedua fitur. Kode lengkap tetap ada di `aria-label` sel, petunjuk kursor (`title`), lembar rincian hari,
    dan tab Agenda. Dijaga `me.test.ts` dan `e2e/tests/t6-my-schedule.spec.ts` (kode utuh di sel 375 px).

## v1.3.0 (rekan sepenerbangan)

71. **Kartu duty kru menampilkan "Rekan bertugas"** dari `ScheduleItem.crewmates` (backend v1.3.0, ADR 0002 backend
    butir 86; keputusan pemilik proyek 26 Desember 2026). Setiap baris berisi posisi, nama, dan nomor pegawai, urut
    dari backend. Daftar ini tampil di tab Agenda dan lembar rincian hari Kalender, dan disembunyikan bila kosong.
    Jadwal, batas jam, dan data lain rekan tetap tertutup; nama rekan tidak masuk berkas iCal. Judul bagian berupa
    label teks, bukan heading, karena kartu juga muncul di lembar rincian tanpa heading di atasnya; daftarnya
    berlabel `Rekan bertugas` untuk pembaca layar. Dijaga `DutyCard.test.ts`, `buildAgenda.test.ts`, `me.test.ts`,
    dan `e2e/tests/t6-my-schedule.spec.ts`.

## v1.4.0 (ekspor CSV roster)

72. **Tombol "Unduh CSV" di toolbar halaman roster periode** memanggil `GET /reports/roster.csv` (backend v1.4.0, ADR
    0002 backend butir 87; keputusan pemilik proyek 27 Desember 2026). Hanya tampil untuk kemampuan `viewReports`
    (admin dan scheduler). Berkas diunduh lewat `downloadBlob` karena butuh header Bearer, dengan nama
    `roster-<tanggalMulai>-<tanggalSelesai>.csv` dari data periode. Isi berkas (kolom, zona waktu, pemisah) ditentukan
    backend dan tidak diurai klien. Galat tampil sebagai toast. Dijaga `fm4aApis.test.ts`, `views.test.ts`, dan
    `e2e/tests/t2-roster.spec.ts`.

## v1.4.1 (tata letak ponsel untuk scheduler dan admin)

73. **Halaman scheduler dan admin tidak menggulir mendatar di layar 375 px.** PRD frontend hanya mewajibkan ini untuk
    halaman kru, tetapi 12 halaman scheduler dan admin melebar sampai +1967 px. Penyebabnya grid tanpa definisi kolom:
    kolom `auto` ikut melebar selebar tabel atau papan terlebar. Perbaikannya:
    - kolom shell `minmax(0, 1fr)`;
    - satu aturan global `.content > *` di `base.css` untuk akar setiap halaman;
    - kolom `minmax(0, 1fr)` pada grid bertingkat (header periode, area kerja roster, daftar pairing, grafik laporan,
      panel referensi).

    Tabel dan papan kru kini menggulir di dalam wadahnya sendiri. Di bawah 768 px label "Periode" di topbar hanya
    untuk pembaca layar. Di bawah 1024 px kartu statistik periode tampil 2 x 2. Tampilan 1024 dan 1366 px tidak
    berubah. Dijaga `e2e/tests/t11-mobile-layout.spec.ts`.

74. **Label posisi kabin "Pramugari/a" di semua tempat** (keputusan pemilik proyek, 27 Desember 2026). Frontend sudah
    memakainya. Backend v1.4.1 (ADR 0002 backend butir 88) menyamakan kolom Posisi di CSV roster dan teks notifikasi.
    Versi API bawaan compose dan E2E naik ke 1.4.1; kontrak tidak berubah, sehingga salinannya tetap dari `v1.4.0`.

## v1.4.2 (kanvas grafik beban kerja)

75. **Grafik beban kerja tidak melebarkan halaman selagi chart.js dimuat.** PrimeVue Chart memuat chart.js secara
    dinamis. Sebelum pustaka itu tiba, kanvas masih berukuran bawaan 300 x 150. Aturan `height: 100% !important`
    menariknya setinggi wadah, dan lebarnya ikut membesar 2:1. Di demo (daftar kru panjang) halaman 375 px sempat
    melebar +1938 px selama sekitar seperempat detik, yang tidak tertangkap butir 73 karena diukur setelah grafik
    tergambar. Kanvas kini juga dikunci `width: 100% !important` dan `max-width: 100%`, dan wadahnya
    `overflow: hidden`. Tampilan grafik setelah dimuat tidak berubah. Dijaga tes `t11-mobile-layout` yang menahan
    unduhan chunk chart.js selama pengukuran. Backend dan kontrak tidak berubah; versi API bawaan tetap 1.4.1.

    Stack E2E juga menaikkan batas laju permintaan non-login API menjadi 3000 per menit
    (`ROSTER_SECURITY_RATELIMIT_OTHERPERMINUTE`). Persiapan data `t7-swap` mengirim ratusan POST beruntun dari
    satu alamat dan di CI sempat terkena 429 dengan batas bawaan 300. Demo dan produksi tetap memakai batas bawaan.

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
