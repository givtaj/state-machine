// Turing, On Computable Numbers (1936), §3, Example II, p. 234.
// One step runs a whole table row. Only the 0s and 1s belong to the output.
(() => {
  const rows = [
    { from: 'b', read: 'blank', ops: ['Pə', 'R', 'Pə', 'R', 'P0', 'R', 'R', 'P0', 'L', 'L'], to: 'o' },
    { from: 'o', read: '1', ops: ['R', 'Px', 'L', 'L', 'L'], to: 'o' },
    { from: 'o', read: '0', ops: [], to: 'q' },
    { from: 'q', read: '0 or 1', ops: ['R', 'R'], to: 'q' },
    { from: 'q', read: 'blank', ops: ['P1', 'L'], to: 'p' },
    { from: 'p', read: 'x', ops: ['E', 'R'], to: 'q' },
    { from: 'p', read: 'ə', ops: ['R'], to: 'f' },
    { from: 'p', read: 'blank', ops: ['L', 'L'], to: 'p' },
    { from: 'f', read: 'any nonblank', ops: ['R', 'R'], to: 'f' },
    { from: 'f', read: 'blank', ops: ['P0', 'L', 'L'], to: 'o' },
  ]
  const events = new Map([[null, 'blank'], ['0', 'zero'], ['1', 'one'], ['x', 'mark'], ['ə', 'start']])
  const groups = { blank: [null], '0 or 1': ['0', '1'], 'any nonblank': ['0', '1', 'x', 'ə'] }
  const symbols = row => groups[row.read] ?? [row.read]
  const definition = {
    rules_version: 'v1', machine: 'turing_1936_ii', machine_version: 'v1',
    initial: 'b', states: [...new Set(rows.map(row => row.from))],
    rules: rows.flatMap(row => symbols(row).map(symbol =>
      ({ from: row.from, event: events.get(symbol), to: row.to }))),
  }

  function create() {
    let machine = window.createMachine(definition)
    const tape = new Map()
    const history = []
    let head = 0
    let output = ''
    const cell = index => tape.get(index) ?? null
    function write(index, symbol) {
      if (symbol === null) tape.delete(index)
      else tape.set(index, symbol)
    }
    function next() {
      const state = machine.state
      return rows.find(row => row.from === state && symbols(row).includes(cell(head)))
    }
    function restore(initial) {
      machine.free()
      machine = window.createMachine({ ...definition, initial })
    }

    return {
      get state() { return machine.state },
      get steps() { return history.length },
      get head() { return head },
      get output() { return output },
      get next() { return next() },
      cell,
      step() {
        const row = next()
        const result = machine.apply({ type: events.get(cell(head)) })
        if (!row || result.type !== 'transition' || result.to !== row.to) {
          throw new Error('Unexpected transition in Turing’s second table')
        }
        // Keep only changed squares so a long scan can rewind without copying the tape.
        const changes = []
        history.push({ row, head, length: output.length, changes })
        for (const op of row.ops) {
          if (op === 'R') head++
          else if (op === 'L') head--
          else {
            const symbol = op === 'E' ? null : op[1]
            changes.push([head, cell(head)])
            write(head, symbol)
            if (symbol === '0' || symbol === '1') output += symbol
          }
        }
        return row
      },
      back() {
        const previous = history.pop()
        if (!previous) return
        restore(previous.row.from)
        head = previous.head
        output = output.slice(0, previous.length)
        for (const [index, symbol] of previous.changes.reverse()) write(index, symbol)
        return previous.row
      },
      reset() {
        restore(definition.initial)
        history.length = 0
        tape.clear()
        head = 0
        output = ''
      },
      free() { machine.free() },
    }
  }

  window.Growing = { rows, definition, create }
})()
