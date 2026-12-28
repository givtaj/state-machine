import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'

// Use the browser adapter and Node WASM bindings built by node lessons/build.mjs.
const require = createRequire(import.meta.url)
const { bind } = require('./target/adapter.js')
const { Machine } = require('../npm/dist/machine.cjs')
globalThis.window = { createMachine: bind(Machine) }
await import('./growing-machine.js')

function machine(t) {
  const run = window.Growing.create()
  t.after(() => run.free())
  return run
}

test('Example II follows the configurations on p. 235 in both directions', t => {
  const run = machine(t)
  const trace = [
    ['b', 0, ''],
    ['o', 2, 'əə0 0'],
    ['q', 2, 'əə0 0'],
    ['q', 4, 'əə0 0'],
    ['q', 6, 'əə0 0'],
    ['p', 5, 'əə0 0 1'],
    ['p', 3, 'əə0 0 1'],
    ['p', 1, 'əə0 0 1'],
    ['f', 2, 'əə0 0 1'],
    ['f', 4, 'əə0 0 1'],
    ['f', 6, 'əə0 0 1'],
    ['f', 8, 'əə0 0 1'],
    ['o', 6, 'əə0 0 1 0'],
    ['o', 4, 'əə0 0 1x0'],
  ]
  function check(i) {
    const [state, head, tape] = trace[i]
    assert.equal(run.steps, i)
    assert.equal(run.state, state)
    assert.equal(run.head, head)
    assert.equal(run.output, tape.replace(/[^01]/g, ''))
    assert.equal(run.cell(-1), null)
    for (let j = 0; j < 11; j++) assert.equal(run.cell(j), tape[j]?.trim() || null)
  }
  check(0)
  for (let i = 1; i < trace.length; i++) {
    const expected = run.next
    assert.equal(run.step(), expected)
    check(i)
  }
  while (run.steps) {
    const before = run.steps
    const undone = run.back()
    assert.equal(undone, run.next)
    check(before - 1)
  }
  assert.equal(run.back(), undefined)
  check(0)
})

test('each erased x allows one more 1 and can be restored on rewind', t => {
  const run = machine(t)
  for (let i = 0; i < 19; i++) run.step()
  assert.equal(run.output, '00101')
  assert.equal(run.head, 7)
  assert.equal(run.cell(7), 'x')
  assert.equal(run.next.read, 'x')
  run.step()
  assert.equal(run.cell(7), null)
  assert.equal(run.head, 8)
  assert.equal(run.state, 'q')
  run.back()
  assert.equal(run.head, 7)
  assert.equal(run.cell(7), 'x')
  assert.equal(run.state, 'p')
  for (let i = 0; i < 4; i++) run.step()
  assert.equal(run.output, '001011')
  assert.equal(run.cell(7), null)
})

test('five states produce growing groups of ones from a blank tape', t => {
  const run = machine(t)
  const expected = Array.from({ length: 20 }, (_, i) => '0' + '1'.repeat(i)).join('')
  const seen = new Set()
  while (run.output.length < expected.length && run.steps < 30000) {
    seen.add(run.step())
    assert.ok(run.head >= 0)
  }
  assert.equal(run.output, expected)
  assert.equal(seen.size, window.Growing.rows.length)
  for (let i = 0; i < expected.length; i++) assert.equal(run.cell(2 + 2 * i), expected[i])
  run.reset()
  assert.equal(run.steps, 0)
  assert.equal(run.state, 'b')
  assert.equal(run.head, 0)
  assert.equal(run.output, '')
  for (let i = 0; i <= 2 * expected.length; i++) assert.equal(run.cell(i), null)
  run.step()
  assert.equal(run.output, '00')
})
