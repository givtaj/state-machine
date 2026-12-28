// Exercise the exact local tarball with an empty npm cache and no install scripts.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'target/package')
const fresh = mkdtempSync(join(tmpdir(), 'machine-consumer-'))
const env = {
  ...process.env, NODE_PATH: '', npm_config_cache: join(fresh, 'cache'),
  npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false',
}
const run = (cwd, bin, ...args) =>
  execFileSync(bin, args, { cwd, env, encoding: 'utf8' }).trim()
const npm = (cwd, ...args) => run(cwd, process.execPath, process.env.npm_execpath, ...args)

try {
  mkdirSync(output, { recursive: true })
  const [pack] = JSON.parse(npm(root, 'pack', '--json', '--pack-destination', output))
  const files = pack.files.map(entry => entry.path).sort()
  assert.deepEqual(files, [
    'README.md', 'package.json', 'dist/index.js', 'dist/index.d.ts', 'dist/adapter.js',
    'dist/adapter.d.ts', 'dist/machine.cjs', 'dist/machine_bg.wasm', 'dist/LICENSE-MIT',
    'dist/THIRD_PARTY_NOTICES.txt',
  ].sort())
  const archive = join(output, pack.filename)
  const sha256 = createHash('sha256').update(readFileSync(archive)).digest('hex')
  writeFileSync(join(fresh, 'package.json'), '{"private":true,"type":"module"}')
  npm(fresh, 'install', '--ignore-scripts', '--offline', archive)
  const installed = join(fresh, 'node_modules/@givtaj/state-machine')
  const manifest = JSON.parse(readFileSync(join(installed, 'package.json')))
  assert.equal(manifest.private, true)
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.version, pack.version)
  assert.deepEqual(manifest.dependencies ?? {}, {})
  for (const file of files) {
    const data = readFileSync(join(installed, file))
    assert.ok(!data.includes(homedir()) && !data.includes(root), 'Local path in ' + file)
  }

  const readme = readFileSync(join(installed, 'README.md'), 'utf8')
  const block = lang => readme.split('```' + lang + '\n')[1].split('```')[0].trim()
  writeFileSync(join(fresh, 'ticket.mjs'), block('ts'))
  assert.equal(run(fresh, process.execPath, 'ticket.mjs'), block('text'))
  writeFileSync(join(fresh, 'ticket.ts'), block('ts'))
  run(fresh, process.execPath, join(root, 'node_modules/typescript/bin/tsc'),
    '--strict', '--module', 'NodeNext', '--target', 'ES2022', 'ticket.ts')
  assert.equal(run(fresh, process.execPath, 'ticket.js'), block('text'))
  const receipt = {
    archive: pack.filename, sha256, bytes: pack.size, files, node: process.version,
    platform: process.platform, arch: process.arch, private: true, install: 'offline',
    readmeJavaScript: 'PASS', readmeTypeScript: 'PASS',
  }
  writeFileSync(join(output, 'verification-' + process.version + '.json'),
    JSON.stringify(receipt, null, 2) + '\n')
  console.log('PASS', archive, sha256, process.version)
} finally {
  rmSync(fresh, { recursive: true, force: true })
}
