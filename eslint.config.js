import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'
import boundaries from 'eslint-plugin-boundaries'
import pluginVue from 'eslint-plugin-vue'
import vueA11y from 'eslint-plugin-vuejs-accessibility'
import globals from 'globals'

const TIME_MODULES = ['src/shared/util/time.ts', 'src/shared/util/clock.ts']

export default defineConfigWithVueTs(
  {
    name: 'roster/ignores',
    ignores: [
      'dist/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'src/api/generated/**',
      'contract/**',
    ],
  },
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.strict,
  ...vueA11y.configs['flat/recommended'],
  {
    name: 'roster/globals',
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    name: 'roster/node-files',
    files: ['*.config.{js,ts}', 'scripts/**/*.mjs', 'e2e/**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    name: 'roster/rules',
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'vue/no-v-html': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      'eslint-comments/no-unlimited-disable': 'off',
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      'vue/component-api-style': ['error', ['script-setup']],
      'vuejs-accessibility/label-has-for': ['error', { required: { some: ['nesting', 'id'] } }],
    },
  },
  {
    name: 'roster/time-and-http',
    files: ['src/**/*.{ts,vue}'],
    ignores: [...TIME_MODULES, 'src/**/*.test.ts', 'src/test/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['date-fns', 'date-fns/*', '@date-fns/*'],
              message: 'Waktu hanya lewat src/shared/util/time.ts (PRD frontend 18).',
            },
            {
              group: ['**/*ApiImpl', '**/*ApiImpl.ts'],
              message: 'Kelas *ApiImpl hanya diimpor src/app/providers/apis.ts dan tes.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date']",
          message: 'Pakai src/shared/util/time.ts atau clock.ts, bukan new Date().',
        },
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: 'Pakai now() dari src/shared/util/clock.ts.',
        },
        {
          selector: "CallExpression[callee.name='fetch']",
          message: 'Akses backend hanya lewat lapisan src/api (PRD frontend 5).',
        },
        {
          selector: "MemberExpression[object.name='localStorage']",
          message: 'Token tidak pernah ditulis ke localStorage (PRD frontend 7).',
        },
      ],
    },
  },
  {
    name: 'roster/providers-may-import-impl',
    files: ['src/app/providers/apis.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    name: 'roster/generated-types-only-in-api',
    files: ['src/**/*.{ts,vue}'],
    ignores: ['src/api/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/api/generated/*', '@/api/generated/*'],
              message: 'Impor alias dari src/api/types.ts, bukan dari generated/.',
            },
            {
              group: ['date-fns', 'date-fns/*', '@date-fns/*'],
              message: 'Waktu hanya lewat src/shared/util/time.ts (PRD frontend 18).',
            },
            {
              group: ['**/*ApiImpl', '**/*ApiImpl.ts'],
              message: 'Kelas *ApiImpl hanya diimpor src/app/providers/apis.ts dan tes.',
            },
          ],
        },
      ],
    },
  },
  {
    name: 'roster/generated-rule-exceptions',
    files: [...TIME_MODULES, 'src/app/providers/apis.ts', 'src/**/*.test.ts', 'src/test/**'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    name: 'roster/boundaries',
    files: ['src/**/*.{ts,vue}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.app.json' } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'test', pattern: 'src/test' },
        { type: 'app', pattern: 'src/app' },
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
        { type: 'shared-components', pattern: 'src/shared/components' },
        { type: 'shared', pattern: 'src/shared' },
        { type: 'api', pattern: 'src/api' },
      ],
      'boundaries/files': [{ pattern: '**/*.test.ts', category: 'test' }],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: {
                to: {
                  element: { types: ['app', 'feature', 'shared', 'shared-components', 'api'] },
                },
              },
            },
            {
              from: { element: { type: 'feature' } },
              allow: { to: { element: { types: ['shared', 'shared-components', 'api'] } } },
            },
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: {
                  element: {
                    type: 'feature',
                    captured: { feature: '{{ from.element.captured.feature }}' },
                  },
                },
              },
            },
            {
              from: { element: { type: 'feature' } },
              allow: { to: { element: { type: 'feature', fileInternalPath: 'index.ts' } } },
            },
            {
              from: { element: { types: ['shared', 'shared-components'] } },
              allow: { to: { element: { types: ['shared', 'shared-components', 'api'] } } },
            },
            {
              from: { element: { type: 'api' } },
              allow: { to: { element: { types: ['api', 'shared'] } } },
            },
            {
              from: { file: { categories: 'test' } },
              allow: {
                to: {
                  element: {
                    types: ['test', 'app', 'feature', 'shared', 'shared-components', 'api'],
                  },
                },
              },
            },
            {
              from: { element: { type: 'test' } },
              allow: {
                to: {
                  element: {
                    types: ['test', 'app', 'feature', 'shared', 'shared-components', 'api'],
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  {
    name: 'roster/cli-scripts',
    files: ['scripts/**/*.mjs'],
    rules: { 'no-console': 'off' },
  },
  skipFormatting,
)
