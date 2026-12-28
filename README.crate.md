# givtaj-state-machine

Preview a proposed change, apply it in memory, and keep the original event
with the resulting transition. The library uses the Rust standard library
and has no third-party dependencies. It requires Rust 1.85 or newer.

## Try the unpacked crate

From the package directory, run the included example and tests.

```sh
cargo run --offline --example job
cargo test --offline
```

The job stays queued when no worker is available. It then starts, completes
and rejects a late cancellation.

## Use it in another application

From your application directory, run `cargo add --path /path/to/givtaj-state-machine-0.1.0`
with the actual unpacked path. The Rust import is `state_machine`.

```rust
use state_machine::{Rejection, State, apply};

#[derive(Clone, Copy, Debug, PartialEq)]
enum Ticket { Open, Closed }

#[derive(Debug)]
struct Close { resolved: bool }

#[derive(Debug, PartialEq)]
enum Guard { Unresolved }

impl State for Ticket {
    type Event = Close;
    type GuardError = Guard;

    fn next(self, event: &Close) -> Result<Self, Rejection<Guard>> {
        match self {
            Self::Closed => Err(Rejection::InvalidTransition),
            Self::Open if !event.resolved => Err(Rejection::Guard(Guard::Unresolved)),
            Self::Open => Ok(Self::Closed),
        }
    }
}

fn main() {
    let mut ticket = Ticket::Open;
    let reason = apply(&mut ticket, Close { resolved: false }).unwrap_err();
    assert_eq!(reason, Rejection::Guard(Guard::Unresolved));
    assert_eq!(ticket, Ticket::Open);

    let event = Close { resolved: true };
    assert_eq!(ticket.next(&event), Ok(Ticket::Closed));
    let change = apply(&mut ticket, event).unwrap();
    assert_eq!((change.from, change.to), (Ticket::Open, Ticket::Closed));
    assert_eq!(ticket.next(&change.event), Err(Rejection::InvalidTransition));
}
```

Keep `next` deterministic. The application supplies trusted facts, handles
authorization and owns side effects. For a database write, apply to a local
copy and commit the state and transition in one transaction that checks the
expected revision.

Licensed under MIT. See `LICENSE-MIT`.
