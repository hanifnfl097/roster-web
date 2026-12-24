import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv, type UserConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export function createViteConfig(mode: string): UserConfig {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://localhost:8080'
  return {
    plugins: [vue()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    optimizeDeps: {
      // Fitur dimuat malas oleh router; tanpa ini Vite dev baru menemukan dependensinya (misalnya
      // DataTable) saat rute dibuka, mengoptimasi ulang, dan impor dinamis pertama gagal.
      entries: ['index.html', 'src/features/*/index.ts'],
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true },
      },
    },
    build: {
      sourcemap: false,
      rolldownOptions: {
        output: {
          // Inti Vue (vue, router, Pinia, i18n) jadi satu chunk vendor yang jarang berubah, agar cache
          // peramban bertahan antar rilis dan chunk awal di bawah 500 kB. Grup lain (TanStack, PrimeUIX)
          // diukur dan ditolak: grupnya ikut menarik modul rute malas ke muatan awal. Rute dan chart.js
          // tetap dimuat malas (PRD frontend 20, ADR 0002).
          codeSplitting: {
            // Chunk bersama di bawah 8 KiB digabung ke pemakainya. Tanpa ini /me memuat sekitar 30 chunk
            // kecil yang, pada HTTP/1.1 (6 koneksi per host), mengantrekan /auth/me di belakangnya:
            // 4G tersimulasi 3,1 s menjadi 2,6 s, dengan muatan awal 173 menjadi 190 kB gzip (ADR 0002).
            inlineChunks: { maxSize: 8 * 1024 },
            groups: [
              {
                name: 'vendor-vue',
                test: /node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:@vue|vue|vue-router|pinia|vue-i18n|@intlify)[\\/]/,
              },
            ],
          },
        },
      },
    },
  }
}

export default defineConfig(({ mode }) => createViteConfig(mode))
