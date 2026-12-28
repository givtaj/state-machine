use state_machine::{Rejection, State};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Job {
    Queued,
    Running,
    Completed,
    Cancelled,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Event {
    Start { worker_available: bool },
    Finish,
    Cancel,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Guard {
    NoWorker,
}

impl State for Job {
    type Event = Event;
    type GuardError = Guard;

    fn next(self, event: &Event) -> Result<Self, Rejection<Guard>> {
        match (self, event) {
            (
                Self::Queued,
                Event::Start {
                    worker_available: true,
                },
            ) => Ok(Self::Running),
            (
                Self::Queued,
                Event::Start {
                    worker_available: false,
                },
            ) => Err(Rejection::Guard(Guard::NoWorker)),
            (Self::Running, Event::Finish) => Ok(Self::Completed),
            (Self::Queued | Self::Running, Event::Cancel) => Ok(Self::Cancelled),
            _ => Err(Rejection::InvalidTransition),
        }
    }
}
