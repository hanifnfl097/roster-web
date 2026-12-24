# Pertanyaan kontrak

Perbedaan antara PRD frontend dan kontrak backend (`contract/openapi.json`, `contract/CONTRACT.md`, tag
v1.0.0). Kontrak menang; butir terbuka dijawab pemilik proyek sebelum milestone yang memakainya.

| #   | Topik                                   | PRD frontend                          | Kontrak                                                               | Status                                                                             |
| --- | --------------------------------------- | ------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1   | Prefiks API                             | `VITE_API_BASE_URL=/api/v1`           | Jalur sudah memuat `/api/v1`, `servers: /`                            | Selesai: ADR 0002 butir 1                                                          |
| 2   | Tipe notifikasi                         | Daftar tipe di bagian notifikasi      | `CONTRACT.md` memakai antara lain `SWAP_REQUESTED` dan `SWAP_DECIDED` | Selesai: ADR 0002 butir 24                                                         |
| 3   | Data seed                               | Satu periode DRAFT dan satu PUBLISHED | Satu periode `2027-01` DRAFT                                          | Selesai: ADR 0002 butir 9                                                          |
| 4   | Header `If-Match` dan `Idempotency-Key` | Wajib                                 | Dideklarasikan opsional di skema                                      | Klien selalu mengirim; dijaga `pnpm check:contract`                                |
| 5   | Kandidat untuk Ganti                    | Dialog Ganti memakai dialog kandidat  | `candidates` kosong bila posisi sudah penuh                           | Sementara: ADR 0002 butir 21. Usulan backend: parameter opsional untuk slot terisi |
| 6   | Tukar jadwal dari UI kru                | Kru memilih rekan dan penugasan       | v1.0.0 tanpa `assignmentId` dan tanpa daftar rekan                    | Selesai: backend v1.1.0, ADR 0002 butir 34 dan 38                                  |
