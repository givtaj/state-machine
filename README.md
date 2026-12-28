# State machine

A dependency-free Rust SDK for embedding business rules in an application.
The crate is private and package publication is disabled.

## Run the job example

```sh
cargo run --example job
cargo test
```

A queued job rejects a start when no worker is available. A second start
succeeds, the job finishes, and a late cancellation leaves it completed.
See the [rules](examples/job/model.rs) and [console adapter](examples/job/main.rs).

## Embed in a Rust application

From a sibling Cargo project, run `cargo add --path ../state-machine`.
Implement [State](src/lib.rs) for a small Copy enum and define your event
and guard error types. Use `std::convert::Infallible` if no guards are needed.

- Call `state.next(&event)` to preview a decision. Keep this function pure.
  Rust cannot enforce purity. Supply external facts as event data.
- Call `apply(&mut state, event)` to commit in memory and receive a
  `Transition { from, event, to }`. Invalid events and failed guards leave
  the state unchanged.
- The adapter owns input validation, authorization, storage and effects.
  For example, the backend must determine worker availability itself.
  For durable changes, apply to a local copy and atomically persist the new
  state and transition against the expected revision before reporting success.

## Proposed roadmap

Only the in-memory Rust SDK and example exist today.

1. **Versioned contract.** Define v1 JSON schemas for machine identity and
   version, state, events, transitions and rejection codes. Keep serialization
   in an adapter. Test round trips and replay with shared fixtures covering
   the job example and a second domain. Avoid exposing Rust debug strings.
2. **Rust distribution.** Validate the API in a second backend. Choose an
   available crates.io name, license and Rust support policy, test the packaged
   crate, then seek release approval before enabling publication.
3. **npm package.** Prototype a small data-driven rules format for backends
   that cannot supply Rust trait implementations. Compare WASM for portable
   imports with Node-API for native integration and platform-specific builds.
   Run the same fixtures from TypeScript before choosing a binding. Publish
   only after release approval.
4. **HTTP API.** Expose preview and apply for registered machines through
   OpenAPI. Require an expected revision and idempotency key for writes.
   Start with one service and one transactional store.
5. **Other SDKs.** Generate clients for languages selected by consumers and
   verify their transition results and typed errors against the v1 fixtures.
6. **UI.** Render a diagram from explicit rule metadata, highlight current
   state, preview an event and show committed history in revision order.
   Keep guard evaluation in the core.
