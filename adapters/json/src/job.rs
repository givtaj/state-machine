//! Wire names for the existing job example. The example itself needs no Serde.

use serde::{Deserialize, Serialize};

#[path = "../../../examples/job/model.rs"]
pub mod model;

#[derive(Debug, Copy, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Job {
    Queued,
    Running,
    Completed,
    Cancelled,
}

impl From<Job> for model::Job {
    fn from(state: Job) -> Self {
        match state {
            Job::Queued => Self::Queued,
            Job::Running => Self::Running,
            Job::Completed => Self::Completed,
            Job::Cancelled => Self::Cancelled,
        }
    }
}

#[derive(Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case", deny_unknown_fields)]
pub enum Event {
    Start { worker_available: bool },
    Finish {},
    Cancel {},
}

impl From<Event> for model::Event {
    fn from(event: Event) -> Self {
        match event {
            Event::Start { worker_available } => Self::Start { worker_available },
            Event::Finish {} => Self::Finish,
            Event::Cancel {} => Self::Cancel,
        }
    }
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Guard {
    NoWorker,
}

impl From<Guard> for model::Guard {
    fn from(code: Guard) -> Self {
        match code {
            Guard::NoWorker => Self::NoWorker,
        }
    }
}
