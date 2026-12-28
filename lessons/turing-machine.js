// Turing, On Computable Numbers (1936), §3, Example I, p. 233.
// Each row scans a blank square, optionally prints, then moves one square right.
(() => {
  const rows = [
    { from: 'b', to: 'c', write: '0' },
    { from: 'c', to: 'e', write: null },
    { from: 'e', to: 'f', write: '1' },
    { from: 'f', to: 'b', write: null },
  ]
  const definition = {
    rules_version: 'v1', machine: 'turing_1936', machine_version: 'v1',
    initial: 'b', states: rows.map(row => row.from),
    rules: rows.map(({ from, to }) => ({ from, event: 'blank', to })),
  }

  function create() {
    let machine = window.createMachine(definition)
    // The head never revisits a square, so the executed rows double as the tape.
    const tape = []
    let output = ''

    // Rewind is a viewer action. Restore the controller without replaying the run
    // or introducing reverse transitions into Turing's table.
    function restore(initial) {
      machine.free()
      machine = window.createMachine({ ...definition, initial })
    }

    return {
      get state() { return machine.state },
      get steps() { return tape.length },
      get output() { return output },
      cell(index) { return tape[index]?.write ?? null },
      step() {
        const from = machine.state
        const row = rows.find(row => row.from === from)
        const result = machine.apply({ type: 'blank' })
        if (result.type !== 'transition' || result.to !== row.to) {
          throw new Error('Unexpected transition in Turing’s table')
        }
        tape.push(row)
        if (row.write !== null) output += row.write
        return row
      },
      back() {
        if (!tape.length) return
        const row = tape.pop()
        restore(row.from)
        if (row.write !== null) output = output.slice(0, -1)
        return row
      },
      reset() {
        restore(definition.initial)
        tape.length = 0
        output = ''
      },
      free() { machine.free() },
    }
  }

  window.Turing = { rows, definition, create }
})()
