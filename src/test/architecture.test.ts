import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { expectDefined } from './expectDefined'
import { describe, expect, it } from 'vitest'

const SRC = join(__dirname, '..')

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return name === 'generated' ? [] : files(path)
    return /\.(ts|vue)$/.test(name) ? [path] : []
  })
}

const sources = files(SRC).map((path) => ({
  path: relative(SRC, path).split(sep).join('/'),
  text: readFileSync(path, 'utf8'),
}))
const isTest = (path: string) => path.endsWith('.test.ts') || path.startsWith('test/')

describe('architecture (PRD frontend 5 and 19)', () => {
  it('imports *ApiImpl only from app/providers/apis.ts and tests', () => {
    const offenders = sources
      .filter((f) => !isTest(f.path) && f.path !== 'app/providers/apis.ts')
      .filter((f) => /from\s+['"][^'"]*ApiImpl['"]/.test(f.text))
      .map((f) => f.path)
    expect(offenders).toEqual([])
  })

  it('imports generated types only inside src/api', () => {
    const offenders = sources
      .filter((f) => !isTest(f.path) && !f.path.startsWith('api/'))
      .filter((f) => /generated\/schema/.test(f.text))
      .map((f) => f.path)
    expect(offenders).toEqual([])
  })

  it('calls fetch only in the API client', () => {
    const offenders = sources
      .filter((f) => !isTest(f.path) && f.path !== 'api/client.ts')
      .filter((f) => /\bfetch\s*\(/.test(f.text))
      .map((f) => f.path)
    expect(offenders).toEqual([])
  })

  it('never uses v-html or writes tokens to localStorage', () => {
    const offenders = sources
      .filter((f) => !isTest(f.path))
      .filter((f) => /v-html|localStorage\.setItem\([^)]*(token|refresh)/i.test(f.text))
      .map((f) => f.path)
    expect(offenders).toEqual([])
  })

  it('every XApi interface has an implementation registered in providers', () => {
    const providers = expectDefined(
      sources.find((f) => f.path === 'app/providers/apis.ts'),
      'apis.ts',
    ).text
    const interfaces = sources.filter((f) => /^api\/[^/]+\/[A-Za-z]+Api\.ts$/.test(f.path))
    expect(interfaces.length).toBeGreaterThan(0)
    for (const file of interfaces) {
      const name = expectDefined(file.path.split('/').pop()).replace('.ts', '')
      expect(providers).toContain(`new ${name}Impl(`)
    }
  })
})
