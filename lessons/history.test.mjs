import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { machines, reduced } from './history/machines.mjs'
import { course } from './course.mjs'

const require = createRequire(import.meta.url)
const { bind } = require('./target/adapter.js')
const { Machine } = require('../npm/dist/machine.cjs')
const createMachine = bind(Machine)

function run({ definition }, events, initial = definition.initial) {
  const instance = createMachine({ ...definition, initial })
  try {
    for (const type of events) {
      assert.equal(instance.apply({ type }).type, 'transition', `${instance.state} + ${type}`)
    }
    return instance.state
  } finally { instance.free() }
}

function* strings(alphabet, max, str = '') {
  yield str
  if (str.length < max) {
    for (const c of alphabet) yield* strings(alphabet, max, str + c)
  }
}

test('the lock opens for exactly one four-press combination and alarms immediately on a mistake', () => {
  const { shannon } = machines
  const keys = Object.keys(shannon.inputs)
  const code = ['c', 'b', 'ac', 'd']
  for (const sequence of strings('012345', 4)) {
    const lock = createMachine(shannon.definition)
    try {
      let wrong = false
      for (const [i, k] of [...sequence].entries()) {
        const input = keys[k]
        const result = lock.apply({ type: input })
        assert.equal(result.type, wrong ? 'invalid_transition' : 'transition')
        wrong ||= input !== code[i]
        assert.equal(lock.state === 'alarm', wrong)
      }
      assert.equal(lock.state === 'open', !wrong && sequence.length === 4)
    } finally { lock.free() }
  }
})

test('the threshold cell needs two unblocked signals in the same beat', () => {
  const { neurons } = machines
  for (const first of Object.keys(neurons.inputs)) {
    for (const second of Object.keys(neurons.inputs)) {
      assert.equal(run(neurons, [first, second]), second === 'ab' ? 'fire' : 'quiet')
    }
  }
})

test('the telegraph recognizes the entire pattern including zero dashes', () => {
  for (const message of [...strings('.-', 8), '.' + '-'.repeat(500) + '.']) {
    const inputs = [...message].map(c => c === '.' ? 'dot' : 'dash')
    assert.equal(run(machines.kleene, inputs) === 'match', /^\.-*\.$/.test(message), message)
  }
})

test('merging the call rows preserves every response, including repeated calls', () => {
  const { huffman } = machines
  for (const original of huffman.definition.states) {
    for (const key of Object.keys(huffman.inputs)) {
      const group = state => state === 'idle' ? 'idle' : 'on'
      assert.equal(group(run(huffman, [key], original)), run(reduced, [key], group(original)))
    }
  }
})

test('a ticket and a refund give distinct outputs while both clear the balance', () => {
  const { mealy } = machines
  for (const sequence of strings('xc', 7)) {
    let balance = 0, state = 'empty'
    for (const c of sequence) {
      const key = c === 'x' ? 'coin' : 'cancel'
      const output = mealy.outputs[state][key]
      assert.equal(output, !balance ? 'Nothing' : key === 'coin' ? 'Ticket' : 'Refund')
      state = run(mealy, [key], state)
      balance = key === 'coin' && !balance ? 1 : 0
      assert.equal(state, balance ? 'paid' : 'empty')
    }
  }
})

test('Moore Machine A reproduces both input columns and the state lamp', () => {
  const { moore } = machines
  for (const [input, column] of [['zero', '4142'], ['one', '3342']]) {
    const targets = ['q1', 'q2', 'q3', 'q4'].map(state => run(moore, [input], state))
    assert.deepEqual(targets, [...column].map(id => 'q' + id))
  }
  assert.deepEqual(moore.outputs, { q1: 'Off', q2: 'Off', q3: 'Off', q4: 'On' })
})

test('the four subsets track both last digits for all binary strings through length nine', () => {
  for (const bits of strings('01', 9)) {
    const inputs = [...bits].map(b => b === '1' ? 'one' : 'zero')
    const expected = 'a' + (bits.at(-1) === '1' ? 'b' : '') + (bits.at(-2) === '1' ? 'c' : '')
    assert.equal(run(machines['rabin-scott'], inputs), expected, bits)
  }
})

test('built lessons can initialize all puzzles and render all rule tables offline', () => {
  // Execute the inline scripts from the generated page up to the DOM boundary.
  // This catches invalid puzzle paths and diagram construction errors at build time.
  for (const [key, spec] of Object.entries(machines)) {
    const window = { createMachine, resources: {} }
    const { file } = course.find(item => item.key === key)
    const html = readFileSync(new URL('./dist/' + file, import.meta.url), 'utf8')
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])
    let lesson
    runInNewContext(scripts.find(s => s.includes('window.instrument =')), { window })
    runInNewContext(scripts.at(-2), { window })
    window.workshop.mount = config => { lesson = config }
    runInNewContext(scripts.at(-1), { window })
    assert.equal(lesson.puzzles.length, 3)
    for (const puzzle of lesson.puzzles) {
      assert.equal(puzzle.options.filter(x => x === puzzle.correct).length, 1, key)
      assert.ok(puzzle.visual && puzzle.why && puzzle.retry)
    }
    for (const state of spec.definition.states) {
      assert.match(lesson.rules.draw({ state }), /<table>/)
    }
    assert.ok(lesson.paper.url.startsWith('https://'))
    run(spec, spec.demo)
  }
})
