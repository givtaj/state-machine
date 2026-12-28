import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'

// Use the browser adapter and Node WASM bindings built by node lessons/build.mjs.
const require = createRequire(import.meta.url)
const { bind } = require('./target/adapter.js')
const { Machine } = require('../npm/dist/machine.cjs')
globalThis.window = { createMachine: bind(Machine) }
await import('./turing-machine.js')

test('Example I scans a fresh blank and writes on alternate squares', t => {
  const run = window.Turing.create()
  t.after(() => run.free())
  const snapshots = [
    ['b', '', []],
    ['c', '0', ['0']],
    ['e', '0', ['0', null]],
    ['f', '01', ['0', null, '1']],
    ['b', '01', ['0', null, '1', null]],
    ['c', '010', ['0', null, '1', null, '0']],
  ]
  function check(index) {
    const [state, output, tape] = snapshots[index]
    assert.equal(run.state, state)
    assert.equal(run.steps, index)
    assert.equal(run.output, output)
    assert.deepEqual(tape.map((_, i) => run.cell(i)), tape)
    assert.equal(run.cell(index), null)
    assert.equal(run.cell(-1), null)
  }
  check(0)
  for (let i = 1; i < snapshots.length; i++) {
    run.step()
    check(i)
  }
  while (run.steps) {
    const before = run.steps
    run.back()
    check(before - 1)
  }
  run.back()
  check(0)
})

test('rewind, resume and reset after many cycles preserve the exact output', t => {
  const run = window.Turing.create()
  t.after(() => run.free())
  for (let i = 0; i < 4000; i++) run.step()
  assert.equal(run.output, '01'.repeat(1000))
  for (let i = 0; i < 6; i++) run.back()
  assert.equal(run.state, 'e')
  assert.equal(run.output, '01'.repeat(998) + '0')
  assert.equal(run.cell(3994), null)
  run.step()
  assert.equal(run.state, 'f')
  assert.equal(run.cell(3994), '1')
  assert.equal(run.output, '01'.repeat(999))
  run.reset()
  assert.equal(run.steps, 0)
  assert.equal(run.state, 'b')
  assert.equal(run.output, '')
  assert.equal(run.cell(3994), null)
  run.step()
  assert.equal(run.output, '0')
})
