#[path = "../examples/job/model.rs"]
mod model;

use model::{Event::*, Guard, Job::*};
use state_machine::{Rejection, State, Transition, apply};

#[test]
fn preview_matches_commit_and_retains_the_event() {
    let mut job = Queued;
    let event = Start {
        worker_available: true,
    };
    assert_eq!(job.next(&event), Ok(Running));
    assert_eq!(job, Queued);
    assert_eq!(
        apply(&mut job, event),
        Ok(Transition {
            from: Queued,
            event: Start {
                worker_available: true
            },
            to: Running
        })
    );
    assert_eq!(job, Running);
    apply(&mut job, Finish).unwrap();
    assert_eq!(job, Completed);
}

#[test]
fn guard_failure_leaves_job_queued() {
    let mut job = Queued;
    assert_eq!(
        apply(
            &mut job,
            Start {
                worker_available: false
            }
        ),
        Err(Rejection::Guard(Guard::NoWorker))
    );
    assert_eq!(job, Queued);
}

#[test]
fn finish_requires_running() {
    let mut job = Queued;
    assert_eq!(apply(&mut job, Finish), Err(Rejection::InvalidTransition));
    assert_eq!(job, Queued);
}

#[test]
fn cancellation_is_allowed_only_before_a_terminal_state() {
    for mut job in [Queued, Running] {
        apply(&mut job, Cancel).unwrap();
        assert_eq!(job, Cancelled);
    }
    for initial in [Completed, Cancelled] {
        let mut job = initial;
        for event in [
            Start {
                worker_available: true,
            },
            Finish,
            Cancel,
        ] {
            assert_eq!(apply(&mut job, event), Err(Rejection::InvalidTransition));
            assert_eq!(job, initial);
        }
    }
}
