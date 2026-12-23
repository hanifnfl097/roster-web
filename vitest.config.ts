import { defineConfig, mergeConfig } from 'vitest/config'
import { createViteConfig } from './vite.config.ts'

export default defineConfig(() =>
  mergeConfig(createViteConfig('test'), {
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.ts'],
      setupFiles: ['src/test/setup.ts'],
      restoreMocks: true,
      coverage: {
        provider: 'v8',
        include: ['src/shared/util/**/*.ts', 'src/**/model/**/*.ts'],
        exclude: ['src/**/*.test.ts'],
        thresholds: { lines: 90 },
        reporter: ['text-summary', 'html', 'lcov'],
      },
    },
  }),
)
