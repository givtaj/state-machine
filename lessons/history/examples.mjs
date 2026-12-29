// Generate both runnable walkthroughs from the actual rules so they cannot
// silently drift away from what visitors are allowed to do in the browser.
export function examples({ definition, demo, outputs }) {
  const { machine, initial, rules } = definition
  const inputs = JSON.stringify(demo)
  const output = (from, event, to) => outputs?.[from]?.[event] ?? outputs?.[to] ?? to
  const rustRows = rules.map(({ from, event, to }) =>
    `        ("${from}", "${event}") => ("${to}", "${output(from, event, to)}"),`).join('\n')
  const compact = JSON.stringify(definition, null, 2).replace(
    /\{\s+"from": "[^"]+",\s+"event": "[^"]+",\s+"to": "[^"]+"\s+\}/g,
    row => row.replace(/\s+/g, ' '))
  return {
    TypeScript: `// Save as ${machine}.mts beside the local package tarball.
// npm install --offline --ignore-scripts ./givtaj-state-machine-0.1.0.tgz
// node ${machine}.mts  (Node 22.20+)
import { createMachine } from '@givtaj/state-machine'

const machine = createMachine(${compact})
${outputs ? 'const outputs = ' + JSON.stringify(outputs, null, 2) + '\n' : ''}
try {
  for (const type of ${inputs} as const) {
    const from = machine.state
    const result = machine.apply({ type })
    if (result.type !== 'transition') throw new Error('Bad input')
    console.log(from, type, '→', result.to${outputs ? typeof outputs[initial] === 'string'
      ? ', outputs[machine.state]' : ', outputs[from][type]' : ''})
  }
} finally {
  machine.free()
}`,
    Rust: `// Save as ${machine}.rs and run with rustc ${machine}.rs && ./${machine}
// Each rule gives the new state and what to show.
fn step(state: &str, input: &str) -> (&'static str, &'static str) {
    match (state, input) {
${rustRows}
        _ => panic!("No such step"),
    }
}

fn main() {
    let mut state = "${initial}";
    for input in ${inputs} {
        let (next, display) = step(state, input);
        println!("{state} {input} → {next} ({display})");
        state = next;
    }
}`,
    Rules: compact,
  }
}
