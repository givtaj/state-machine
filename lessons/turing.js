(() => {
  const $ = id => document.getElementById(id)
  const { rows, definition, create } = window.Turing
  const { openDialog, showExamples } = window.resources
  const run = create()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const activity = document.querySelector('.activity')
  const transport = document.querySelector('.transport')
  const button = $('main-action')
  const pointer = $('pencil-tip')
  const count = rows.length * 2
  const cells = Array.from({ length: count }, () => $('strip').appendChild(document.createElement('div')))
  const moves = rows.map(({ from, to, write }, index) => {
    const item = $('moves').appendChild(document.createElement('li'))
    item.textContent = write === null ? 'Skip' : 'Write ' + write
    const row = $('rules').insertRow()
    row.innerHTML = `<th scope="row">${index + 1}</th><td>${from}</td><td>${item.textContent}, move right</td><td>${to}</td>`
    return { item, row }
  })
  const captions = [
    { action: 'Write a 0.', result: 'It wrote a 0.', body: 'After writing, the pencil moves one box to the right. The yellow box shows where it is.' },
    { action: 'Leave a space.', result: 'It left a space.', body: 'The pencil skips a box. Alan left this space for notes.' },
    { action: 'Write a 1.', result: 'It wrote a 1.', body: 'The 1 goes here, one empty box away from the 0.' },
    { action: 'Skip a box again.', result: 'It left a space.', body: 'The pencil skips the box after the 1. Then it’s time for a 0 again.' },
  ]
  let scene = 'guess'
  let playing = false
  let timer, motion
  const rate = () => Number($('speed').value)

  function message(label, title, body) {
    $('chapter').textContent = label
    $('prompt').textContent = title
    $('explain').innerHTML = body
  }

  function describeMove(part, finished) {
    const { action, result, body } = captions[part]
    message(`Move ${part + 1} of 4`, finished ? result : action, body)
  }

  // The paths drive both the ink and the position of the pencil tip.
  const strokes = {
    '0': 'M53 21 C34 17 26 44 31 65 C34 81 49 86 60 76 C74 64 74 28 56 21 Q51 18 46 21',
    '1': 'M36 37 Q44 33 53 20 L51 79',
  }
  function mark(cell, digit) {
    cell.innerHTML = `<svg viewBox="0 0 100 100"><path d="${strokes[digit]}" pathLength="1"/></svg>`
  }

  // These two examples share a prefix. They never advance the lesson's machine.
  const samples = [...document.querySelectorAll('.sample')].map(sample => {
    const tape = sample.querySelector('.sample-tape')
    const boxes = Array.from({ length: 9 }, () => tape.appendChild(document.createElement('div')))
    for (let j = 0; j < 8; j += 2) mark(boxes[j], '1')
    return { tape, last: boxes[8], rule: sample.querySelector('p') }
  })
  function showComparison(revealed) {
    for (const { tape, last, rule } of samples) {
      const digit = tape.dataset.next
      if (revealed) mark(last, digit)
      else last.textContent = '?'
      tape.setAttribute('aria-label', 'Four ones, then ' + (revealed ? digit : 'a question mark'))
      rule.hidden = !revealed
    }
    $('reveal').setAttribute('aria-expanded', revealed)
    $('reveal').textContent = revealed ? 'Hide both rules' : 'Reveal both rules'
  }
  $('reveal').onclick = () => showComparison($('reveal').getAttribute('aria-expanded') === 'false')
  showComparison(false)

  function sheet(numbers, pen) {
    cells.forEach((cell, i) => {
      cell.replaceChildren()
      cell.className = ''
      if (numbers[i] === '?') {
        cell.className = 'question'
        cell.textContent = '?'
      } else if (numbers[i] != null) mark(cell, numbers[i])
      if (pen === i) cell.classList.add('under')
    })
    pointer.hidden = pen == null
    if (!pointer.hidden) {
      pointer.style.left = (pen + 0.5) * 100 / count + '%'
      pointer.classList.toggle('flip', pen >= count - 2)
    }
    $('paper-label').textContent = 'Paper. ' + numbers.map(x => x ?? 'space').join(', ')
      .replace('?', 'missing number')
  }

  function updateControls() {
    activity.dataset.scene = scene
    const quiz = scene === 'guess' || scene === 'retry'
    const demo = scene === 'demo'
    const complete = demo && run.steps === count && !motion
    const loop = demo && run.steps === rows.length && !motion
    $('choices').hidden = !quiz
    button.hidden = quiz
    $('single').hidden = quiz || playing
    $('single').disabled = !!motion
    $('single').textContent = !demo ? 'One step at a time' : 'One step'
    transport.hidden = quiz
    $('undo').hidden = !demo
    $('rates').hidden = !demo
    $('moves').hidden = !demo
    $('moves').classList.toggle('waiting', !motion)
    $('pairs').hidden = !complete
    $('choices-label').hidden = demo
    $('takeaway').hidden = !demo || run.steps < rows.length || !!motion && run.steps === rows.length
    button.textContent = playing ? 'Pause' : !demo ? 'Watch the pencil' :
      loop ? 'Do it again' : complete ? 'Keep going' : 'Play'
    button.setAttribute('aria-disabled', !!motion && !playing)
    moves.forEach(({ item, row }, i) => {
      const current = demo && (motion ? (run.steps - 1) % rows.length === i : rows[i].from === run.state)
      item.classList.toggle('lit', current)
      if (current) row.setAttribute('aria-current', 'step')
      else row.removeAttribute('aria-current')
    })
  }
  function guess() {
    scene = 'guess'
    message('Your turn', 'What comes next?', 'Zero and one take turns. What goes in the yellow box?')
    sheet(['0', null, '1', null, '0', null, '?', null], 6)
    updateControls()
  }
  function solved() {
    scene = 'solved'
    message('Your pattern', 'A 1 comes after the 0.', 'You spotted the pattern. The pencil needs a rule for each box, even the empty ones. Let’s see if it can copy you.')
    sheet(['0', null, '1', null, '0', null, '1', null], null)
    updateControls()
    button.focus({ preventScroll: true })
  }

  function showResult() {
    const n = run.steps
    const part = (n - 1) % rows.length
    const end = n % count === 0
    const start = Math.floor((n - 1) / count) * count
    sheet(cells.map((_, i) => run.cell(start + i)), end ? null : n % count)
    if (n === rows.length) {
      message('Four moves', 'Back to step 1.', 'After the space comes another 0. Doing the same four steps again and again is a <strong>loop</strong>.')
    } else if (n === count) {
      message('Twice through', 'It copied you!', 'The pencil wrote <strong>0 1</strong> twice. It can keep going for as long as it has paper.')
    } else if (end) {
      message('Another strip', 'Same pattern!', 'The pencil can start the same four moves on a fresh strip of paper.')
    } else {
      describeMove(part, true)
    }
    if (n === rows.length || n === count) playing = false
    updateControls()
    if (playing) timer = setTimeout(advance, 1700 / rate())
  }

  function stopMotion() {
    if (!motion) return
    motion.onfinish = null
    motion = null
    for (const animation of document.querySelector('.pad').getAnimations({ subtree: true })) animation.cancel()
  }
  function animate(index, digit, done) {
    if (reduced.matches) return done()
    const cell = cells[index]
    const rect = cell.getBoundingClientRect()
    const skipping = digit === null
    const duration = (skipping ? 1150 : 1550) / rate()
    const keyframes = [{ transform: 'translate(0,0)', offset: 0 }]
    if (!skipping) {
      const path = cell.querySelector('path')
      const length = path.getTotalLength()
      for (let i = 0; i <= 50; i++) {
        const point = path.getPointAtLength(length * i / 50)
        const x = (point.x / 100 - .5) * rect.width
        const y = point.y / 100 * rect.height
        keyframes.push({ transform: `translate(${x}px,${y}px)`, offset: .13 + .48 * i / 50 })
      }
      path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
        { delay: duration * .13, duration: duration * .48, fill: 'backwards' })
    }
    const distance = scene === 'demo' ? rect.width : 0
    keyframes.push({ transform: 'translate(0,0)', offset: .75 },
      { transform: `translate(${distance / 2}px,-9px)`, offset: .875 },
      { transform: `translate(${distance}px,0)`, offset: 1 })
    motion = pointer.animate(keyframes, { duration })
    motion.onfinish = () => {
      stopMotion()
      done()
    }
    updateControls()
  }

  function advance() {
    if (motion) return
    scene = 'demo'
    const before = run.steps
    const index = before % count
    const start = before - index
    const { write } = run.step()
    sheet(cells.map((_, i) => run.cell(start + i)), index)
    const part = before % rows.length
    describeMove(part, false)
    animate(index, write, showResult)
  }
  function pause() {
    playing = false
    clearTimeout(timer)
    updateControls()
  }
  function bringIntoView() {
    const box = activity.getBoundingClientRect()
    if (box.top < 0 || box.bottom > innerHeight - 8) activity.scrollIntoView({ block: 'center' })
  }
  function back() {
    pause()
    stopMotion()
    run.back()
    if (run.steps) showResult()
    else solved()
  }
  $('choices').onclick = event => {
    const choice = event.target.closest('[data-digit]')
    if (!choice || motion) return
    bringIntoView()
    if (choice.dataset.digit === '0') {
      scene = 'retry'
      message('Try again', 'Look at the last 0.', 'Another 0 would give us two zeros in a row. The numbers take turns, so try a <strong>1</strong>.')
      updateControls()
      return
    }
    cells[6].classList.remove('question')
    mark(cells[6], '1')
    message('Your turn', 'You picked 1.', 'Watch it go into the empty box.')
    animate(6, '1', solved)
  }
  button.onclick = () => {
    if (playing) return pause()
    if (motion) return
    bringIntoView()
    playing = true
    advance()
  }
  $('single').onclick = () => { bringIntoView(); advance() }
  $('undo').onclick = back
  $('restart').onclick = () => {
    pause()
    stopMotion()
    run.reset()
    guess()
    $('choices').firstElementChild.focus({ preventScroll: true })
  }
  $('show-rules').onclick = () => {
    pause()
    $('original').hidden = !$('original').hidden
    $('show-rules').setAttribute('aria-expanded', !$('original').hidden)
    if (!$('original').hidden) $('original').scrollIntoView({ block: 'nearest' })
  }
  document.addEventListener('keydown', event => {
    if (scene !== 'demo' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        $('dialog').open || $('lessons').open || event.target.closest('#proof, .history, select, input, textarea, [contenteditable]')) return
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      if (event.key === 'ArrowLeft') back()
      else { pause(); advance() }
    }
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })

  const glossary = {
    'Tape': 'The strip of paper. Each square can hold one symbol. Turing set aside every other square for notes. His first example leaves those spaces empty.',
    'Head': 'The part that reads and writes. The pencil in this lesson represents the head. It moves one square right at every step.',
    'State': 'The information a machine keeps from one step to the next. In this example it remembers which line to follow.',
    'Transition': 'A change of state. For example, after writing 0 on line 1 the machine goes to line 2.',
    'Output': 'The printed digits in order. Spaces do not count as digits.',
    'Loop': 'A sequence of instructions that returns to an earlier instruction. This one returns to line 1 every four steps.',
    'Turing machine': 'A mathematical model of computation. It has a finite set of states and a tape that can grow without limit. The current state and the symbol under the head determine its next action.',
  }
  $('terms').onclick = () => {
    pause()
    openDialog('Glossary', '<dl>' + Object.entries(glossary)
      .map(([term, text]) => `<dt>${term}</dt><dd>${text}</dd>`).join('') + '</dl>')
  }
  $('source').onclick = () => {
    pause()
    showExamples('The code behind the machine', {
      TypeScript: window.codeExamples.typescript,
      Rust: window.codeExamples.rust,
      Rules: JSON.stringify(definition, null, 2),
    })
  }
  document.querySelectorAll('.enlarge').forEach((button, i) => {
    button.onclick = () => {
      pause()
      const title = i ? 'A working model of the Turing machine' : 'Alan Turing at Princeton, 1936'
      const note = i ? 'Turing described an imaginary machine in 1936. Much later, Mike Davey built this version. The reel feeds a strip of white film past a marker that writes the digits.' :
        'In the year of this photograph, Turing described a machine that could follow precise instructions, one step at a time.'
      const credit = $(i ? 'machine-credit' : 'portrait-credit')
      openDialog(title, `<p>${note}</p><p class="credit">${credit.innerHTML}</p>`, 'photo')
      $('dialog-body').prepend(button.querySelector('img').cloneNode())
    }
  })
  guess()
  setupTuringProof({ mark, pause, reduced })
  setupTuringExperiments({ mark, pause, reduced })
})()
