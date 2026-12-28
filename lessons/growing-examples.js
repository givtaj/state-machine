// Generate both examples from the same five states and ten rows as the animation.
(() => {
  const { rows, definition } = window.Growing
  const symbols = { blank: '·', zero: '0', one: '1', mark: 'x', start: 'ə' }
  const states = definition.states.map(state => `'${state}'`).join(', ')
  const table = rows.map(({ from, to, ops }) => {
    // Each (from, to) pair in Example II corresponds to one row of the printed table.
    const scans = definition.rules.filter(rule => rule.from === from && rule.to === to)
      .map(rule => symbols[rule.event])
    return { from, scans, ops: ops.join(' '), to }
  })
  const tsRows = table.map(({ from, scans, ops, to }) =>
    `['${from}', '${scans.join('')}', '${ops}', '${to}'],`)
  const rustRows = table.map(({ from, scans, ops, to }) =>
    `('${from}', ${scans.map(symbol => `'${symbol}'`).join(' | ')}) => ("${ops}", '${to}'),`)

  window.codeExamples = {
    typescript: `// Save as growing.mts beside the local tarball. Use Node 22.20+.
// npm install --offline --ignore-scripts ./givtaj-state-machine-0.1.0.tgz
// node growing.mts
import { createMachine } from '@givtaj/state-machine'

// State, symbols to match (· means blank), operations, next state.
const rows = [
  ${tsRows.join('\n  ')}
] as const
const events: Record<string, string> = {
  ${Object.entries(symbols).map(([event, symbol]) => `'${symbol}': '${event}'`).join(', ')}
}
const machine = createMachine({
  rules_version: '${definition.rules_version}',
  machine: '${definition.machine}', machine_version: '${definition.machine_version}',
  initial: '${definition.initial}', states: [${states}],
  rules: rows.flatMap(([from, scans, , to]) =>
    [...scans].map(symbol => ({ from, event: events[symbol], to }))),
})

const tape: string[] = []
let head = 0
try {
  for (let step = 0; step < 79; step++) {
    const symbol = tape[head] ?? '·'
    const row = rows.find(([from, scans]) =>
      from === machine.state && scans.includes(symbol))
    if (!row) throw new Error('No matching row')
    const result = machine.apply({ type: events[symbol] })
    if (result.type !== 'transition') throw new Error('Unexpected stop')
    for (const op of row[2].split(' ')) {
      if (op === 'R') head++
      else if (op === 'L') head--
      else if (op === 'E') tape[head] = '·'
      else if (op.startsWith('P')) tape[head] = op[1]
    }
  }
  console.log(tape.filter(s => s === '0' || s === '1').join('')) // 00101101110
} finally {
  machine.free()
}`,

    rust: `// Save as examples/growing.rs in the local checkout.
// cargo run --offline --example growing
use state_machine::{Rejection, State, apply};
use std::convert::Infallible;

#[derive(Clone, Copy)]
struct Control(char);

// Match the current state and symbol (· means blank).
// Return the tape operations and next state.
fn row(state: char, symbol: char) -> Option<(&'static str, char)> {
    Some(match (state, symbol) {
        ${rustRows.join('\n        ')}
        _ => return None,
    })
}

impl State for Control {
    type Event = char;
    type GuardError = Infallible;

    fn next(self, symbol: &char) -> Result<Self, Rejection<Infallible>> {
        let (_, to) = row(self.0, *symbol).ok_or(Rejection::InvalidTransition)?;
        Ok(Control(to))
    }
}

fn main() {
    let mut state = Control('${definition.initial}');
    let mut tape = vec!['·'];
    let mut head = 0;
    for _ in 0..79 {
        let step = apply(&mut state, tape[head]).unwrap();
        let (ops, _) = row(step.from.0, step.event).unwrap();
        for op in ops.split_whitespace() {
            match op {
                "R" => {
                    head += 1;
                    if head == tape.len() { tape.push('·'); }
                }
                "L" => head -= 1,
                "E" => tape[head] = '·',
                print => tape[head] = print.chars().nth(1).unwrap(),
            }
        }
    }
    let digits: String = tape.into_iter().filter(|c| *c == '0' || *c == '1').collect();
    println!("{digits}"); // 00101101110
}`,
  }
})()
