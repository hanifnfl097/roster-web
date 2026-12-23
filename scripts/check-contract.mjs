// Tes kontrak (PRD frontend 19): setiap pemanggilan di *ApiImpl memakai jalur dan metode
// yang ada di contract/openapi.json, setiap operasi berversi (If-Match) dikirimi ifMatch(version),
// setiap operasi yang menuntut Idempotency-Key dikirimi kunci itu, dan setiap metode XApi
// untuk operasi berversi menerima parameter version.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = process.cwd()
const contract = JSON.parse(readFileSync(join(root, 'contract/openapi.json'), 'utf8'))

const operations = new Map()
for (const [path, item] of Object.entries(contract.paths)) {
  for (const [method, op] of Object.entries(item)) {
    const headers = (op.parameters ?? []).filter((p) => p.in === 'header').map((p) => p.name)
    operations.set(`${method.toUpperCase()} ${path}`, { headers })
  }
}

function implFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return name === 'generated' ? [] : implFiles(path)
    return name.endsWith('ApiImpl.ts') ? [path] : []
  })
}

const problems = []
let calls = 0
const callPattern = /this\.client\.(GET|POST|PUT|PATCH|DELETE)\(\s*'([^']+)'/g

for (const file of implFiles(join(root, 'src/api'))) {
  const text = readFileSync(file, 'utf8')
  const name = relative(root, file)
  const matches = [...text.matchAll(callPattern)]
  matches.forEach((match, index) => {
    calls += 1
    const [, method, path] = match
    const key = `${method} ${path}`
    const op = operations.get(key)
    if (!op) {
      problems.push(`${name}: ${key} tidak ada di kontrak`)
      return
    }
    const end = index + 1 < matches.length ? matches[index + 1].index : text.length
    const block = text.slice(match.index, end)
    // Metode kelas yang memuat panggilan ini: teks sejak deklarasi metode terakhir.
    const before = text.slice(0, match.index)
    const methodStart = before.search(/\n {2}(?:async )?[a-zA-Z]+\([^)]*\)[^{]*\{[^}]*$/)
    const signature = methodStart >= 0 ? before.slice(methodStart) : ''
    if (op.headers.includes('If-Match')) {
      if (!block.includes('ifMatch('))
        problems.push(`${name}: ${key} berversi tetapi tidak mengirim ifMatch(version)`)
      if (!/\bversion: number\b/.test(signature))
        problems.push(`${name}: metode untuk ${key} tidak menerima version`)
    }
    if (op.headers.includes('Idempotency-Key') && !block.includes("'Idempotency-Key'")) {
      problems.push(`${name}: ${key} menuntut Idempotency-Key tetapi tidak mengirimnya`)
    }
  })
}

if (problems.length) {
  for (const problem of problems) console.error(problem)
  process.exit(1)
}
console.log(
  `check:contract OK: ${calls} pemanggilan cocok dengan ${operations.size} operasi kontrak.`,
)
