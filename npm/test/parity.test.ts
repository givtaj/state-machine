import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createMachine, type Definition, type Event, type Outcome } from '../dist/index.js'
import { createMachine as createNative } from '../dist/native.js'

type Trace = {
  contract_version: string
  machine: string
  machine_version: string
  initial: string
  attempts: { from: string; event: Event; outcome: Outcome }[]
}

function read<T>(path: string): T {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
}

const bindings = { WASM: createMachine, 'Node-API': createNative }

for (const [name, final] of [['job', 'completed'], ['document', 'published']] as const) {
  test(`both bindings reproduce the full v1 ${name} history`, () => {
    const definition = read<Definition>(`../rules/${name}.json`)
    const trace = read<Trace>(`../../contracts/v1/fixtures/${name}.json`)
    assert.equal(trace.contract_version, 'v1')
    assert.equal(definition.machine, trace.machine)
    assert.equal(definition.machine_version, trace.machine_version)
    assert.equal(definition.initial, trace.initial)

    for (const [binding, create] of Object.entries(bindings)) {
      const machine = create(definition)
      try {
        const history = trace.attempts.map(({ from, event, outcome }, index) => {
          const label = `${binding} attempt ${index}`
          const before = machine.state
          assert.equal(before, from, label)
          assert.deepEqual(machine.preview(event), outcome, label)
          assert.equal(machine.state, before, label)
          const result = machine.apply(event)
          assert.deepEqual(result, outcome, label)
          assert.equal(machine.state, outcome.type === 'transition' ? outcome.to : before, label)
          return { from: before, event, outcome: result }
        })
        assert.deepEqual(history, trace.attempts, binding)
        assert.equal(machine.state, final, binding)
      } finally {
        machine.free()
      }
    }
  })
}

for (const [binding, create] of Object.entries(bindings)) {
  test(`${binding} accepts a custom workflow and rejects ambiguous rules`, () => {
    const unlock = {
      from: 'locked', event: 'unlock', to: 'open',
      guard: { field: 'key_valid', code: 'wrong_key' },
    }
    const door: Definition = {
      rules_version: 'v1', machine: 'door', machine_version: 'v1',
      initial: 'locked', states: ['locked', 'open'],
      rules: [unlock, { from: 'open', event: 'lock', to: 'locked' }],
    }
    assert.throws(() => create({ ...door, rules: [...door.rules, unlock] }))
    assert.throws(() => create({ ...door, rules: [{ ...unlock, to: 'missing' }] }))

    const machine = create(door)
    try {
      assert.deepEqual(machine.apply({ type: 'unlock', key_valid: false }), {
        type: 'guard', code: 'wrong_key',
      })
      assert.equal(machine.state, 'locked')
      assert.deepEqual(machine.apply({ type: 'unlock', key_valid: true }), {
        type: 'transition', to: 'open',
      })
      assert.deepEqual(machine.apply({ type: 'lock' }), { type: 'transition', to: 'locked' })
    } finally {
      machine.free()
    }
  })

  test(`${binding} separates malformed events from state rejections`, () => {
    const job = create(read<Definition>('../rules/job.json'))
    try {
      for (const event of [
        { type: 'unknown' },
        { type: 'start' },
        { type: 'start', worker_available: 'false' },
        { type: 'cancel', worker_available: true },
      ] as const) {
        assert.throws(() => job.preview(event))
        assert.throws(() => job.apply(event))
        assert.equal(job.state, 'queued')
      }
      assert.deepEqual(job.apply({ type: 'cancel' }), { type: 'transition', to: 'cancelled' })
      assert.deepEqual(job.apply({ type: 'start', worker_available: false }), {
        type: 'invalid_transition',
      })
      assert.equal(job.state, 'cancelled')
    } finally {
      job.free()
    }
  })
}
