# State machine

A dependency-free Rust SDK for embedding business rules in an application.
The package is `givtaj-state-machine` and the Rust import is `state_machine`.
Publication is disabled. See the [standalone example](README.crate.md) for a
complete application that uses the SDK. Node.js users can start with the
[private npm package](npm/README.md).

## Interactive lessons

Start with [Lesson 01 · Turing’s paper machine](lessons/dist/01-turing.html).
Pick the missing number in `0 1 0 ?`. Choose **Watch the pencil** or
**One step at a time** to see how four moves copy your pattern.
The pencil pauses after the first pair. Choose **Do it again** to see
the same four moves make the next pair. **Back** undoes a move.

Open **See the four rules** to compare the highlighted instruction with
[the original table from 1936, §3, Example I, p. 233](https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf#page=4).
The Rust SDK controls the four states. The lesson tracks the tape and pencil
position separately. Both [photographs and their credits](lessons/photos/README.md)
are included offline.

In [the story behind the pencil](lessons/dist/01-turing.html#why),
compare two pencils that both start with four 1s. **Reveal both rules**
shows how asking whether a 0 will ever appear connects the example to
Turing’s question about the limits of mechanical reasoning.

[Walk through Turing’s proof](lessons/dist/01-turing.html#proof) in 14
illustrated steps. Pick a strip to test, then follow each digit through
the copier. Try both predictions at step 5. At step 11, switch between
**Two zeros** and **Endless zeros** to see when the helper writes.
Use **Replay step** to watch the movement again or **Explain this step**
for more detail. Each part links to the relevant page of Turing’s paper.

[Try the two closing experiments](lessons/dist/01-turing.html#limits).
Skip ahead a million digits, then reveal the next one. Try both predictions
on the second pencil to see why each fails.

In [Lesson 02 · Turing’s second machine](lessons/dist/02-growing.html),
fill the gap in the sequence. Watch the pencil use temporary marks to turn
two ones into three. Run [the original ten rules](https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf#page=5)
from blank paper, or jump straight to a group of ones.

In [Lesson 03 · Emil Post’s worker](lessons/dist/03-post.html), change
the number of marks. Follow the stamp one box at a time and predict
where it will stop. The exercise demonstrates Post’s model with a program
written for this lesson.

The lesson numbers follow the two examples in [Turing’s paper](https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf#page=1)
(received 28 May 1936), then [Post’s independent formulation](https://www.wolframscience.com/prizes/tm23/images/Post.pdf#page=2)
(received 7 October 1936).

The [print queue practice lab](lessons/dist/print-queue.html) introduces
events and guards. Try starting a print job with the printer offline, then
online. Use the playground to cancel it. **View code** on each page shows
the TypeScript and Rust examples alongside the rules.

To build the course from a fresh checkout, use the same toolchain as the
[npm build](#build-and-verify-from-source).

```sh
npm ci --prefix npm --ignore-scripts --no-audit
node lessons/build.mjs
node --test lessons/*.test.mjs
```

Open `lessons/dist/index.html` in a browser. Each lesson embeds the Rust
WebAssembly engine, browser bindings, rules, artwork and font. All run
offline. Keep the HTML files together for the **Lessons** menu.

In the practice lab the printer stands in for the worker in the [job fixture](contracts/v1/fixtures/job.json).
Select **View JSON** and **Save JSON**. To verify the exported history against
the original Rust job model, run this from the repository root.

```sh
cargo run --locked -p state-machine-json -- "$HOME/Downloads/job-trace.json"
```

## Run the job example

```sh
cargo run --example job
cargo test
```

A queued job rejects a start when no worker is available. A second start
succeeds, the job finishes, and a late cancellation leaves it completed.
See the [rules](examples/job/model.rs) and [console adapter](examples/job/main.rs).

## Replay a JSON trace

From the repository root, verify both example histories against the Rust rules.

```sh
cargo run -p state-machine-json -- contracts/v1/fixtures/job.json contracts/v1/fixtures/document.json
cargo test --workspace
```

| Trace | Transitions | Rejections | Final state |
| --- | ---: | ---: | --- |
| [Job](contracts/v1/fixtures/job.json) | 2 | 2 | `completed` |
| [Document review](contracts/v1/fixtures/document.json) | 4 | 2 | `published` |

The [v1 JSON Schema](contracts/v1/trace.schema.json) defines the format.
`contract_version` selects the format. The pair `machine` and `machine_version`
selects the rules. Both versions are currently `"v1"`.

A trace starts at `initial` and records attempts in order. Each attempt includes
the state before the event, any facts the rules need, and the expected outcome.
For example, the first job attempt records why the job stayed queued.

```json
{
  "from": "queued",
  "event": { "type": "start", "worker_available": false },
  "outcome": { "type": "guard", "code": "no_worker" }
}
```

Only a `transition` changes the state. Its `to` field names the destination.
A `guard` carries a reason code.
An `invalid_transition` means the event is unavailable in that state. Neither
rejection changes state. An empty trace leaves the initial state unchanged.

The [Rust adapter](adapters/json/src/trace.rs) checks the JSON representation,
then calls `apply` for each event. It exits with an error at the first discrepancy.
For example, changing the job's `finish` destination to `cancelled` is valid
JSON for the schema, but replay reports a mismatch at `attempts[2].outcome`.
Replay checks consistency using the supplied facts. It cannot verify that a
worker was actually available or that a reviewer was independent.

The adapter is a separate workspace package. Serde stays out of the SDK,
and only the adapter tests use the JSON Schema validator.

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

## Test a database-backed workflow

The [SQLite library desk](backends/sqlite/src/lib.rs) uses the SDK as a
separate Cargo dependency. One reader reserves a book, and only that reader
can collect it. Two desks can preview the same revision, but only the first
write succeeds. If the history insert fails or writes zero rows, SQLite
rolls back the book update too.

```sh
cargo test --locked -p library-sqlite
```

The [tests](backends/sqlite/src/tests.rs) use synthetic data and temporary
databases. They check a read-only preview, rejection without writes,
competing reservations and state recovery after closing the connection.

## Verify the Rust package

The SDK candidate uses the [MIT license](LICENSE-MIT) and Rust edition 2024.
The minimum supported compiler for the 0.1 series is Rust 1.85.0. Test the
unpacked SDK with that compiler and current stable before release. The JSON
adapter and SQLite backend are development consumers tested on stable.
Neither ships in the SDK.

With Python 3, Rustup, the stable and 1.85.0 toolchains and a C compiler
for bundled SQLite, run the following from the repository root.

```sh
cargo test --workspace --locked
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo fmt --all --check
python3 scripts/check-package.py
```

The workspace test populates Cargo's dependency cache. The [package
check](scripts/check-package.py) runs offline. It verifies the archive
contents against source files, runs the packaged tests and example, builds
the docs and runs the README in a fresh application for each compiler. It
then tests the SQLite consumer against the unpacked SDK. The archive,
verification report and consumer lockfile go in
`target/distribution/<archive SHA-256>/`.

Local candidates may include uncommitted changes. The report records the
base revision, working tree status and input hashes. Before publication,
confirm the registry name again and get explicit release approval. Keep
`publish = false` until then. Rebuild and verify any changed release artifact.

## Use the private npm package

The [Node.js example](npm/README.md) defines a machine in data and uses
`createMachine`, `preview`, `apply` and `free`. The [Rust rules engine](npm/engine/src/lib.rs)
validates the definition once and calls the same SDK as the SQLite backend.
See the definitions for [job execution](npm/rules/job.json) and
[document review](npm/rules/document.json).

The package ships WebAssembly. Both bindings matched all ten recorded
attempts in the [v1 fixtures](contracts/v1/fixtures) on Node 22.20 and 24.22.
On Apple Silicon macOS the WASM binary and loader totaled 109,536 bytes.
The Node-API binary alone was 487,360 bytes and needs a build for each target.
Timings were close in the [local comparison](npm/scripts/compare.mjs).
We chose WASM for its smaller size and single Node artifact. The native
binding remains available for development. Browser use is outside this test.

### Build and verify from source

Use Node 22.20 or 24.22, npm, stable Rust, the `wasm32-unknown-unknown`
target, and `wasm-bindgen-cli` 0.2.125. The CLI must match the pinned Rust
crate. The npm bindings use a separate Cargo workspace and lockfile.

```sh
cd npm
npm ci --ignore-scripts --no-audit
cargo test --locked --workspace
npm test
npm run compare
npm run check:package
```

`npm test` builds both bindings, typechecks their declarations and tests
the compiled modules against the same events and expected outcomes.
The comparison reports the median of nine warm runs of 10,000 calls to
`apply` on a document review cycle. It excludes machine creation and I/O.

The package check builds a private tarball, verifies the file list and
installs it offline with an empty npm cache and install scripts disabled.
It then runs the packaged example in JavaScript and TypeScript. Find the
tarball and per-runtime reports under `npm/target/package/`. The npm
manifest sets `private: true`, and the Rust crates disable publication.

## Proposed roadmap

1. **Versioned contract.** The [v1 trace format](#replay-a-json-trace) includes
   round-trip and replay tests for jobs and document review.
2. **Rust distribution.** The [local package candidate](#verify-the-rust-package)
   has a SQLite consumer and a repeatable verification procedure. It stays private.
3. **npm package.** The [private Node package](#use-the-private-npm-package)
   runs data-driven rules through WASM. TypeScript tests cover both WASM and
   Node-API. Public distribution requires separate approval.
4. **HTTP API.** Expose preview and apply for registered machines through
   OpenAPI. Require an expected revision and idempotency key for writes.
   Start with one service and one transactional store.
5. **Other SDKs.** Generate clients for languages selected by consumers and
   verify their transition results and typed errors against the v1 fixtures.
6. **UI.** Render a diagram from explicit rule metadata, highlight current
   state, preview an event and show committed history in revision order.
   Keep guard evaluation in the core.
