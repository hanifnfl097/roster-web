// Pemeriksa kunci pesan (PRD frontend 18): setiap kunci yang dipakai harus ada,
// dan setiap kunci yang ada harus dipakai. Kunci ditulis lengkap sebagai string literal.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = process.cwd()
const messagesDir = join(root, 'src/shared/i18n/id')

const messages = {}
for (const name of readdirSync(messagesDir)) {
  if (name.endsWith('.json'))
    messages[name.replace('.json', '')] = JSON.parse(readFileSync(join(messagesDir, name), 'utf8'))
}

function flatten(node, prefix, out) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') flatten(value, path, out)
    else out.add(path)
  }
  return out
}
const defined = flatten(messages, '', new Set())

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory())
      return ['i18n', 'generated', 'test'].includes(name) ? [] : sourceFiles(path)
    return /\.(ts|vue)$/.test(name) && !name.endsWith('.test.ts') ? [path] : []
  })
}

const groups = Object.keys(messages).join('|')
const keyPattern = new RegExp(`['"\`]((?:${groups})\\.[A-Za-z0-9_.]+)['"\`]`, 'g')
const used = new Map()
for (const file of sourceFiles(join(root, 'src'))) {
  const text = readFileSync(file, 'utf8')
  for (const match of text.matchAll(keyPattern)) {
    if (!used.has(match[1])) used.set(match[1], relative(root, file))
  }
}

const missing = [...used.keys()].filter((key) => !defined.has(key))
const orphans = [...defined].filter((key) => !used.has(key))

if (missing.length || orphans.length) {
  for (const key of missing)
    console.error(`Kunci dipakai tetapi tidak ada: ${key} (${used.get(key)})`)
  for (const key of orphans) console.error(`Kunci yatim (tidak dipakai): ${key}`)
  process.exit(1)
}
console.log(`i18n:check OK: ${defined.size} kunci, semuanya dipakai dan tersedia.`)
