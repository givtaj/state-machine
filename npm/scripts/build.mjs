import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, renameSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
// Rust panic locations can embed absolute toolchain and checkout paths.
const flags = process.env.CARGO_ENCODED_RUSTFLAGS?.split('\x1f')
  ?? process.env.RUSTFLAGS?.split(/\s+/).filter(Boolean) ?? []
process.env.CARGO_ENCODED_RUSTFLAGS = [
  ...flags, `--remap-path-prefix=${homedir()}=/build`, `--remap-path-prefix=${resolve('..')}=/source`,
].join('\x1f')
const run = (tool, ...args) => execFileSync(tool, args, { stdio: 'inherit' })
const build = (name, ...args) =>
  run('cargo', 'build', '--locked', '--release', '--target-dir', 'target', '-p', name, ...args)

mkdirSync('dist', { recursive: true })
switch (process.argv[2]) {
  case 'wasm':
    build('machine-wasm', '--target', 'wasm32-unknown-unknown')
    run('wasm-bindgen', 'target/wasm32-unknown-unknown/release/machine_wasm.wasm',
      '--target', 'nodejs', '--out-dir', 'dist', '--out-name', 'machine', '--no-typescript')
    renameSync('dist/machine.js', 'dist/machine.cjs')
    copyFileSync('../LICENSE-MIT', 'dist/LICENSE-MIT')
    copyFileSync('../THIRD_PARTY_NOTICES.txt', 'dist/THIRD_PARTY_NOTICES.txt')
    break
  case 'native': {
    const library = {
      darwin: 'libmachine_native.dylib',
      linux: 'libmachine_native.so',
      win32: 'machine_native.dll',
    }[process.platform]
    if (!library) throw new Error('Unsupported Node-API build host')
    build('machine-native')
    copyFileSync(`target/release/${library}`, `dist/${process.platform}-${process.arch}.node`)
    break
  }
  default:
    throw new Error('Expected wasm or native')
}
