use crate::{document, job};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use state_machine::{Rejection, State, apply};
use std::error::Error;

#[derive(Serialize, Deserialize)]
#[serde(tag = "machine", rename_all = "snake_case")]
pub enum Trace {
    Job(History<job::Job, job::Event, job::Guard>),
    Document(History<document::Document, document::Event, document::Guard>),
}

#[derive(Serialize, Deserialize)]
enum Version {
    #[serde(rename = "v1")]
    V1,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct History<S, E, G> {
    contract_version: Version,
    machine_version: Version,
    initial: S,
    attempts: Vec<Attempt<S, E, G>>,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Attempt<S, E, G> {
    from: S,
    event: E,
    outcome: Outcome<S, G>,
}

#[derive(Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case", deny_unknown_fields)]
enum Outcome<S, G> {
    Transition { to: S },
    Guard { code: G },
    InvalidTransition {},
}

#[derive(Debug, PartialEq)]
pub struct Report {
    pub attempts: usize,
    pub transitions: usize,
    pub final_state: Value,
}

impl Trace {
    pub fn decode(bytes: &[u8]) -> Result<Self, Box<dyn Error>> {
        // Decode the original bytes first so duplicate fields are rejected.
        // Serde also accepts positional arrays for structs and numeric tags for
        // some enums. Only the lossless JSON representation belongs to v1.
        let trace: Self = serde_json::from_slice(bytes)?;
        if serde_json::to_value(&trace)? != serde_json::from_slice::<Value>(bytes)? {
            return Err("non-standard v1 JSON representation".into());
        }
        Ok(trace)
    }

    pub fn replay(self) -> Result<Report, Box<dyn Error>> {
        match self {
            Self::Job(history) => history.replay::<job::model::Job>(),
            Self::Document(history) => history.replay::<document::Document>(),
        }
    }
}

impl<S, E, G> History<S, E, G> {
    fn replay<M>(self) -> Result<Report, Box<dyn Error>>
    where
        M: State + PartialEq,
        M::GuardError: PartialEq,
        S: Copy + Into<M> + Serialize,
        E: Into<M::Event>,
        G: Into<M::GuardError>,
    {
        let mut state = self.initial.into();
        let mut recorded = self.initial;
        let attempts = self.attempts.len();
        let mut transitions = 0;
        for (index, attempt) in self.attempts.into_iter().enumerate() {
            if state != attempt.from.into() {
                return Err(format!("attempts[{index}].from disagrees with current state").into());
            }
            let actual = apply(&mut state, attempt.event.into()).map(|change| change.to);
            let expected = match attempt.outcome {
                Outcome::Transition { to } => {
                    transitions += 1;
                    recorded = to;
                    Ok(to.into())
                }
                Outcome::Guard { code } => Err(Rejection::Guard(code.into())),
                Outcome::InvalidTransition {} => Err(Rejection::InvalidTransition),
            };
            if actual != expected || state != recorded.into() {
                return Err(format!("attempts[{index}].outcome disagrees with the rules").into());
            }
        }
        Ok(Report {
            attempts,
            transitions,
            final_state: serde_json::to_value(recorded)?,
        })
    }
}
