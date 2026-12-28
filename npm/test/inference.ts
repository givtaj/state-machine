// Typechecked against the emitted declarations. Never executed.
import { createMachine } from '../dist/index.js'

const ticket = createMachine({
  rules_version: 'v1', machine: 'ticket', machine_version: 'v1',
  states: ['open', 'closed'], initial: 'open',
  rules: [
    { from: 'open', event: 'close', to: 'closed', guard: { field: 'resolved', code: 'unresolved' } },
    { from: 'closed', event: 'reopen', to: 'open' },
  ],
})
const state: 'open' | 'closed' = ticket.state
ticket.preview({ type: 'close', resolved: false })
ticket.apply({ type: 'reopen' })
// @ts-expect-error Guard fact missing.
ticket.apply({ type: 'close' })
// @ts-expect-error Guard facts must be booleans.
ticket.preview({ type: 'close', resolved: 1 })
// @ts-expect-error Not a declared event.
ticket.preview({ type: 'cancel' })
// @ts-expect-error Read-only state.
ticket.state = state

const field: string = 'key_valid'
const gate = createMachine({
  rules_version: 'v1', machine: 'gate', machine_version: 'v1',
  states: ['locked', 'open'], initial: 'locked',
  rules: [{ from: 'locked', event: 'unlock', to: 'open', guard: { field, code: 'denied' } }],
})
gate.apply({ type: 'unlock', key_valid: true })
// @ts-expect-error Dynamic guards still preserve literal event names.
gate.apply({ type: 'lock', key_valid: true })
