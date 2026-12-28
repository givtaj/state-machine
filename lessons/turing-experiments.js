// Two independent illustrations. Neither changes the tape from the first exercise.
function setupTuringExperiments({ mark, pause, reduced }) {
  const $ = id => document.getElementById(id)
  const advance = $('fast-forward')
  const count = $('digits-written')
  const paper = $('moving-paper')
  const tip = $('next-digit')
  const reel = $('spinning-reel')
  const million = 1_000_000
  const format = new Intl.NumberFormat('en-US')
  let stage = 0

  function strip(container, digits) {
    for (const digit of digits) {
      const cell = container.appendChild(document.createElement('span'))
      if (digit === '0' || digit === '1') mark(cell, digit)
      else cell.textContent = digit
    }
  }

  // Scroll a short repeating strip instead of allocating a million cells.
  strip(paper, '1'.repeat(12))
  function setStage(index) {
    stage = index
    const [label, icon, caption] = [
      ['Skip to a million', 'step', 'Four ones. No zero yet.'],
      ['Show the next digit', 'right', 'A million ones. Could the next digit be zero?'],
      ['Rewind', 'rotate', 'There it is! A million ones didn’t mean “never.”'],
    ][stage]
    advance.querySelector('span').textContent = label
    advance.querySelector('use').setAttribute('href', '#' + icon)
    advance.removeAttribute('aria-disabled')
    $('wait-result').textContent = caption
  }

  function fastForward() {
    advance.setAttribute('aria-disabled', 'true')
    advance.querySelector('span').textContent = 'Fast-forwarding…'
    const start = performance.now()
    function tick(now) {
      const t = reduced.matches ? 1 : Math.min(1, (now - start) / 1400)
      const progress = t * t * (3 - 2 * t)
      count.textContent = format.format(4 + Math.round((million - 4) * progress))
      reel.setAttribute('transform', 'rotate(' + (1080 * progress) + ')')
      paper.style.transform = 'translateX(-' + (progress * 24 % 1) * 100 / 12 + '%)'
      if (t < 1) requestAnimationFrame(tick)
      else setStage(1)
    }
    tick(start)
  }

  function writeZero() {
    mark(tip, '0')
    const finish = () => {
      count.textContent = format.format(million + 1)
      setStage(2)
    }
    if (reduced.matches) return finish()
    advance.setAttribute('aria-disabled', 'true')
    const path = tip.querySelector('path')
    const length = path.getTotalLength()
    const frames = Array.from({ length: 41 }, (_, i) => {
      const point = path.getPointAtLength(length * i / 40)
      const x = (point.x / 100 - .5) * tip.clientWidth
      const y = point.y / 100 * tip.clientHeight
      return { transform: `translate(${x}px,${y}px)`, offset: .15 + i / 40 * .7 }
    })
    path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { delay: 150, duration: 700, fill: 'backwards' })
    const pen = document.querySelector('.waiting-pen')
    const rest = { transform: 'translate(0,0)' }
    pen.animate([rest, ...frames, rest], { duration: 1000 }).onfinish = finish
  }

  advance.onclick = () => {
    if (advance.hasAttribute('aria-disabled')) return
    pause()
    if (stage === 0) return fastForward()
    if (stage === 1) return writeZero()
    tip.textContent = '?'
    count.textContent = '4'
    setStage(0)
  }

  const guesses = [...document.querySelectorAll('[data-guess]')]
  const reset = $('clear-guess')
  const feedback = $('guess-result')
  const prompt = feedback.textContent
  const paths = [...document.querySelectorAll('[data-path]')]
  strip($('ones-tape'), '111…')
  strip($('zero-tape'), '0   ')

  function predict(answer) {
    pause()
    for (const button of guesses) {
      button.setAttribute('aria-pressed', button.dataset.guess === answer)
    }
    for (const branch of paths) {
      const selected = branch.dataset.path === answer
      branch.classList.toggle('active', selected)
      if (!answer) branch.classList.remove('tried')
      for (const animation of branch.getAnimations({ subtree: true })) animation.cancel()
      if (!selected) continue
      branch.classList.add('tried')
      if (reduced.matches) continue
      branch.querySelector('svg').animate([
        { transform: 'translateX(-20%)', opacity: .3 }, { transform: 'translateX(0)', opacity: 1 },
      ], { duration: 230 })
      const strokes = branch.querySelectorAll('.prediction-tape path')
      strokes.forEach((path, i) => path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
        { delay: 200 + i * 155, duration: 240, fill: 'backwards' }))
      branch.querySelector('.miss').animate([
        { transform: 'scale(0)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' },
      ], { delay: 300 + strokes.length * 155, duration: 240, fill: 'backwards' })
    }
    reset.disabled = !answer
    if (!answer) {
      feedback.textContent = prompt
      guesses[0].focus({ preventScroll: true })
      return
    }
    const result = answer === 'yes' ? 'You said yes. It writes only ones.' : 'You said no. It writes a zero.'
    const both = paths.every(branch => branch.classList.contains('tried'))
    feedback.textContent = result + (both ? ' Both guesses fail.' : answer === 'yes' ? ' Try No.' : ' Try Yes.')
  }

  for (const button of guesses) button.onclick = () => predict(button.dataset.guess)
  reset.onclick = () => predict(null)
}
