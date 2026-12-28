// Keep both runnable examples in sync with the lesson's four rows.
(() => {
  const { rows, definition } = window.Turing
  const states = rows.map(({ from }) => `'${from}'`).join(', ')
  const writes = rows.map(({ from, write }) => `${from}: '${write ?? '·'}'`).join(', ')
  const rules = definition.rules.map(({ from, event, to }) =>
    `{ from: '${from}', event: '${event}', to: '${to}' },`)
  const transitions = rows.map(({ from, to }) => `'${from}' => '${to}',`)
  const digits = rows.filter(row => row.write !== null)
    .map(({ from, write }) => `'${from}' => '${write}',`)

  window.codeExamples = {
    typescript: `// Save as turing.mts beside the local tarball. Use Node 22.20+.
// npm install --offline --ignore-scripts ./givtaj-state-machine-0.1.0.tgz
// node turing.mts
import { createMachine } from '@givtaj/state-machine'

const machine = createMachine({
  rules_version: '${definition.rules_version}',
  machine: '${definition.machine}', machine_version: '${definition.machine_version}',
  initial: '${definition.initial}', states: [${states}],
  rules: [
    ${rules.join('\n    ')}
  ],
})

// A dot marks a square the machine left blank.
const marks = { ${writes} }
let tape = ''
try {
  for (let step = 0; step < 8; step++) {
    // The head moves right every time, so it always scans a fresh blank.
    const from = machine.state
    const result = machine.apply({ type: 'blank' })
    if (result.type !== 'transition') throw new Error('Unexpected stop')
    tape += marks[from]
  }
  console.log('Tape', tape)
  console.log('Digits', tape.replaceAll('·', ''))
  console.log('State', machine.state)
} finally {
  machine.free()
}`,

    rust: `// Save as examples/turing.rs in the local checkout.
// cargo run --offline --example turing
use state_machine::{Rejection, State, apply};
use std::convert::Infallible;

#[derive(Clone, Copy)]
struct Control(char);
struct Blank;

impl State for Control {
    type Event = Blank;
    type GuardError = Infallible;

    fn next(self, _: &Blank) -> Result<Self, Rejection<Infallible>> {
        Ok(Control(match self.0 {
            ${transitions.join('\n            ')}
            _ => return Err(Rejection::InvalidTransition),
        }))
    }
}

fn main() {
    let mut state = Control('${definition.initial}');
    let mut tape = String::new();
    for _ in 0..8 {
        // Moving right always brings a fresh blank under the head.
        let step = apply(&mut state, Blank).unwrap();
        // The old state determines the mark. A dot shows a skipped square.
        tape.push(match step.from.0 {
            ${digits.join('\n            ')}
            _ => '·',
        });
    }
    println!("Tape {tape}");
    println!("Digits {}", tape.replace('·', ""));
    println!("State {}", state.0);
}`,
  }
})()
