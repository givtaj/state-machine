// Render the same rules and ordered inputs that power the lesson.
(() => {
  const { rules_version, machine, machine_version, initial, states, rules } = window.jobDefinition
  const literal = value => JSON.stringify(value)
    .replace(/"([a-z_]+)":/g, '$1: ')
    .replaceAll(',', ', ')
    .replaceAll('{', '{ ')
    .replaceAll('}', ' }')
  const ruleLines = rules.map(rule => literal(rule).replace(', guard:', ',\n      guard:'))
  const eventLines = window.jobTrace.attempts.map(({ event }) => literal(event))

  window.codeExamples = {
    typescript: `// Save as job.mts beside the local tarball. Use Node 22.20+.
// npm install --offline ./givtaj-state-machine-0.1.0.tgz
// node job.mts
import { createMachine } from '@givtaj/state-machine'

const job = createMachine({
  rules_version: "${rules_version}",
  machine: "${machine}", machine_version: "${machine_version}",
  initial: "${initial}",
  states: ${literal(states)},
  rules: [
    ${ruleLines.join(',\n    ')},
  ],
})

const events = [
  ${eventLines.join(',\n  ')},
] as const

try {
  for (const event of events) {
    console.log('Preview', job.preview(event), job.state)
    console.log('Apply', job.apply(event), job.state)
  }
} finally {
  job.free()
}`,

    rust: `// Save as examples/lesson.rs in the local checkout.
// cargo run --offline --example lesson
use state_machine::{Rejection, State, apply};
use Event::*;
use Job::*;

#[derive(Debug, Clone, Copy)]
enum Job { Queued, Running, Completed, Cancelled }
enum Event { Start { worker_available: bool }, Finish, Cancel }

impl State for Job {
    type Event = Event;
    type GuardError = &'static str;

    fn next(self, event: &Event) -> Result<Self, Rejection<&'static str>> {
        match (self, event) {
            (Queued, Start { worker_available: true }) => Ok(Running),
            (Queued, Start { worker_available: false }) =>
                Err(Rejection::Guard("no_worker")),
            (Running, Finish) => Ok(Completed),
            (Queued | Running, Cancel) => Ok(Cancelled),
            _ => Err(Rejection::InvalidTransition),
        }
    }
}

fn main() {
    let mut job = Queued;
    for event in [
        Start { worker_available: false },
        Start { worker_available: true },
        Finish,
        Cancel,
    ] {
        println!("Preview {:?} {job:?}", job.next(&event));
        let result = apply(&mut job, event).map(|t| t.to);
        println!("Apply {result:?} {job:?}");
    }
}`,
  }
})()
