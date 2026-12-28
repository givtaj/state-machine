(() => {
  const $ = id => document.getElementById(id)
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`
  const title = word => word[0].toUpperCase() + word.slice(1)
  const nodes = [...document.querySelectorAll('.node')]
  const paths = [...document.querySelectorAll('[data-path]')]
  const { jobDefinition, jobTrace, createMachine, codeExamples } = window
  const steps = [
    {
      title: 'Can the job start?',
      question: 'The job is <strong>Queued</strong>. A <strong>Start</strong> event asks the printer to begin. What happens if the printer is offline?',
      choices: ['It starts printing', 'It stays queued'], answer: 1,
      result: 'The job stays queued.',
      why: 'Start is allowed from Queued, but it has a condition. The printer must be online first.',
      term: 'Guard', lesson: 'A guard checks a condition before a change can happen.',
    },
    {
      title: 'The printer is online.',
      question: 'The job is still <strong>Queued</strong>. Now the printer is ready. What will the same <strong>Start</strong> event do?',
      choices: ['Move it to Running', 'Leave it queued'], answer: 0,
      result: 'Printing begins.',
      why: 'The guard passed this time. The job followed the Start arrow from Queued to Running.',
      term: 'Transition', lesson: 'A transition is a permitted change from one state to another.',
    },
    {
      title: 'The last page comes out.',
      question: 'The job is <strong>Running</strong>. The printer sends a <strong>Finish</strong> event. Where does the job go?',
      choices: ['Back to Queued', 'On to Completed'], answer: 1,
      result: 'The job is complete.',
      why: 'The Finish event took the job from Running to Completed. There are no outgoing arrows from here.',
      term: 'End state', lesson: 'An end state has no transitions leading out of it.',
    },
    {
      title: 'Can you still cancel?',
      question: 'The job is <strong>Completed</strong>. Someone sends <strong>Cancel</strong> a moment too late. What happens?',
      choices: ['It stays completed', 'It changes to Cancelled'], answer: 0,
      result: 'Too late to cancel.',
      why: 'Cancel only works from Queued or Running. The job is already Completed, so the machine rejects the event.',
      term: 'Invalid transition', lesson: 'Unlike a failed guard, there is no matching arrow to follow.',
    },
  ]
  const stateNotes = {
    queued: 'The file is waiting. Start can move it to Running if the printer is online. Cancel can stop it now.',
    running: 'Printing is in progress. Finish completes the job, and Cancel stops it early.',
    completed: 'All pages have printed. This is an end state. A completed job cannot be cancelled or started again.',
    cancelled: 'The job was stopped before it finished. It has no outgoing transitions. Reset to make a new job.',
  }
  const glossary = {
    'State': 'The current situation of one job. A job can be Queued or Running, but never both at once.',
    'Event': 'A request or signal, such as Start, Finish or Cancel.',
    'Transition': 'An arrow showing how an event can move a job from one state to another.',
    'Guard': 'A condition checked before a transition. In this example the printer must be online to start. The SDK calls that fact worker_available.',
    'Invalid transition': 'An event with no matching arrow from the current state. Sending Finish while Queued is one example.',
    'End state': 'A state with no way out. Completed and Cancelled both end this job.',
    'Preview and apply': 'Preview tells you what would happen without making a change. Apply sends the event and updates the job if allowed.',
  }

  // Each mode owns an independent machine. Switching modes never loses progress.
  const session = () => ({ machine: createMachine(jobDefinition), history: [] })
  let guided = session()
  let sandbox = session()
  let mode = 'guide', step = 0, choice = null, online = false, eventName = 'start'
  const active = () => mode === 'guide' ? guided : sandbox
  const answered = () => guided.history.length > step
  const guidedEvent = () => jobTrace.attempts[step].event
  const freeEvent = () => eventName === 'start' ? { type: 'start', worker_available: online } : { type: eventName }
  const previewText = result => {
    if (result.type === 'guard') return 'The printer is offline. Start needs an online printer.'
    if (result.type === 'invalid_transition') return `There is no ${title(eventName)} arrow from ${title(sandbox.machine.state)}.`
    return `The job will move to <strong>${title(result.to)}</strong>.`
  }
  function apply(run, event) {
    const from = run.machine.state
    const outcome = run.machine.apply(event)
    const attempt = { from, event, outcome }
    run.history.push(attempt)
    return attempt
  }

  function progress() {
    return `<div class="step-head">
        <span class="step-num">Step ${step + 1} of ${steps.length}</span>
        <div>
          <button class="outline square" data-act="prev" title="Previous step" aria-label="Previous step" ${step === 0 ? 'disabled' : ''}>${icon('left')}</button>
          <button class="outline square" data-act="skip" title="Go to next step" aria-label="Go to next step" ${step === steps.length - 1 ? 'disabled' : ''}>${icon('right')}</button>
        </div>
      </div>
      <div class="meter" aria-hidden="true">${steps.map((_, i) => `<i class="${i <= step ? 'filled' : ''}"></i>`).join('')}</div>`
  }

  function guidePanel() {
    const current = steps[step]
    if (answered()) {
      const positive = guided.history[step].outcome.type === 'transition'
      const feedback = choice === null ? (positive ? 'Transition accepted' : step === 0 ? 'Guard blocked' : 'Event rejected')
        : choice === current.answer ? 'You got it right' : 'A different outcome'
      return `${progress()}
        <div class="result-tag ${choice === current.answer || (choice === null && positive) ? '' : 'warn'}">
          ${icon(choice === current.answer || (choice === null && positive) ? 'check' : 'bulb')}${feedback}</div>
        <h2 tabindex="-1">${current.result}</h2><p>${current.why}</p>
        <div class="tip"><strong>${icon('bulb')}${current.term}</strong>${current.lesson}</div>
        <button class="primary" data-act="next">${step === steps.length - 1 ? 'Finish lesson' : 'Next step'} ${icon('arrow')}</button>`
    }
    return `${progress()}
      <h2 tabindex="-1">${current.title}</h2><p>${current.question}</p>
      <div class="choices" role="group" aria-label="Your prediction">
        ${current.choices.map((label, i) => `<button class="choice" data-choice="${i}" aria-pressed="${choice === i}">${label}</button>`).join('')}
      </div>
      <button class="primary" data-act="send">${icon('play')}Send ${title(guidedEvent().type)}</button>`
  }

  function finishPanel() {
    return `<div class="result-tag">${icon('check')}Lesson complete</div>
      <h2 tabindex="-1">One job, two changes.</h2>
      <p>Four events took the file from <strong>Queued</strong> to <strong>Running</strong> to <strong>Completed</strong>. A guard blocked the first Start. The final Cancel had no path.</p>
      <div class="tip"><strong>${icon('pointer')}Try a different ending</strong>In the playground, cancel the job before the last page prints. Can you reach Cancelled two ways?</div>
      <button class="primary" data-act="explore">Try the playground ${icon('arrow')}</button>
      <button class="quiet" data-act="again">${icon('rotate')}Repeat lesson</button>`
  }

  function freePanel() {
    const result = sandbox.machine.preview(freeEvent())
    const last = sandbox.history.at(-1)
    return `<span class="step-num">Playground</span>
      <h2 class="play-title" tabindex="-1">Try your own sequence</h2>
      <p>Choose an event to preview its effect. Send it to test the rule.</p>
      <div class="online">Printer online<button class="toggle" role="switch" aria-label="Printer online" aria-checked="${online}" data-act="online"></button></div>
      <div class="small-label">Event</div>
      <div class="event-options" role="group" aria-label="Event">
        ${['start', 'finish', 'cancel'].map(name => `<button class="outline" aria-pressed="${name === eventName}" data-event="${name}">${title(name)}</button>`).join('')}
      </div>
      <p class="preview"><em>Preview</em> · ${previewText(result)}</p>
      <button class="primary" data-act="send">${icon('play')}Send ${title(eventName)}</button>
      <div class="last">${last ? 'Last event · ' + title(last.event.type) + ' · ' + outcomeLabel(last.outcome) : ''}</div>`
  }

  function outcomeLabel(outcome) {
    if (outcome.type === 'transition') return 'Moved to ' + title(outcome.to)
    return outcome.type === 'guard' ? 'Guard blocked' : 'Invalid transition'
  }

  function updateGraph(attempt) {
    const { machine } = active()
    $('current').textContent = 'Current state is ' + title(machine.state)
    const ready = mode === 'guide' ? step > 0 : online
    $('status').classList.toggle('on', ready)
    $('status').innerHTML = '<i></i>Printer ' + (ready ? 'online' : 'offline')
    for (const node of nodes) {
      const here = machine.state === node.dataset.state
      node.classList.toggle('active', here)
      node.setAttribute('aria-current', String(here))
      node.classList.remove('arrived', 'denied')
      if (attempt && here) {
        node.getBoundingClientRect()
        node.classList.add(attempt.outcome.type === 'transition' ? 'arrived' : 'denied')
      }
    }
    let path
    if (mode === 'play') {
      path = { from: machine.state, event: freeEvent(), outcome: machine.preview(freeEvent()) }
    } else if (answered()) path = guided.history[step]
    for (const edge of paths) {
      const match = path && edge.dataset.path === path.from + '-' + path.event.type
      edge.classList.toggle('lit', Boolean(match && path.outcome.type === 'transition'))
      edge.classList.toggle('block', Boolean(match && path.outcome.type === 'guard'))
    }
  }

  function drawHistory() {
    const entries = active().history
    $('count').textContent = entries.length
    const rows = entries.map(({from, event, outcome}, i) => {
      const moved = outcome.type === 'transition'
      const detail = event.type === 'start' ? (event.worker_available ? 'online' : 'offline') : ''
      return `<li><span class="number">${String(i+1).padStart(2,'0')}</span>
        <span class="log-event"><strong>${title(event.type)}</strong>${detail ? ' · Printer ' + detail : ''}</span>
        <span class="move">${title(from)}${icon('arrow')}<strong>${title(moved ? outcome.to : from)}</strong></span>
        <span class="log-result ${moved ? 'good' : 'held'}">${icon(moved ? 'check' : 'lock')}${moved ? 'Accepted' : outcomeLabel(outcome)}</span></li>`
    })
    $('rows').innerHTML = '<li class="origin"><strong>Queued</strong> · The file entered the print queue.</li>' + rows.join('')
    $('rows').scrollTop = $('rows').scrollHeight
  }

  function render(attempt, focus) {
    $('guide-mode').setAttribute('aria-pressed', mode === 'guide')
    $('free-mode').setAttribute('aria-pressed', mode === 'play')
    $('panel').innerHTML = mode === 'play' ? freePanel() : step === steps.length ? finishPanel() : guidePanel()
    updateGraph(attempt)
    drawHistory()
    if (focus) $('panel').querySelector(focus)?.focus({ preventScroll: true })
    if (attempt) $('message').textContent = title(attempt.event.type) + '. ' + outcomeLabel(attempt.outcome) + '. State is ' + title(active().machine.state)
  }

  function go(index) {
    if (index < 0 || index > steps.length) return
    step = index
    choice = null
    // Navigation reconstructs the prefix through the SDK, including rejections.
    if (guided.history.length !== step) {
      guided.machine.free()
      guided = session()
      for (const attempt of jobTrace.attempts.slice(0, step)) apply(guided, attempt.event)
    }
    render(null, 'h2')
  }
  function reset() {
    if (mode === 'guide') {
      go(0)
    } else {
      sandbox.machine.free()
      sandbox = session()
      eventName = 'start'
      online = false
      render(null, 'h2')
    }
  }
  $('reset').onclick = reset
  $('guide-mode').onclick = () => { mode = 'guide'; render() }
  $('free-mode').onclick = () => { mode = 'play'; render() }
  $('panel').onclick = e => {
    const button = e.target.closest('button')
    if (!button) return
    const { act, choice: option, event } = button.dataset
    if (option !== undefined) {
      choice = Number(option)
      for (const item of document.querySelectorAll('[data-choice]')) item.setAttribute('aria-pressed', item === button)
    } else if (event) {
      eventName = event
      render(null, `[data-event="${event}"]`)
    } else if (act === 'online') {
      online = !online
      render(null, '[data-act=online]')
    } else if (act === 'send') {
      const attempt = apply(active(), mode === 'guide' ? guidedEvent() : freeEvent())
      render(attempt, mode === 'guide' ? 'h2' : '[data-act=send]')
    } else if (act === 'prev') go(step - 1)
    else if (act === 'skip' || act === 'next') go(step + 1)
    else if (act === 'again') reset()
    else if (act === 'explore') {
      mode = 'play'
      reset()
    }
  }

  const { openDialog, showExamples } = window.resources
  $('terms').onclick = () => openDialog('Glossary', '<dl>' +
    Object.entries(glossary).map(([term,text]) => `<dt>${term}</dt><dd>${text}</dd>`).join('') + '</dl>')
  for (const node of nodes) {
    const state = node.dataset.state
    node.onclick = () => openDialog(title(state), `<div class="state-info"><svg viewBox="0 0 120 110" aria-hidden="true"><use href="#${state}-art"/></svg><p class="dialog-text">${stateNotes[state]}</p></div>`)
    node.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); node.onclick() }
    }
  }

  function showCode(first) {
    const trace = { ...jobTrace, attempts: active().history }
    const examples = { TypeScript: codeExamples.typescript, Rust: codeExamples.rust,
      Rules: JSON.stringify(jobDefinition, null, 2), History: JSON.stringify(trace, null, 2) }
    showExamples('The code behind the job', examples, first)
  }

  $('source').onclick = () => showCode('TypeScript')
  $('json').onclick = () => showCode('History')
  render()
})()
