import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const { bind } = require('./target/adapter.js')
const { Machine } = require('../npm/dist/machine.cjs')
globalThis.window = { createMachine: bind(Machine) }
await import('./post-machine.js')

test('Post worker adds one mark without knowing the length of the row', t => {
  for (const count of [0, 1, 3, 6, 250]) {
    const run = window.Post.create(Array.from({ length: count }, (_, i) => i))
    t.after(() => run.free())
    for (let i = 0; i < count; i++) {
      assert.equal(run.state, 'look')
      run.step()
      assert.equal(run.state, 'move')
      assert.equal(run.head, i)
      run.step()
    }
    assert.equal(run.head, count)
    assert.equal(run.state, 'look')
    run.step()
    assert.equal(run.state, 'mark')
    assert.equal(run.marked(count), false)
    run.step()
    run.step()
    assert.equal(run.steps, 2 * count + 2)
    assert.equal(run.state, 'stop')
    for (let i = 0; i <= count; i++) assert.equal(run.marked(i), true)
    assert.equal(run.marked(count + 1), false)
  }
})

test('Post worker fills the first gap and leaves every other mark in place', t => {
  const run = window.Post.create([-1, 0, 2])
  t.after(() => run.free())
  const snapshot = () => [run.state, run.head, run.steps, ...[-1,0,1,2,3].map(i => run.marked(i))]
  const initial = snapshot()
  const history = []
  for (let i = 0; i < 4; i++) {
    history.push(snapshot())
    run.step()
  }
  assert.deepEqual(snapshot(), ['stop', 1, 4, true, true, true, true, false])
  while (history.length) {
    run.back()
    assert.deepEqual(snapshot(), history.pop())
  }
  run.back()
  assert.deepEqual(snapshot(), initial)
  for (let i = 0; i < 4; i++) run.step()
  run.reset()
  assert.deepEqual(snapshot(), initial)
})
