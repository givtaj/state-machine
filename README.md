# State Machine

[**State Machine Museum**](https://givtaj.github.io/state-machine/) · [Start Lesson 1](https://givtaj.github.io/state-machine/01-turing.html) · [Turing’s proof](https://givtaj.github.io/state-machine/01-turing.html#proof) · [Rust SDK](#rust-sdk)

[![The State Machine Museum entrance with a working paper machine and ten illustrated exhibits.](docs/screenshots/museum.png)](https://givtaj.github.io/state-machine/)

## State Machine Museum, 1936–1959

Try **One step** at the [museum entrance](https://givtaj.github.io/state-machine/)
to move Turing’s pencil. Choose an illustrated exhibit to use its machine,
or select a name to meet the people behind it. Each of the ten lessons
has its own period-inspired design. **People & history** opens a short
story with the original work, image credits and the design reference.
**Exhibits → All exhibits** returns to the collection.

**[01 · Turing’s paper machine](https://givtaj.github.io/state-machine/01-turing.html)**

Finish the pattern `0 1 0 ?`, then watch a pencil follow four rules. Explore
[why Turing chose this problem](https://givtaj.github.io/state-machine/01-turing.html#why),
try the [14-step proof](https://givtaj.github.io/state-machine/01-turing.html#proof)
and [test a prediction](https://givtaj.github.io/state-machine/01-turing.html#limits).

Can a machine predict what every other machine will do? Try both answers when the copier finds itself on the list.

[![Step 5 of Turing’s proof. A copier reads its own instructions and asks you to predict whether it will keep writing.](docs/screenshots/turing.png)](https://givtaj.github.io/state-machine/01-turing.html#proof)

| [02 · Turing’s second machine](https://givtaj.github.io/state-machine/02-growing.html) | [03 · Emil Post’s worker](https://givtaj.github.io/state-machine/03-post.html) |
| --- | --- |
| [![The pencil erases a temporary mark and adds a digit.](docs/screenshots/growing.png)](https://givtaj.github.io/state-machine/02-growing.html#memory) | [![Post’s worker inspects a row of boxes with three marks.](docs/screenshots/post.png)](https://givtaj.github.io/state-machine/03-post.html) |
| Watch the pencil turn two ones into three. Run [Turing’s ten rules](https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf#page=5) from blank paper. | Add one without counting. Move the stamp one box at a time and predict where it will stop. |

The first two lessons follow Examples I and II in [Turing’s 1936 paper](https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf#page=4).
The third uses a program written for this course to demonstrate [Post’s independent model](https://www.wolframscience.com/prizes/tm23/images/Post.pdf#page=2).

| [Try Shannon’s lock](https://givtaj.github.io/state-machine/04-shannon.html) | [Follow several paths at once](https://givtaj.github.io/state-machine/10-rabin-scott.html) |
| --- | --- |
| [![Three relays lit on the electric lock before the final key is pressed.](docs/screenshots/shannon.png)](https://givtaj.github.io/state-machine/04-shannon.html) | [![Three active paths after reading two ones.](docs/screenshots/rabin-scott.png)](https://givtaj.github.io/state-machine/10-rabin-scott.html) |

| Year | Lesson | Try it |
| --- | --- | --- |
| 1937 | [04 · Shannon’s combination lock](https://givtaj.github.io/state-machine/04-shannon.html) | Press the right keys together to slide the bolt open. |
| 1943 | [05 · McCulloch and Pitts’ neuron](https://givtaj.github.io/state-machine/05-neurons.html) | Send two signals separately, then together. |
| 1951 | [06 · Kleene’s patterns](https://givtaj.github.io/state-machine/06-kleene.html) | Check a strip of dots and dashes without counting. |
| 1954 | [07 · Huffman’s flow table](https://givtaj.github.io/state-machine/07-huffman.html) | Merge two rows and see if the call lamp still works. |
| 1955 | [08 · The Mealy machine](https://givtaj.github.io/state-machine/08-mealy.html) | Get a ticket or a refund from the same starting balance. |
| 1956 | [09 · Moore’s mystery box](https://givtaj.github.io/state-machine/09-moore.html) | Use the lamp to infer where the needle started. |
| 1959 | [10 · Rabin and Scott’s paths](https://givtaj.github.io/state-machine/10-rabin-scott.html) | Track several possible states as a message arrives. |

The dates follow the works used in the lessons, including Shannon’s signed
manuscript and Kleene’s research memorandum. Each history panel links to the
source and identifies the teaching examples we designed for the course.

Select a photo to see the full image, its source and how it relates to the
lesson. All ten galleries work offline. Lessons 7–9 also link to earlier
portraits in museum and yearbook collections.
**View code** shows the TypeScript and Rust examples alongside the rules.

### Run the lessons offline

With [the build tools](#build-and-verify-from-source) installed, run these
commands at the repository root.

```sh
npm ci --prefix npm --ignore-scripts --no-audit
node lessons/build.mjs
node --test lessons/*.test.mjs
```

Open `lessons/dist/index.html` to visit the museum. Each page embeds its WebAssembly engine, artwork,
[photographs](lessons/photos/README.md) and fonts. Keep the HTML files together
so the **Exhibits** menu works.
[GitHub Actions](.github/workflows/pages.yml) builds and tests the same pages
on each push to `main` and deploys only `lessons/dist` to GitHub Pages.

## Rust SDK

Embed business rules with the dependency-free Rust library
`givtaj-state-machine`. Import it as `state_machine`. See the
[standalone Rust example](README.crate.md) or [Node.js bindings](npm/README.md).
The source is public. Publishing to crates.io and npm is disabled.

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

## Use the local npm package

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
   has a SQLite consumer and a repeatable verification procedure. Registry publishing is disabled.
3. **npm package.** The [local Node package](#use-the-local-npm-package)
   runs data-driven rules through WASM. TypeScript tests cover both WASM and
   Node-API. The npm manifest keeps registry publishing disabled.
4. **HTTP API.** Expose preview and apply for registered machines through
   OpenAPI. Require an expected revision and idempotency key for writes.
   Start with one service and one transactional store.
5. **Other SDKs.** Generate clients for languages selected by consumers and
   verify their transition results and typed errors against the v1 fixtures.
6. **UI.** Render a diagram from explicit rule metadata, highlight current
   state, preview an event and show committed history in revision order.
   Keep guard evaluation in the core.

## License and credits

The original code, lessons and illustrations are available under the
[MIT license](LICENSE-MIT), including the Rust SDK and Node.js wrapper.
The [photographs](lessons/photos/README.md), [fonts](lessons/fonts/README.md)
and [bundled third-party software](THIRD_PARTY_NOTICES.txt) have separate notices.
