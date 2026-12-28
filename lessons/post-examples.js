(() => {
  const { definition } = window.Post
  window.codeExamples = {
    typescript: `// Save as post.mts beside the local tarball. Use Node 22.20+.
// npm install --offline --ignore-scripts ./givtaj-state-machine-0.1.0.tgz
// node post.mts
import { createMachine } from '@givtaj/state-machine'

const worker = createMachine(${JSON.stringify(definition, null, 2)})
const marks = new Set([0, 1, 2])
let box = 0

try {
  while (worker.state !== 'stop') {
    const from = worker.state
    const event = from === 'look' ? (marks.has(box) ? 'marked' : 'empty')
      : from === 'move' ? 'right' : 'stamp'
    const result = worker.apply({ type: event })
    if (result.type !== 'transition') throw new Error('Invalid instruction')
    if (from === 'move') box++
    if (from === 'mark') marks.add(box)
  }
  console.log([...marks]) // [0, 1, 2, 3]
} finally {
  worker.free()
}`,
    rust: `// Save as examples/post.rs in the local checkout.
// cargo run --offline --example post
use state_machine::{Rejection, State, apply};
use std::collections::BTreeSet;
use std::convert::Infallible;

#[derive(Clone, Copy, PartialEq)]
enum Line { Look, Move, Mark, Stop }

impl State for Line {
    type Event = bool;
    type GuardError = Infallible;

    fn next(self, marked: &bool) -> Result<Self, Rejection<Infallible>> {
        match self {
            Line::Look if *marked => Ok(Line::Move),
            Line::Look => Ok(Line::Mark),
            Line::Move => Ok(Line::Look),
            Line::Mark => Ok(Line::Stop),
            Line::Stop => Err(Rejection::InvalidTransition),
        }
    }
}

fn main() {
    let mut line = Line::Look;
    let mut marks = BTreeSet::from([0, 1, 2]);
    let mut head = 0;
    while line != Line::Stop {
        match apply(&mut line, marks.contains(&head)).unwrap().from {
            Line::Move => head += 1,
            Line::Mark => { marks.insert(head); }
            _ => {}
        }
    }
    println!("{marks:?}"); // {0, 1, 2, 3}
}`,
  }
})()
