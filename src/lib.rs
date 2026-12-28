//! Typed transitions with a separate decision and commit step.
//!
//! Implement [State] on a small enum. Put any inputs needed by guards in
//! the event so decisions can be replayed without access to external services.
//!
//! ```
//! use state_machine::{State, Rejection, apply};
//! #[derive(Clone, Copy, Debug, PartialEq)]
//! enum Door { Open, Closed }
//! enum Action { Open }
//! impl State for Door {
//!     type Event = Action;
//!     type GuardError = std::convert::Infallible;
//!     fn next(self, event: &Action) -> Result<Self, Rejection<Self::GuardError>> {
//!         match (self, event) {
//!             (Door::Closed, Action::Open) => Ok(Door::Open),
//!             _ => Err(Rejection::InvalidTransition),
//!         }
//!     }
//! }
//! let mut door = Door::Closed;
//! let change = apply(&mut door, Action::Open).unwrap();
//! assert_eq!(change.from, Door::Closed);
//! assert_eq!(door, Door::Open);
//! ```

use std::fmt;

/// Rules for a compact state value. Keep I/O and side effects in the caller.
pub trait State: Copy {
    type Event;
    type GuardError;

    /// Decide without committing. Equal inputs should always give equal results.
    fn next(self, event: &Self::Event) -> Result<Self, Rejection<Self::GuardError>>;
}

/// A disallowed event or an allowed event whose precondition failed.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Rejection<G> {
    InvalidTransition,
    Guard(G),
}

impl<G: fmt::Display> fmt::Display for Rejection<G> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidTransition => f.write_str("invalid transition"),
            Self::Guard(reason) => write!(f, "guard rejected event: {reason}"),
        }
    }
}

impl<G: fmt::Debug + fmt::Display> std::error::Error for Rejection<G> {}

/// A successful change with the original event, ready for an adapter to record.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Transition<S, E> {
    pub from: S,
    pub event: E,
    pub to: S,
}

/// Commit one decision in memory. On rejection the state is unchanged.
pub fn apply<S: State>(
    state: &mut S,
    event: S::Event,
) -> Result<Transition<S, S::Event>, Rejection<S::GuardError>> {
    let from = *state;
    let to = from.next(&event)?;
    *state = to;
    Ok(Transition { from, event, to })
}
