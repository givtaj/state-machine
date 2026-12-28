# @givtaj/state-machine

Define a workflow as data and run it in Node.js. The local package includes
the Rust engine compiled to WebAssembly, an ES module and TypeScript types.
No Rust toolchain or runtime npm dependencies are needed in the consuming app.

## Try a ticket workflow

Publication to npm is disabled. [Build the local archive](https://github.com/givtaj/state-machine#build-and-verify-from-source),
then install it in a Node 22 or newer application.

```sh
npm install --offline --ignore-scripts ./givtaj-state-machine-0.1.0.tgz
```

Save this as `ticket.mjs` and run `node ticket.mjs`. The same code works in
TypeScript. Inline definitions preserve the event names and required facts.

```ts
import { createMachine } from '@givtaj/state-machine'

const ticket = createMachine({
  rules_version: 'v1',
  machine: 'ticket',
  machine_version: 'v1',
  initial: 'open',
  states: ['open', 'closed'],
  rules: [{
    from: 'open', event: 'close', to: 'closed',
    guard: { field: 'resolved', code: 'unresolved' },
  }],
})

try {
  const blocked = ticket.apply({ type: 'close', resolved: false })
  if (blocked.type === 'guard') console.log(blocked.code, ticket.state)

  const event = Object.freeze({ type: 'close', resolved: true })
  console.log(ticket.preview(event).type, ticket.state)
  console.log(ticket.apply(event).type, ticket.state)
  console.log(ticket.apply(event).type, ticket.state)
} finally {
  ticket.free()
}
```

Expected output

```text
unresolved open
transition open
transition closed
invalid_transition closed
```

## Rules and outcomes

- `rules_version` selects the data format. Use `v1`. The machine name and
  `machine_version` identify your own rules. Identifiers start with a lowercase
  ASCII letter and contain lowercase letters, digits and underscores.
- Declare each state once. The initial state and both ends of every rule
  must be declared. Each pair of source state and event has one destination.
- A rule may require a single boolean fact. All rules for the same event
  must require the same field or all omit it. The field cannot be `type`.
  Derive the fact in your trusted backend before calling the machine.
- `preview` and `apply` return the same outcome for the same state and event.
  A `transition` carries `to`. Only `apply` commits it. A false fact returns
  `guard` with the rule's `code`. A known event unavailable in the current
  state returns `invalid_transition`, even when its fact is false.
- Invalid definitions, unknown events, malformed payloads and calls after
  `free()` throw an error. Rejections and invalid inputs leave state unchanged.
  Use plain JSON data. Each machine owns its in-memory state. The caller
  handles storage, concurrency, authorization and side effects.

The wrapper and Rust SDK share the [MIT license](https://github.com/givtaj/state-machine/blob/main/LICENSE-MIT).
The local archive includes `dist/LICENSE-MIT` and `dist/THIRD_PARTY_NOTICES.txt`.
