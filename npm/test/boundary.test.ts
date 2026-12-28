import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createMachine, type Definition, type Event } from '../dist/index.js'
import { createMachine as createNative } from '../dist/native.js'

const definition = {
  rules_version: 'v1', machine: 'ticket', machine_version: 'v1',
  states: ['open', 'closed'], initial: 'open',
  rules: [{ from: 'open', event: 'close', to: 'closed', guard: { field: 'resolved', code: 'unresolved' } }],
} as const satisfies Definition

for (const [name, create] of Object.entries({ WASM: createMachine, 'Node-API': createNative })) {
  test(`${name} handles are independent and free is idempotent`, () => {
    const first = create(definition)
    const second = create(definition)
    const event = { type: 'close', resolved: true } as const
    first.apply(event)
    assert.equal(first.state, 'closed')
    assert.equal(second.state, 'open')
    first.free()
    first.free()
    assert.throws(() => first.state, /freed/)
    assert.throws(() => first.apply(event), /freed/)
    assert.throws(() => first.preview(event), /freed/)
    assert.deepEqual(second.apply(event), { type: 'transition', to: 'closed' })
    second.free()
  })

  test(`${name} rejects calls freed during event serialization`, () => {
    for (const operation of ['preview', 'apply'] as const) {
      const machine = create(definition)
      const event = { type: 'close', get resolved() { machine.free(); return true } } as const
      assert.throws(() => machine[operation](event), /freed/)
    }
  })

  test(`${name} JSON conversion cannot drop malformed fields or a guard`, () => {
    const rule = { ...definition.rules[0], guard: undefined }
    assert.throws(() => create({ ...definition, rules: [rule] } as unknown as Definition))
    const machine = create<Definition>(definition)
    const event = { type: 'close', resolved: true, extra: undefined }
    assert.throws(() => machine.apply(event as unknown as Event))
    assert.equal(machine.state, 'open')
    machine.free()
  })
}
