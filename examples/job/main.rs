mod model;

use model::{Event, Job};
use state_machine::apply;

fn main() {
    let mut job = Job::Queued;
    for event in [
        Event::Start {
            worker_available: false,
        },
        Event::Start {
            worker_available: true,
        },
        Event::Finish,
        Event::Cancel,
    ] {
        match apply(&mut job, event) {
            Ok(t) => println!("{:?} --{:?}--> {:?}", t.from, t.event, t.to),
            Err(reason) => println!("Rejected {reason:?}, still {job:?}"),
        }
    }
}
