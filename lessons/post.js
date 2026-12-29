(() => {
  const { create, definition } = window.Post
  const { openDialog, showExamples } = window.resources
  const $ = id => document.getElementById(id)
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`
  const track = $('post-track')
  const rules = [...$('post-rules').children]
  const boxes = Array.from({ length: 7 }, () => $('post-boxes').appendChild(document.createElement('span')))
  let run, count, timer

  function pause() {
    clearTimeout(timer)
    timer = null
    $('post-play').innerHTML = run.state === 'stop' ? icon('rotate') + 'Replay' : icon('play') + 'Play'
  }
  function show(animate = false) {
    const { state, head } = run
    track.classList.toggle('post-stamping', animate && state === 'stop')
    track.classList.toggle('post-inspect', animate && (state === 'move' || state === 'mark'))
    track.style.setProperty('--position', head)
    track.dataset.position = state
    boxes.forEach((box, i) => {
      box.classList.toggle('post-mark', run.marked(i))
      box.classList.toggle('post-under', head === i)
      box.classList.toggle('post-new', state === 'stop' && head === i)
    })
    for (const [i, rule] of rules.entries()) {
      if (state === definition.states[i]) rule.setAttribute('aria-current', 'step')
      else rule.removeAttribute('aria-current')
    }
    const note = {
      look: `Box ${head + 1}. Is there a mark here?`,
      move: `Box ${head + 1} has a mark. Move right.`,
      mark: `Box ${head + 1} is empty. Add a mark here.`,
      stop: `${count} + 1 = ${count + 1}. The worker never had to count.`,
    }
    $('post-story').textContent = note[state]
    $('post-back').disabled = run.steps === 0
    $('post-step').disabled = state === 'stop'
    if (state === 'stop' || !timer) pause()
  }
  function start(n) {
    run?.free()
    count = n
    run = create(Array.from({ length: count }, (_, i) => i))
    $('post-total').value = String(n)
    $('post-less').disabled = n === 0
    $('post-more').disabled = n === boxes.length - 1
    pause()
    show()
  }
  function playOne() {
    run.step()
    show(true)
    if (run.state !== 'stop') timer = setTimeout(playOne, 1100)
  }
  $('post-play').onclick = () => {
    if (timer) return pause()
    if (run.state === 'stop') {
      run.reset()
      show()
    }
    $('post-play').innerHTML = icon('pause') + 'Pause'
    timer = setTimeout(playOne, run.steps ? 250 : 700)
  }
  $('post-step').onclick = () => { pause(); run.step(); show(true) }
  $('post-back').onclick = () => { pause(); run.back(); show() }
  $('post-reset').onclick = () => { pause(); run.reset(); show() }
  $('post-less').onclick = () => start(count - 1)
  $('post-more').onclick = () => start(count + 1)
  window.resources.bindPhotos(pause)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  start(3)

  // Keep the challenge independent. The same program also works on sparse input.
  const patterns = [[0, 1, 3, 5], [0, 2, 3, 4], [1, 2, 4, 5], [0, 1, 2, 3, 5]]
  const puzzle = $('post-puzzle')
  const feedback = $('post-guess-note')
  let round = 0
  function ask() {
    $('post-again').hidden = true
    feedback.textContent = 'Tap a box.'
    const marked = patterns[round]
    const trial = create(marked)
    while (trial.state !== 'stop') trial.step()
    const answer = trial.head
    trial.free()
    puzzle.replaceChildren()
    const cells = Array.from({ length: 6 }, (_, index) => {
      const button = document.createElement('button')
      const occupied = marked.includes(index)
      button.classList.toggle('post-mark', occupied)
      button.setAttribute('aria-label', `Box ${index + 1}, ${occupied ? 'marked' : 'empty'}`)
      button.onclick = () => {
        if (button.hasAttribute('aria-disabled')) return
        pause()
        for (const box of cells) box.classList.remove('post-wrong')
        if (index !== answer) {
          feedback.textContent = occupied ? 'Already marked. Try an empty box.' : 'It reaches an empty box sooner. Try again.'
          button.classList.add('post-wrong')
          return
        }
        for (const box of cells) box.setAttribute('aria-disabled', 'true')
        button.classList.add('post-mark', 'post-new')
        button.setAttribute('aria-label', `Box ${index + 1}, new mark`)
        feedback.textContent = `Yes. Box ${index + 1} was the first empty box.`
        $('post-again').hidden = false
      }
      return puzzle.appendChild(button)
    })
  }
  $('post-again').onclick = () => {
    round = (round + 1) % patterns.length
    ask()
    puzzle.firstChild.focus({ preventScroll: true })
  }
  ask()

  $('terms').onclick = () => {
    pause()
    openDialog('Glossary', `<dl>
      <dt>Worker</dt><dd>A rule follower that can inspect or change just one box at a time.</dd>
      <dt>Mark</dt><dd>A single stroke inside a box. A box can be empty or marked.</dd>
      <dt>State</dt><dd>The instruction the worker is following. The highlighted line shows it.</dd>
      <dt>Branch</dt><dd>A choice between two instructions based on what the worker sees.</dd>
      <dt>Stop</dt><dd>The worker is done. The marks left in the boxes are its answer.</dd>
    </dl>`)
  }
  $('source').onclick = () => {
    pause()
    showExamples('The code behind the worker', {
      TypeScript: window.codeExamples.typescript,
      Rust: window.codeExamples.rust,
      Rules: JSON.stringify(definition, null, 2),
    })
  }
})()
