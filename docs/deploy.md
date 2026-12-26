# Menerapkan demo

Panduan ini menjelaskan tiga jalur menjalankan Crew Roster Web di luar mesin pengembang. **Repo ini tidak
menerapkan apa pun secara otomatis**: membuat akun, server, atau domain adalah langkah Anda (PRD frontend 20).
Semua data fiktif; jangan memasukkan data maskapai nyata.

Ketiga jalur memakai `docker-compose.yml` yang sama: `db` (PostgreSQL 16), `api` dan `solver` (citra backend
`ghcr.io/hanifnfl097/aerodemo-*`, profil `demo`), serta `web` (nginx dengan bundel frontend). Hanya `web`
membuka port host. API, `/actuator`, dan database tetap di jaringan compose.

## Persiapan (semua jalur)

```bash
cp .env.compose.example .env
```

Isi setiap nilai `replace` di `.env` dengan nilai acak, misalnya `openssl rand -base64 48` untuk
`ROSTER_JWT_SECRET`. Berkas `.env` tidak pernah di-commit.

| Variabel                                  | Isi                                                                                     |
| ----------------------------------------- | --------------------------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`, `ROSTER_DB_PASSWORD` | Sama, acak                                                                              |
| `ROSTER_JWT_SECRET`                       | Minimal 32 byte acak                                                                    |
| `ROSTER_DEMO_PASSWORD`                    | Kata sandi semua akun demo; bagikan hanya kepada orang yang diundang                    |
| `ROSTER_SECURITY_TRUSTFORWARDEDHEADERS`   | Biarkan `true`: nginx di `web` menimpa `X-Forwarded-For` dengan IP klien asli           |
| `ROSTER_IMAGE_TAG`                        | Versi backend, bawaan `1.3.0`                                                           |
| `WEB_IMAGE_TAG`                           | `local` untuk build sendiri, atau versi rilis (mis. `1.0.0`) untuk citra GHCR           |
| `WEB_HOST_PORT`                           | Port host web, bawaan `8081`. Di VPS: `127.0.0.1:8081` agar hanya Caddy yang menjangkau |
| `VITE_DEMO_HINTS`                         | `true` untuk demo publik (tombol pengisi nama pengguna di halaman masuk)                |

`VITE_*` masuk ke bundel dan terlihat siapa pun. Jangan pernah mengisinya dengan kata sandi atau token.
`VITE_DEMO_HINTS` dibaca saat build, jadi demo publik membangun citra sendiri
(`docker compose up -d --build`), bukan memakai citra rilis yang dibangun dengan `false`.

### Pengamanan yang sudah terpasang

- `POST /api/v1/admin/demo-data/reset` dijawab 404 oleh nginx: reset tidak dapat dipanggil dari luar. Untuk
  mengosongkan data, jalankan `docker compose down -v` lalu `up` lagi (seed dibuat ulang).
- Batas laju login backend berlaku per IP pengunjung. nginx hanya memercayai `X-Forwarded-For` dari jaringan
  privat (Caddy di host, cloudflared di compose).
- Header CSP, `nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, dan `Permissions-Policy`
  pada setiap respons web. `assets/` di-cache setahun, `index.html` tanpa cache.
- Jangan membagikan akun `admin`. Untuk perekrut cukup `scheduler1` dan satu akun kru.

## Jalur A: satu VPS dengan Caddy (TLS otomatis)

Butuh VPS kecil (2 vCPU, 2 GB RAM cukup), Docker dengan plugin compose, dan nama domain yang menunjuk ke
IP VPS.

1. Salin repo ke VPS, siapkan `.env` seperti di atas, dan isi `WEB_HOST_PORT=127.0.0.1:8081`.
2. Jalankan aplikasi:

   ```bash
   docker compose up -d --build --wait
   ```

