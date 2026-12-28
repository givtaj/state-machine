// A lesson program in Emil Post's 1936 model. The row of boxes is separate
// from the controller. Absence from the set means a box is empty.
(() => {
  const definition = {
    rules_version: 'v1', machine: 'post_worker', machine_version: 'v1',
    initial: 'look', states: ['look', 'move', 'mark', 'stop'],
    rules: [
      { from: 'look', event: 'marked', to: 'move' },
      { from: 'look', event: 'empty', to: 'mark' },
      { from: 'move', event: 'right', to: 'look' },
      { from: 'mark', event: 'stamp', to: 'stop' },
    ],
  }

  function create(initial) {
    const start = new Set(initial)
    const boxes = new Set(start)
    let worker = window.createMachine(definition)
    let head = 0
    const history = []
    function restore(state) {
      worker.free()
      worker = window.createMachine({ ...definition, initial: state })
    }
    return {
      get state() { return worker.state },
      get head() { return head },
      get steps() { return history.length },
      marked(i) { return boxes.has(i) },
      step() {
        const from = worker.state
        if (from === 'stop') return
        const event = from === 'look' ? (boxes.has(head) ? 'marked' : 'empty')
          : from === 'move' ? 'right' : 'stamp'
        const result = worker.apply({ type: event })
        if (result.type !== 'transition') throw new Error('Invalid Post instruction')
        history.push(from)
        if (from === 'move') head++
        if (from === 'mark') boxes.add(head)
      },
      back() {
        if (!history.length) return
        const from = history.pop()
        if (from === 'move') head--
        if (from === 'mark') boxes.delete(head)
        restore(from)
      },
      reset() {
        restore(definition.initial)
        head = 0
        boxes.clear()
        for (const i of start) boxes.add(i)
        history.length = 0
      },
      free() { worker.free() },
    }
  }

  window.Post = { create, definition }
})()
