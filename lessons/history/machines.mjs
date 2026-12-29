// All visual controls, guided runs, puzzles and code examples use these tables.
// A column is an input. An entry is the state reached on that input.
function table(machine, names, inputs, rows, demo, outputs) {
  const states = Object.keys(names)
  const events = Object.keys(inputs)
  const rules = Object.entries(rows).flatMap(([from, row]) =>
    row.map((to, i) => ({ from, event: events[i], to })))
  const definition = { rules_version: 'v1', machine, machine_version: 'v1', initial: states[0], states, rules }
  return { definition, names, inputs, demo, outputs }
}

// Shannon, "Design of an Electric Combination Lock", pp. 55–56.
// Treat the timed chord as one action. Reset represents the separate reset switches.
const combination = ['c', 'b', 'ac', 'd']
const keys = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', ac: 'A+C' }
const progress = ['locked', 'first', 'second', 'third', 'open']
const shannon = table('combination_lock',
  { locked: 'Locked', first: 'First relay', second: 'Second relay', third: 'Third relay', open: 'Open', alarm: 'Alarm' },
  keys,
  Object.fromEntries(combination.map((key, i) =>
    [progress[i], Object.keys(keys).map(input => input === key ? progress[i + 1] : 'alarm')])),
  combination)

// McCulloch and Pitts, assumptions 1–5. Two excitatory inputs, threshold 2.
// Events name the simultaneous input group. States record the next response.
const pulses = ['quiet', 'quiet', 'quiet', 'fire', 'quiet', 'quiet', 'quiet', 'quiet']
const neurons = table('threshold_unit',
  { quiet: 'Quiet', fire: 'Fires' },
  { none: 'None', a: 'A', b: 'B', ab: 'A+B', stop: 'Block', astop: 'A + block', bstop: 'B + block', abstop: 'A+B + block' },
  { quiet: pulses, fire: pulses },
  ['a', 'b', 'ab', 'abstop'])

// A modern notation for the regular event dot, zero or more dashes, dot.
const kleene = table('signal_reader',
  { start: 'Start', middle: 'Inside', match: 'Match', miss: 'Miss' },
  { dot: 'Dot', dash: 'Dash' },
  { start: ['middle', 'miss'], middle: ['match', 'middle'], match: ['miss', 'miss'], miss: ['miss', 'miss'] },
  ['dot', 'dash', 'dash', 'dot'])

// A fully specified special case of row merging. Both call buttons light
// one lamp. Once lit, it stays on until the attendant clears it.
const huffman = table('call_lamp',
  { idle: 'Off', left: 'On via A', right: 'On via B' },
  { a: 'Call A', b: 'Call B', clear: 'Clear' },
  { idle: ['left', 'right', 'idle'], left: ['left', 'left', 'idle'], right: ['right', 'right', 'idle'] },
  ['a', 'b', 'clear', 'b', 'clear'])
const reduced = table('shared_lamp',
  { idle: 'Off', on: 'On' }, huffman.inputs,
  { idle: ['on', 'on', 'idle'], on: ['on', 'on', 'idle'] },
  huffman.demo)

// Mealy outputs label transitions. Both a refund and a ticket end at zero.
const mealy = table('ticket_dispenser',
  { empty: '0 saved', paid: '1 saved' },
  { coin: 'Coin', cancel: 'Cancel' },
  { empty: ['paid', 'empty'], paid: ['empty', 'empty'] },
  ['coin', 'coin', 'coin', 'cancel'],
  { empty: { coin: 'Nothing', cancel: 'Nothing' }, paid: { coin: 'Ticket', cancel: 'Refund' } })

// Moore's Machine A. Its output is 1 only in q4.
const digits = { zero: '0', one: '1' }
const moore = table('machine_a',
  { q1: 'Q1', q2: 'Q2', q3: 'Q3', q4: 'Q4' }, digits,
  { q1: ['q4', 'q3'], q2: ['q1', 'q3'], q3: ['q4', 'q4'], q4: ['q2', 'q2'] },
  ['zero', 'one', 'one', 'one'],
  { q1: 'Off', q2: 'Off', q3: 'Off', q4: 'On' })

// Rabin & Scott, §5. Follow several paths with one ordinary machine whose
// states are the reachable subsets. A scans, B just saw 1, C took one more step.
const paths = {
  a: { zero: ['a'], one: ['a', 'b'] },
  b: { zero: ['c'], one: ['c'] },
  c: { zero: [], one: [] },
}
const subsets = ['a', 'ab', 'ac', 'abc']
const advance = (set, event) =>
  [...new Set([...set].flatMap(s => paths[s][event]))].sort().join('')
const branches = table('second_to_last',
  Object.fromEntries(subsets.map(s => [s, [...s].join(' + ').toUpperCase()])), digits,
  Object.fromEntries(subsets.map(s => [s, Object.keys(digits).map(event => advance(s, event))])),
  ['one', 'one', 'zero', 'zero', 'one', 'zero'])

export const machines = { shannon, neurons, kleene, huffman, mealy, moore, 'rabin-scott': branches }
export { reduced, paths }
