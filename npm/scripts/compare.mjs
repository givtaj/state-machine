import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { createMachine as wasm } from '../dist/index.js'
import { createMachine as native } from '../dist/native.js'

const file = path => new URL(`../${path}`, import.meta.url)
const definition = JSON.parse(readFileSync(file('rules/document.json'), 'utf8'))
const attempts = [
  [{ type: 'submit' }, 'transition'],
  [{ type: 'approve', independent_reviewer: false }, 'guard'],
  [{ type: 'request_changes' }, 'transition'],
  [{ type: 'approve', independent_reviewer: true }, 'invalid_transition'],
]

function measure(machine) {
  const start = performance.now()
  for (let i = 0; i < 10_000; i++) {
    const [event, expected] = attempts[i % attempts.length]
    if (machine.apply(event).type !== expected) throw new Error('Unexpected outcome')
  }
  const elapsed = performance.now() - start
  assert.equal(machine.state, 'draft')
  return elapsed
}

const bindings = [
  { name: 'WASM', machine: wasm(definition), files: ['machine.cjs', 'machine_bg.wasm'] },
  { name: 'Node-API', machine: native(definition), files: [`${process.platform}-${process.arch}.node`] },
]
for (const binding of bindings) {
  binding.samples = []
  measure(binding.machine)
}
for (let round = 0; round < 9; round++) {
  for (const binding of bindings.reverse()) binding.samples.push(measure(binding.machine))
}
console.log(`Node ${process.version} on ${process.platform}-${process.arch}. Median of 9 warm runs.`)
console.table(bindings.map(({ name, machine, files, samples }) => {
  machine.free()
  return {
    binding: name,
    'binding bytes': files.reduce((total, f) => total + statSync(file('dist/' + f)).size, 0),
    'ms per 10,000 apply calls': samples.sort((a, b) => a - b)[4].toFixed(2),
  }
}))
