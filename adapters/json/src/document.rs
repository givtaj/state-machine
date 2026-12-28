use serde::{Deserialize, Serialize};
use state_machine::{Rejection, State};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Document {
    Draft,
    InReview,
    Published,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case", deny_unknown_fields)]
pub enum Event {
    Submit {},
    RequestChanges {},
    Approve { independent_reviewer: bool },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Guard {
    SelfApproval,
}

impl State for Document {
    type Event = Event;
    type GuardError = Guard;

    fn next(self, event: &Event) -> Result<Self, Rejection<Guard>> {
        match (self, event) {
            (Self::Draft, Event::Submit {}) => Ok(Self::InReview),
            (Self::InReview, Event::RequestChanges {}) => Ok(Self::Draft),
            (
                Self::InReview,
                Event::Approve {
                    independent_reviewer,
                },
            ) => {
                if *independent_reviewer {
                    Ok(Self::Published)
                } else {
                    Err(Rejection::Guard(Guard::SelfApproval))
                }
            }
            _ => Err(Rejection::InvalidTransition),
        }
    }
}
