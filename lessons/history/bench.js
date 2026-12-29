// The visitor can take over any demonstration. History keeps the inputs and
// the previous states, so Back never depends on a transition being reversible.
(() => {
  const { definition, names, inputs, demo } = window.instrument
  const { openDialog, showExamples } = window.resources
  const $ = id => document.getElementById(id)
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`
  const strip = (items, active = -1) => `<div class="strip">${items.map((item, i) =>
    `<span${i === active ? ' class="lit"' : ''}>${item}</span>`).join(icon('arrow'))}</div>`
  const grid = (headers, rows, highlight) => `<table><thead><tr>${headers.map(x =>
    `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(([key, ...cells]) =>
    `<tr${key === highlight ? ' aria-current="true"' : ''}><th scope="row">${key}</th>${cells.map(x =>
      `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  function ruleTable(state, spec = window.instrument) {
    const { names, inputs, definition, outputs } = spec
    const stateOutput = typeof outputs?.[definition.initial] === 'string'
    const header = ['Now', ...Object.values(inputs)]
    if (stateOutput) header.push('Lamp')
    const rows = definition.states.map(from => {
      const row = [names[from]]
      for (const event of Object.keys(inputs)) {
        const rule = definition.rules.find(r => r.from === from && r.event === event)
        row.push(rule ? names[rule.to] + (outputs && !stateOutput ? ' / ' + outputs[from][event] : '') : '—')
      }
      if (stateOutput) row.push(outputs[from])
      return row
    })
    return grid(header, rows, names[state])
  }

  // Puzzles replay their own input, leaving the visitor's workbench intact.
  function solve(events, initial = definition.initial, spec = definition) {
    const instance = window.createMachine({ ...spec, initial })
    try {
      for (const type of events) {
        if (instance.apply({ type }).type !== 'transition') throw new Error('Invalid puzzle input')
      }
      return instance.state
    } finally { instance.free() }
  }
  function mount(lesson) {
    const { question, goal, label, art, rules, paper, terms, puzzles } = lesson
    $('question').textContent = question
    $('goal').innerHTML = goal
    $('instrument-name').textContent = label
    $('apparatus').innerHTML = art
    $('rules-name').textContent = rules.title
    $('paper-name').textContent = paper.title
    $('history-notes').innerHTML = `<p>${paper.text}</p>
      <a href="${paper.url}" target="_blank" rel="noreferrer">${paper.link} ${icon('external')}</a>`

    let machine = window.createMachine(definition)
    let timer
    const log = []
    const guided = () => log.length <= demo.length && log.every((entry, i) => entry.event === demo[i])
    const finished = () => guided() && log.length === demo.length
    const playing = () => timer !== undefined
    const control = $('play-run')
    function transport() {
      const replay = finished() || !guided()
      control.innerHTML = playing() ? icon('pause') + 'Pause'
        : replay ? icon('rotate') + 'Replay demo' : icon('play') + 'Play'
      $('step-run').hidden = replay
      $('back-run').disabled = log.length === 0
    }
    function pause() {
      clearTimeout(timer)
      timer = undefined
      transport()
    }
    function show(animate = false) {
      const { state } = machine
      const frame = {
        state, log, last: log.at(-1), animate, done: finished(),
      }
      $('apparatus').dataset.state = state
      document.querySelectorAll('#apparatus [data-input]').forEach(button => {
        button.disabled = machine.preview({ type: button.dataset.input }).type !== 'transition'
        button.toggleAttribute('data-last', button.dataset.input === frame.last?.event)
        if (animate && button.hasAttribute('data-last') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          button.animate([{ transform: 'translateY(3px)' }, { transform: 'none' }], 260)
        }
      })
      const [headline, note, readout] = lesson.paint(frame)
      $('step-label').textContent = !guided() ? 'Your turn' : !log.length ? 'Try it'
        : `Step ${log.length} of ${demo.length}`
      $('story').textContent = headline
      $('explanation').textContent = note
      $('readout').innerHTML = readout
      $('rule-notes').innerHTML = rules.draw(frame)
      transport()
    }
    function advance(event) {
      const from = machine.state
      if (machine.apply({ type: event }).type !== 'transition') return
      log.push({ from, event, to: machine.state })
      if (finished()) pause()
      show(true)
    }
    function jump(initial) {
      machine.free()
      machine = window.createMachine({ ...definition, initial })
      show()
    }
    function reset() {
      pause()
      log.length = 0
      lesson.reset?.()
      jump(definition.initial)
    }
    function send(event) {
      pause()
      advance(event)
    }
    function tick() {
      if (!guided() || finished()) return pause()
      timer = setTimeout(tick, 3200)
      advance(demo[log.length])
    }
    $('restart').onclick = reset
    $('back-run').onclick = () => {
      pause()
      const previous = log.pop()
      if (previous) jump(previous.from)
    }
    $('step-run').onclick = () => {
      if (guided() && !finished()) send(demo[log.length])
    }
    control.onclick = () => {
      if (playing()) return pause()
      if (!guided() || finished()) reset()
      tick()
    }
    $('apparatus').addEventListener('click', event => {
      const input = event.target.closest('[data-input]')
      if (input) send(input.dataset.input)
    })
    window.resources.bindPhotos(pause)
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
    window.addEventListener('pagehide', pause)
    $('terms').onclick = () => {
      pause()
      openDialog('Glossary', '<dl>' + Object.entries(terms).map(([name, text]) =>
        `<dt>${name}</dt><dd>${text}</dd>`).join('') + '</dl>')
    }
    $('source').onclick = () => {
      pause()
      showExamples('The code behind the machine', window.codeExamples)
    }
    for (const id of ['rule-book', 'paper', 'lessons']) {
      $(id).addEventListener('toggle', () => { if ($(id).open) pause() })
    }
    lesson.setup?.({ show, send, pause })
    show()

    const another = $('another')
    const feedback = $('feedback')
    let round = 0
    function ask() {
      const { title, hint, visual, options, correct, why, retry } = puzzles[round]
      another.hidden = true
      $('round').textContent = `Your turn · ${round + 1} of ${puzzles.length}`
      $('puzzle-title').textContent = title
      $('puzzle-hint').textContent = hint
      $('puzzle-art').innerHTML = visual
      feedback.textContent = ''
      const picks = $('picks')
      picks.replaceChildren()
      for (const option of options) {
        const button = document.createElement('button')
        button.innerHTML = option
        button.onclick = () => {
          pause()
          if (!another.hidden) return
          for (const choice of picks.children) choice.removeAttribute('data-result')
          if (option !== correct) {
            button.dataset.result = 'wrong'
            feedback.textContent = typeof retry === 'function' ? retry(option) : retry
            return
          }
          button.dataset.result = 'right'
          button.innerHTML += icon('check')
          for (const choice of picks.children) choice.setAttribute('aria-disabled', 'true')
          feedback.textContent = why
          another.innerHTML = round === puzzles.length - 1 ? icon('rotate') + 'Try again' : 'Next puzzle ' + icon('arrow')
          another.hidden = false
        }
        picks.append(button)
      }
    }
    another.onclick = () => {
      round = (round + 1) % puzzles.length
      ask()
      $('picks').firstElementChild.focus({ preventScroll: true })
    }
    ask()
  }

  window.workshop = { $, mount, solve, icon, strip, grid, ruleTable, names, inputs }
})()
