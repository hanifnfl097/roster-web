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
    },
  }
}

export default defineConfig(({ mode }) => createViteConfig(mode))
