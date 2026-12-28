(() => {
  const $ = id => document.getElementById(id)
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`
  const { rows, definition, create } = window.Growing
  const { openDialog, showExamples } = window.resources
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const paths = {
    '0': 'M53 21 C34 17 26 44 31 65 C34 81 49 86 60 76 C74 64 74 28 56 21 Q51 18 46 21',
    '1': 'M36 37 Q44 33 53 20 L51 79',
    x: 'M26 30L72 74M73 27L27 76',
  }

  function ink(value) {
    return paths[value] ? `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${paths[value]}" pathLength="1"/></svg>` : value ?? ''
  }
  function square(value, style = '') {
    return `<span class="square-ii ${style}" data-value="${value ?? ''}">${ink(value)}</span>`
  }

  // Read Turing’s table once for the quiz, the close-up and the jump buttons.
  // The live machine below is independent and can also start on an empty tape.
  const groups = []
  const frames = [
    { move: 36, title: 'Two ones on the paper.', caption: 'The pencil needs to write three next. How can it remember the two?',
      note: 'We’ve zoomed in after the machine has written 0 0 1 0 1 1 0. Zeros separate the groups of ones. The cream squares between digits are for notes.' },
    { move: 38, title: 'Leave two reminders.', caption: 'The pencil puts an × beside each 1 in the last group.',
      note: 'It works from right to left until it reaches a 0. One mark means “write one more 1 later.” The pencil never has to store a total.' },
    { move: 44, title: 'Start with one extra 1.', caption: 'The pencil writes a 1 before it uses either reminder.',
      note: 'Every group gets this first 1 for free. That’s why each new group is one longer, even when the previous group is empty.' },
    { move: 49, title: 'Trade an × for a 1.', caption: 'The pencil erases one reminder and adds a second 1.',
      note: 'It checks the spaces between digits going left. When it sees an ×, it erases the mark, moves back to the end and writes a 1.' },
    { move: 58, title: 'Use the last reminder.', caption: 'Erase the last × and write one more 1. Now there are three.',
      note: 'The first 1 was extra. The other two came from the two reminders. The empty squares are ready to use again.' },
    { move: 79, title: 'Three ones. Then a zero.', caption: 'No marks left. A zero ends this group. The next group gets four ones.',
      note: 'The machine checks all the way back to its starting marks. Then it returns to the end and writes 0. The same five states work for any group size because the paper holds the reminders.' },
  ]
  const start = 8, size = 15
  const preview = create()
  for (const [index, frame] of frames.entries()) {
    frame.changes = []
    frame.tape = Array.from({ length: size }, (_, i) => preview.cell(start + i))
    while (preview.steps < frame.move) {
      const row = preview.step()
      if (row.from === 'f' && row.to === 'o') groups.push(preview.steps)
      if (index === 0) continue
      // Only the writes and erasures are shown in the close-up.
      for (let i = 0; i < size; i++) {
        const value = preview.cell(i + start)
        if (value !== frame.tape[i]) frame.changes.push({ i, value })
        frame.tape[i] = value
      }
    }
    if (!index) frame.tape = Array.from({ length: size }, (_, i) => preview.cell(start + i))
    frame.head = preview.head - start
  }
  while (groups.length < 5) {
    const row = preview.step()
    if (row.from === 'f' && row.to === 'o') groups.push(preview.steps)
  }
  const puzzle = preview.output.slice(0, 11)
  preview.free()

  // The first strip shows output only. Its yellow slot expands to fit the answer.
  function guess(n) {
    const solved = n === 3
    $('riddle').innerHTML = [...puzzle.slice(0, 7)].map(digit => square(digit)).join('') +
      (solved ? [...puzzle.slice(7, 10)].map(digit => square(digit, 'added')).join('') : square('?', 'missing')) + square('0')
    $('riddle').setAttribute('aria-label', solved ? '0 0 1 0 1 1 0 1 1 1 0' : '0 0 1 0 1 1 0, missing strip, 0')
    $('guess-count').textContent = solved ? 'Three' : '?'
    $('guesses').hidden = solved
    $('watch').hidden = !solved
    $('prompt').textContent = solved ? 'Three ones fit.' : 'Which strip fits?'
    $('explain').textContent = [
      'Look at the ones between each pair of zeros.',
      'One, then two. Each group grows by one. Try again.',
      'That repeats the last group. Add one more 1.',
      'Each group gets one more 1. How does the pencil keep count?',
    ][n]
    if (solved) $('watch').focus({ preventScroll: true })
  }
  for (const [i, button] of [...$('guesses').children].entries()) button.onclick = () => guess(i + 1)
  $('retry').onclick = () => guess(0)
  guess(0)

  let frameIndex = 0, autoplay = false, autoTimer, liveTimer
  let draws = []
  const sheet = $('guide-tape')
  const writer = $('writer')
  function point(index) {
    writer.style.left = `${(index + .5) * 100 / size}%`
    writer.classList.toggle('lefty', index > 12)
  }
  function arc(from, to) {
    const x = from * 100 + 50, y = to * 100 + 50
    $('arc').setAttribute('d', `M${x} 149 Q${(x + y) / 2} -45 ${y} 149`)
  }
  function showFrame(index, animate = true) {
    frameIndex = index
    draws.forEach(clearTimeout)
    draws = []
    const frame = frames[index]
    const first = animate && !reduced.matches && index > 0 ? frames[index - 1] : frame
    $('frame-title').textContent = frame.title
    $('frame-count').textContent = `Step ${index + 1} of ${frames.length}`
    $('frame-caption').textContent = frame.caption
    $('frame-note').textContent = frame.note
    $('prev').disabled = index === 0
    $('advance').innerHTML = index === frames.length - 1 ? 'Try the machine ' + icon('down') : 'Next step ' + icon('arrow')
    const label = frame.tape.map(c => c ?? 'blank').join(', ')
    $('memory-picture').setAttribute('aria-label', `Close-up of the paper. ${label}. ${frame.caption}`)
    sheet.innerHTML = first.tape.map(c => square(c)).join('')
    $('arc').removeAttribute('d')
    const changes = frame.changes
    const finish = () => {
      if (changes[0]?.value === null) arc(changes[0].i, changes[1].i)
      for (const { i, value } of changes) if (value) sheet.children[i].classList.add('fresh')
      point(changes.at(-1)?.i ?? frame.head)
    }
    if (first === frame) return finish()
    const later = (delay, callback) => draws.push(setTimeout(callback, delay))
    changes.forEach(({ i, value }, k) => {
      later(k * 810, () => {
        point(i)
        if (k && changes[0].value === null) arc(changes[0].i, i)
      })
      later(k * 810 + 395, () => {
        const cell = sheet.children[i]
        cell.dataset.value = value ?? ''
        cell.innerHTML = ink(value)
        cell.classList.add(value ? 'drawing' : 'erased')
        if (k === changes.length - 1) finish()
      })
    })
  }
  function stopGuide() {
    autoplay = false
    clearTimeout(autoTimer)
    $('auto').innerHTML = icon('play') + 'Play'
  }
  function advance() {
    if (frameIndex === frames.length - 1) {
      stopGuide()
      $('original-run').scrollIntoView({ block: 'start' })
      $('run').focus({ preventScroll: true })
    } else showFrame(frameIndex + 1)
  }
  function watch() {
    pauseLive()
    if (autoplay) return stopGuide()
    if (frameIndex === frames.length - 1) showFrame(0)
    autoplay = true
    $('auto').innerHTML = icon('pause') + 'Pause'
    function progress() {
      advance()
      if (frameIndex === frames.length - 1) stopGuide()
      else autoTimer = setTimeout(progress, 3750)
    }
    autoTimer = setTimeout(progress, frameIndex === 0 ? 1800 : 500)
  }
  $('again').onclick = () => { stopGuide(); showFrame(0) }
  $('replay').onclick = () => {
    stopGuide()
    showFrame(frameIndex)
    if (!frameIndex && !reduced.matches) {
      for (const i of [2, 4]) sheet.children[i].animate([{ background: '#ffdc7f' }, { background: 'transparent' }], 950)
    }
  }
  $('auto').onclick = watch
  $('watch').onclick = () => {
    stopGuide()
    showFrame(0)
    $('memory').scrollIntoView({ block: 'start' })
    $('auto').focus({ preventScroll: true })
    watch()
  }
  $('advance').onclick = () => { stopGuide(); advance() }
  $('prev').onclick = () => { stopGuide(); showFrame(frameIndex - 1, false) }
  $('memory').onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key === 'ArrowLeft') $('prev').click()
    else if (event.key === 'ArrowRight') $('advance').click()
    else return
    event.preventDefault()
  }
  stopGuide()
  showFrame(0)


  // Live view. A single click always applies a whole row of Example II.
  const machine = create()
  const tape = $('scan-tape')
  const instructions = [
    'Write the two start marks and two zeros.',
    'Leave an × beside this 1. Go back one digit.',
    'The group starts here. Turn around.',
    'Go right two squares.',
    'Write a 1. Look left for an ×.',
    'Erase the × and go right.',
    'No marks left. Go right to finish the group.',
    'Go left two squares.',
    'Go right two squares.',
    'Write 0 and move back to the last 1.',
  ]
  const ruleRows = rows.map(({ from, read, to }, i) => {
    const row = $('growing-rows').insertRow()
    row.innerHTML = `<th scope="row">${from}</th><td>${read}</td><td>${instructions[i]}</td><td>${to}</td>`
    return row
  })
  const jumps = groups.map((step, index) => {
    const button = document.createElement('button')
    button.textContent = '1'.repeat(index + 1)
    button.setAttribute('aria-label', `Jump to group of ${index + 1} ${index ? 'ones' : 'one'}`)
    button.onclick = () => {
      pauseLive()
      machine.reset()
      while (machine.steps < step) machine.step()
      liveView()
    }
    document.querySelector('.shortcuts').append(button)
    return button
  })
  let lastHead = 0
  function liveView(animate = false) {
    const selected = rows.indexOf(machine.next)
    const head = machine.head
    const symbol = machine.cell(head) ?? 'blank'
    $('move-count').textContent = `Move ${machine.steps}`
    $('state').textContent = `State ${machine.state} · reads ${symbol}`
    $('operation').textContent = instructions[selected]
    $('undo').disabled = !machine.steps
    for (const [i, row] of ruleRows.entries()) {
      if (i === selected) row.setAttribute('aria-current', 'step')
      else row.removeAttribute('aria-current')
    }
    for (const [i, button] of jumps.entries()) button.setAttribute('aria-pressed', groups[i] === machine.steps)
    const output = machine.output
    $('sequence').textContent = output.length > 22 ? '…' + output.slice(-21) : output || '—'
    tape.innerHTML = Array.from({ length: 25 }, (_, i) => {
      const index = head + i - 12
      return square(machine.cell(index), index === head ? 'reading' : '')
    }).join('')
    tape.setAttribute('aria-label', `Square ${head + 1}, ${symbol}. Latest digits, ${output.slice(-22) || 'none'}.`)
    if (animate && lastHead !== head && !reduced.matches) {
      const offset = (head - lastHead) * tape.firstElementChild.getBoundingClientRect().width
      tape.animate([{ transform: `translateX(${offset}px)` }, { transform: 'none' }],
        { duration: Math.min(290, Number($('pace').value) * .68), easing: 'ease-in-out' })
    }
    lastHead = head
    if (!liveTimer) $('message').textContent = `Move ${machine.steps}. ${$('state').textContent}. Next, ${instructions[selected]}`
  }

  function pauseLive() {
    clearInterval(liveTimer)
    liveTimer = null
    $('run').innerHTML = icon('play') + 'Play'
  }
  function tick() {
    machine.step()
    liveView(true)
  }
  function play() {
    stopGuide()
    clearInterval(liveTimer)
    $('run').innerHTML = icon('pause') + 'Pause'
    liveTimer = setInterval(tick, Number($('pace').value))
  }
  $('run').onclick = () => {
    if (liveTimer) return pauseLive()
    play()
    tick()
  }
  $('pace').onchange = () => { if (liveTimer) play() }
  $('tick').onclick = () => { pauseLive(); tick() }
  $('undo').onclick = () => { pauseLive(); machine.back(); liveView(true) }
  $('rewind').onclick = () => { pauseLive(); machine.reset(); liveView() }
  $('original-run').onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target === $('pace')) return
    if (event.key === 'ArrowLeft') $('undo').click()
    else if (event.key === 'ArrowRight') $('tick').click()
    else return
    event.preventDefault()
  }
  pauseLive()
  liveView()

  function stopAll() { pauseLive(); stopGuide() }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll() })
  $('portrait').onclick = () => {
    stopAll()
    openDialog('Alan Turing, 1936', `<p class="credit">${$('portrait-credit').innerHTML}</p>`, 'photo')
    $('dialog-body').prepend($('portrait').querySelector('img').cloneNode())
  }
  $('drawing').onclick = () => {
    stopAll()
    openDialog('A reminder on the tape', '<p>The red × means “write another 1 later.” This drawing illustrates Turing’s paper design.</p>', 'photo')
    const diagram = $('drawing').querySelector('svg').cloneNode(true)
    // Keep references to the original gradients and reels in the document.
    diagram.querySelector('defs').remove()
    diagram.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'))
    $('dialog-body').prepend(diagram)
  }
  $('source').onclick = () => {
    stopAll()
    showExamples('Turing’s Example II', { TypeScript: window.codeExamples.typescript,
      Rust: window.codeExamples.rust, Rules: JSON.stringify(definition, null, 2) })
  }
  $('terms').onclick = () => {
    stopAll()
    openDialog('Glossary', `<dl>
      <dt>Group</dt><dd>The ones between two zeros. Two neighboring zeros have no ones between them.</dd>
      <dt>Tape</dt><dd>The whole strip of paper, including spaces for notes.</dd>
      <dt>Output</dt><dd>Just the 0s and 1s, read from left to right.</dd>
      <dt>×</dt><dd>One reminder to write another 1. Erase it after finding it.</dd>
      <dt>ə</dt><dd>One of two marks at the start of the tape.</dd>
      <dt>State</dt><dd>Which instructions to follow. Turing gave each state a letter.</dd>
      <dt>Rule</dt><dd>The state and the square being read together tell the machine what to do next.</dd>
    </dl>`)
  }
})()