3. Pasang Caddy di host. Contoh `/etc/caddy/Caddyfile`:

   ```caddyfile
   roster.example.com {
       encode gzip
       reverse_proxy 127.0.0.1:8081
   }
   ```

   Caddy mengambil sertifikat TLS sendiri dan menyajikan HTTP/2. Ganti `roster.example.com` dengan domain
   Anda.

4. Buka hanya port 22, 80, dan 443 di firewall VPS. Port 8081 tidak perlu dibuka karena terikat ke
   `127.0.0.1`.
5. Periksa: `curl -I https://roster.example.com/healthz` menjawab 200.

Pembaruan: `git pull` lalu `docker compose up -d --build --wait`. Cadangan data cukup dari volume
`roster-web-pgdata` bila perlu; data demo bisa dibuat ulang kapan saja.

## Jalur B: PaaS yang menjalankan citra kontainer

Untuk layanan yang menjalankan citra Docker dan menyediakan PostgreSQL terkelola. Kerangkanya:

| Layanan PaaS    | Citra                                                | Lingkungan                                                                                                    |
| --------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Database        | PostgreSQL 16 terkelola                              | Catat URL JDBC, pengguna, dan kata sandinya                                                                   |
| API (privat)    | `ghcr.io/hanifnfl097/aerodemo-api:1.3.0`             | Variabel `ROSTER_*` dari `.env.compose.example`, `SPRING_PROFILES_ACTIVE=demo`, `ROSTER_DB_URL` dari database |
| Solver (privat) | `ghcr.io/hanifnfl097/aerodemo-solver:1.1.0`          | Sama dengan API                                                                                               |
| Web (publik)    | Citra yang Anda bangun dengan `VITE_DEMO_HINTS=true` | `API_UPSTREAM=<host-privat-api>:8080`                                                                         |

- Hanya web yang boleh punya alamat publik. API dan solver di jaringan privat PaaS.
- Bila PaaS menaruh penyeimbang beban di depan web dengan alamat di luar rentang privat, nginx tidak akan
  memercayai `X-Forwarded-For`-nya, dan semua pengunjung berbagi satu batas laju login. Tambahkan alamat
  penyeimbang itu ke `set_real_ip_from` di `docker/nginx/default.conf.template` sebelum membangun citra.
- Citra web rilis (`ghcr.io/hanifnfl097/roster-web:<versi>`) dibangun dengan `VITE_DEMO_HINTS=false`; untuk demo
  publik bangun sendiri: `docker build --build-arg VITE_DEMO_HINTS=true --build-arg VITE_APP_VERSION=1.0.0 .`

## Jalur C: tautan sementara dari laptop (Cloudflare quick tunnel)

Tanpa akun, domain, atau port masuk. Cocok untuk memperlihatkan demo beberapa jam, lalu dimatikan.

```bash
# .env: VITE_DEMO_HINTS=true
docker compose --profile tunnel up -d --build --wait
docker compose logs tunnel | grep trycloudflare.com   # alamat https://<kata-acak>.trycloudflare.com
```

- Alamat berubah setiap kali `tunnel` dimulai dan tidak dijamin ketersediaannya oleh Cloudflare.
- Tunnel mengarah ke `web:8080`, bukan ke API, jadi pengamanan di atas tetap berlaku.
- Selama tunnel hidup, laptop harus menyala dan terhubung.

Matikan demo:

```bash
docker compose --profile tunnel stop tunnel   # hanya mencabut tautan publik
docker compose --profile tunnel down          # menghentikan semuanya; tambah -v untuk menghapus data
```

## Daftar periksa sebelum membagikan tautan

- [ ] `.env` berisi nilai acak, bukan contoh; `git status` tidak menampilkan `.env`.
- [ ] Build dengan `VITE_DEMO_HINTS=true` (halaman masuk menampilkan tombol akun demo).
- [ ] `POST /api/v1/admin/demo-data/reset` lewat alamat publik menjawab 404.
- [ ] Kata sandi demo dikirim langsung ke orang yang diundang, bukan ditulis di README atau tautan.
- [ ] Akun `admin` tidak dibagikan.
