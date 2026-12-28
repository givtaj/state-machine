// A guided illustration of §§8 and 11. The checker is a hypothesis, never an oracle in the SDK.
function setupTuringProof({ mark, pause, reduced }) {
  const $ = id => document.getElementById(id)
  const art = $('proof-art')
  const next = $('proof-next')
  const other = $('proof-other')
  const back = $('proof-back')
  const chapters = [...document.querySelectorAll('.proof-chapters button')]
  const arrow = '<svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>'
  let step = 0
  let yesFirst = true
  let endless = true

  // Keep the paper and handwritten numerals from the lesson. Only output digits count here.
  function tape(pattern, at = -1, effect = '') {
    const boxes = [...pattern].map((symbol, i) => {
      const cls = i === at ? 'selected ' + effect : ''
      if (symbol === '0' || symbol === '1') return `<span class="${cls}" data-ink="${symbol}"></span>`
      if (symbol === '×') return '<span class="covered" data-ink="0"></span>'
      return `<span class="${cls}">${symbol}</span>`
    })
    const label = [...pattern.trim()].map(c => ({'×': 'hidden zero', '…': 'and so on', '?': 'unknown'})[c] ?? c).join(', ')
    return `<div class="proof-tape" role="img" aria-label="${label}">${boxes.join('')}</div>`
  }

  const patterns = ['0101…', '101  ', '1111…']
  const choices = ['Alternating digits', 'Just 101', 'Only ones']
  let sample = 0
  let onlyOnes = false

  const link = '<span class="pr-link" aria-hidden="true"></span>'
  const cross = `<svg class="pr-wrong" aria-hidden="true" viewBox="0 0 42 42">
    <circle cx="21" cy="21" r="19" fill="#ae4329" stroke="#fff9ed" stroke-width="2"/>
    <path d="m14 14 14 14m0-14L14 28" stroke="white" fill="none" stroke-width="4" stroke-linecap="round"/></svg>`

  function device(name, label, cls = '') {
    let parts = ''
    if (name === 'copier') {
      parts = [46, 114].map(x => `<g transform="translate(${x} 38)">
        <use class="pr-reel" href="#instrument-reel"/></g>`).join('')
    }
    if (name === 'checker') {
      parts = `<g transform="translate(80 77)">
        <path class="pr-needle" d="M-3 0 0-39 3 0Z" fill="#c74a30" stroke="#a73b23" stroke-width="1.2"/>
        <circle r="5.6" fill="#495549"/><circle r="2" fill="#e6dcc1"/></g>`
    }
    if (name === 'calculator') {
      const readout = cls.includes('pr-fail') ? 'M99 29h15' :
        onlyOnes ? 'm100 22 13 13m0-13-13 13' : 'm97 28 6 6 12-13'
      parts = `<path d="${readout}" fill="none" stroke="#eef5d2" stroke-width="3" stroke-linecap="round"/>`
    }
    return `<div class="pr-device ${cls}">
      <svg class="pr-drawing" viewBox="0 0 160 140" aria-hidden="true">
        <use href="#instrument-${name}"/>${parts}</svg>
      ${cls.includes('pr-fail') ? cross : ''}${label ? `<span>${label}</span>` : '<span class="sr">Copier</span>'}</div>`
  }
  function flow(input, machine, output, cls = '') {
    return `<div class="pr-flow ${cls}">
      <div class="pr-input">${input}</div>${link}
      <div class="pr-machine">${machine}</div>${link}
      <div class="pr-output">${output}</div></div>`
  }
  function verdict(yes) {
    return `<b class="pr-verdict ${yes ? 'pr-yes' : 'pr-no'}">${yes ? 'Yes' : 'No'}</b>`
  }
  function display(yes, note) {
    return `<div class="pr-result">${verdict(yes)}<span>${note}</span></div>`
  }
  function row(name, paper, cls = '') {
    return `<div class="pr-row ${cls}">${name}${paper}</div>`
  }
  function numbered(n, paper, cls) {
    return row(`<span class="pr-number">${n}</span>`, paper, cls)
  }
  function chooseMachine() {
    return `<div class="pr-picker" role="group" aria-label="Choose a machine">
      ${patterns.map((pattern, i) => `<button aria-pressed="${sample === i}" aria-label="${choices[i]}">
        ${tape(pattern)}</button>`).join('')}</div>`
  }
  function toggle(first, last, active) {
    return `<div class="pr-switch" role="group" aria-label="Choose the rules">
      <button aria-pressed="${!active}">${first}</button><button aria-pressed="${active}">${last}</button>
    </div>`
  }

  function checker() {
    return flow(chooseMachine(), device('checker', 'Perfect checker', sample === 1 ? 'pr-negative' : ''),
      display(sample !== 1, sample === 1 ? 'Stops after 101' : 'Keeps writing'))
  }
  function filter() {
    const list = patterns.map((pattern, i) => row(verdict(i !== 1), tape(pattern), i === 1 ? 'pr-skip' : '')).join('')
    return flow(list, device('copier', 'Copier'),
      numbered(1, tape(patterns[0]), 'pr-arrive') + numbered(2, tape(patterns[2]), 'pr-arrive'), 'pr-filter')
  }
  function copy(digit) {
    const self = digit === 3
    const list = numbered(1, tape(patterns[0], 0, digit === 1 ? 'send' : 'copied')) +
      numbered(2, tape(patterns[2], digit >= 2 ? 1 : -1, digit === 2 ? 'send' : 'copied')) +
      (self ? row(device('copier', ''), tape('01?  ', 2), 'pr-self') : '')
    const target = tape(['', '0    ', '01   ', '01?  '][digit], digit - 1, self ? '' : 'receive')
    return flow(list, device('copier', 'Copier'), target + '<span>New strip</span>')
  }
  function testAnswer(yes) {
    if (yes) {
      const waiting = name => device('copier', name) + tape('01?  ', 2)
      return flow(waiting('Copier'), waiting('Copy 1'), waiting('Copy 2'), 'pr-chain pr-wait')
    }
    return flow(
      row(device('copier', ''), tape('01   '), 'pr-skip') + numbered(3, tape('1001…', 2, 'send')),
      device('copier', 'Copier'), tape('010… ', 2, 'receive') + '<span>Keeps writing</span>')
  }
  function contradiction() {
    const outcome = (yes, paper, label) => `<div class="pr-outcome">${verdict(yes)}${link}
      <div>${paper}<span>${label}</span></div>${cross}</div>`
    return `<div class="pr-compare">${device('checker', 'Perfect checker', 'pr-fail')}
      <div>${outcome(true, tape('01?  ', 2), 'Waits forever')}
      ${outcome(false, tape('010… '), 'Keeps writing')}</div></div>`
  }

  // The helper prints one zero on the first No. Ask about the helper itself
  // so we don't have to carry out infinitely many tests.
  function hide(two) {
    const masks = row('Start', tape('1010 ')) + row('Hide 1', tape('1×10 ', two ? -1 : 3)) +
      (two ? row('Hide 2', tape('1×1× '), 'pr-second') : '')
    const signal = `<div class="pr-signal">${verdict(false)}${link}
      <div>${tape('0', 0, 'pr-stamp')}<span>Helper writes</span></div></div>`
    return flow(masks, device('lens', 'Any zero left?'), two ? signal : display(true, 'One zero left'), 'pr-hide')
  }
  function helper() {
    const input = toggle('Two zeros', 'Endless zeros', endless) +
      tape(endless ? '1×1×…' : '1×1× ') +
      `<span>${endless ? 'Always one more' : 'No zeros left'}</span>`
    const output = `<div class="helper-answer">${verdict(!endless)}${tape(endless ? '   ' : '0  ', endless ? -1 : 0, 'pr-stamp')}</div>
      <span>${endless ? 'Helper stays silent' : 'Helper writes 0'}</span>`
    return flow(input, device('lens', 'Test the helper'), output, 'pr-helper')
  }
  function eitherDigit() {
    const lamp = (digit, yes) => `<div><span>Endless ${digit}s?</span>${verdict(yes)}</div>`
    return flow(chooseMachine(), `<div class="pr-lamps">${lamp(0, sample === 0)}${lamp(1, sample !== 1)}</div>`,
      device('checker', 'Keeps writing?', sample === 1 ? 'pr-negative' : '') + verdict(sample !== 1), 'pr-either')
  }
  function logic() {
    const input = device('rules', 'Start on blank paper') + toggle('Repeat 0, 1', 'Only ones', onlyOnes)
    return flow(input, device('calculator', 'Logic calculator'),
      verdict(!onlyOnes) + tape(onlyOnes ? '1111…' : '0101…', onlyOnes ? -1 : 0, 'pr-stamp'), 'pr-logic')
  }
  function finish() {
    return flow(device('calculator', 'Logic calculator', 'pr-fail'), device('lens', 'Zero test', 'pr-fail'),
      device('checker', 'Perfect checker', 'pr-fail'), 'pr-chain pr-finish')
  }
  const yes = {
    title: '“Yes” makes it wait.',
    caption: 'Each copy waits for the next copy’s third digit. It never arrives.',
    text: 'Yes means “copy the third digit.” But it’s the copier’s own third digit! It runs a fresh copy of itself to find it. That copy has to do the same thing. <strong>They all wait forever.</strong>',
    draw: () => testAnswer(true),
  }
  const no = {
    title: '“No” lets it keep writing.',
    caption: 'It skips itself and copies from the next Yes. There’s always another Yes.',
    text: 'No means “skip this one.” So the copier skips itself and takes the third digit from the next machine marked Yes. There are infinitely many repeating patterns, each with its own machine. <strong>It keeps writing forever.</strong>',
    draw: () => testAnswer(false),
  }
  const story = [
    {
      title: 'Will it keep writing digits forever?',
      caption: 'Pick a machine. Imagine a checker that can tell just by reading its rules.',
      text: 'Give it any machine’s rules. It always answers <strong>“Will this machine keep writing new digits forever?”</strong> Dots mean the pattern repeats forever. A machine that stays busy but stops writing digits gets a No.',
      draw: checker, action: 'Build a copier',
    },
    {
      title: 'The copier skips every No.',
      caption: 'List every machine. The copier asks the checker which ones to keep.',
      text: 'We can list every possible set of machine rules, shortest first. The strips show the digits these rules produce. The dots mean the pattern repeats forever. Imagine a <strong>copier</strong>. It checks each set in order and skips every No.',
      draw: filter, action: 'Copy the first digit',
    },
    {
      title: 'First machine, first digit.',
      caption: 'The copier takes the first 0 and writes it on a fresh strip.',
      text: 'The copier runs the first machine marked Yes until it writes a digit. In our example that’s a <strong>0</strong>. It copies the 0 onto a new strip of paper.',
      draw: () => copy(1), action: 'Copy the second digit',
    },
    {
      title: 'Second machine, second digit.',
      caption: 'This time it copies a 1. Next it needs the third machine’s third digit.',
      text: 'From the second machine marked Yes, take the second digit. From the third, take the third digit. Every Yes promises that the digit we need will eventually appear.',
      draw: () => copy(2), action: 'Check the next one',
    },
    {
      title: 'The copier finds itself on the list.',
      caption: 'Will the copier keep writing forever? Choose the checker’s answer.',
      text: 'The copier is a machine too, so it must be on the list. Imagine it comes just after two Yes answers. <strong>What does the checker say about the copier itself?</strong> Try either answer.',
      draw: () => copy(3), action: 'Try Yes',
    },
    null, null, // Try both predictions, in the order the reader chooses.
    {
      title: 'Both answers are wrong.',
      caption: 'One machine fools the checker either way. A perfect checker is impossible.',
      text: 'We put the copier third to make it easy to see. Put it anywhere on the list and the same thing happens. <strong>Either prediction fails.</strong> No checker can always finish and give the right answer for every machine.',
      draw: contradiction, action: 'What about one zero?',
    },
    {
      title: 'Will this machine ever write a 0?',
      caption: 'Try a simpler test. Hide the first zero. Will another zero appear?',
      text: 'What if a test could just tell us whether a zero ever appears? Try it on a machine that writes 1010 and stops. Then change the rules to replace the first zero with a cross.',
      draw: () => hide(false), action: 'Hide two zeros',
    },
    {
      title: 'Now hide both zeros.',
      caption: 'The first time the test says No, a helper writes its own 0.',
      text: 'Build a helper that tests the original rules, then hides one more zero each time. It writes a zero of its own <strong>only when the test says No</strong>. Here that happens after two crosses.',
      draw: () => hide(true), action: 'Test the helper',
    },
    {
      title: 'Will the helper ever write a 0?',
      caption: 'Try both strips. The helper writes 0 only if the original runs out of zeros.',
      text: 'Now give the zero test the helper’s rules. Does the helper ever write a zero? Yes means the original runs out of zeros. No means there’s <strong>always another zero</strong>. Try both patterns.',
      draw: helper, action: 'Check ones too',
    },
    {
      title: 'Use the same test for ones.',
      caption: 'If either answer is Yes, it writes forever. We’ve rebuilt the impossible checker.',
      text: 'Swap 0 and 1 to check for endless ones too. If either digit keeps coming, the machine writes forever. A perfect zero test would give us the <strong>impossible checker</strong>. So that test can’t exist either.',
      draw: eitherDigit, action: 'Back to logic',
    },
    {
      title: 'Do the rules guarantee a 0?',
      caption: 'Pick a rule. Turing turned the zero test into a question of logic.',
      text: 'Turing showed how to do this for <strong>any machine</strong>. Write its starting point and rules in logic. Our first pencil writes 0 on its very first step. In general, “a zero appears” follows from those facts exactly when the machine really writes one.',
      draw: logic, action: 'See the result',
    },
    {
      title: 'Why a perfect calculator can’t exist',
      caption: 'A perfect logic calculator would let us build the impossible checker.',
      text: 'A perfect logic calculator could predict zeros for every machine. That would give us the checker that failed on the copier. <strong>So no one method can always finish and correctly decide what follows from the facts in first-order logic.</strong>',
      draw: finish, action: 'Start again',
    },
  ]
  const starts = [0, 4, 8, 12]
  const pages = [18, 18, 19, 30]
  function renderArt(draw) {
    art.innerHTML = draw()
    for (const cell of art.querySelectorAll('[data-ink]')) mark(cell, cell.dataset.ink)
    const source = art.querySelector('.send')
    const target = art.querySelector('.receive')
    if (reduced.matches) return
    const self = art.querySelector('.pr-self .pr-device')
    if (self) {
      const original = art.querySelector('.pr-machine .pr-drawing').getBoundingClientRect()
      const copy = self.getBoundingClientRect()
      const x = original.left + original.width / 2 - copy.left - copy.width / 2
      const y = original.top + original.height / 2 - copy.top - copy.height / 2
      self.animate([
        { transform: `translate(${x}px,${y}px) scale(${original.width / copy.width})` },
        { transform: 'none' },
      ], { duration: 950, easing: 'ease-in-out' })
    }
    if (!source || !target) return

    // Move a copy, keeping the original in place on the source strip.
    const flight = source.cloneNode(true)
    flight.className = 'pr-flight'
    flight.setAttribute('aria-hidden', 'true')
    art.append(flight)
    const stage = art.getBoundingClientRect()
    const position = (element, scale = 1) => {
      const box = element.getBoundingClientRect()
      const x = box.left + box.width / 2 - stage.left
      const y = box.top + box.height / 2 - stage.top
      return `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`
    }
    const start = position(source)
    const middle = art.querySelector('.pr-machine .pr-drawing')
    const through = position(middle, .36)
    const end = position(target)
    flight.animate([
      { transform: start }, { transform: start, offset: .16 },
      { transform: through, opacity: 1, offset: .48 },
      { transform: through, opacity: 0, offset: .52 },
      { transform: through, opacity: 1, offset: .62 },
      { transform: end, offset: .94 }, { transform: end },
    ], { duration: 1450, easing: 'ease-in-out' }).onfinish = () => flight.remove()
    target.firstElementChild.animate([{ opacity: 0 }, { opacity: 0 }], 1410)
  }

  function show(index, initial = false) {
    step = index
    if (step === 0) {
      sample = 0
      endless = true
      onlyOnes = false
    }
    const chapter = starts.findLastIndex(i => step >= i)
    const page = step === story.length - 1 ? 33 : pages[chapter]
    const trying = step === 5 || step === 6
    const current = trying ? ((step === 5) === yesFirst ? yes : no) : story[step]
    const action = step === 5 ? (yesFirst ? 'Try No instead' : 'Try Yes instead') : step === 6 ? 'Compare answers' : current.action
    chapters.forEach((button, i) => {
      if (i === chapter) button.setAttribute('aria-current', 'step')
      else button.removeAttribute('aria-current')
    })
    $('proof-count').textContent = 'Step ' + (step + 1) + ' of ' + story.length
    $('proof-source').href = 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf#page=' + page
    $('proof-page').textContent = 'Turing’s paper, p. ' + (229 + page)
    $('proof-step').textContent = current.title
    $('proof-caption').textContent = current.caption
    $('proof-copy').innerHTML = current.text
    $('proof-replay').onclick = () => {
      pause()
      renderArt(current.draw)
    }
    back.disabled = step === 0
    other.hidden = step !== 4
    next.innerHTML = action + (step === 4 || step === story.length - 1 ? '' : arrow)
    renderArt(current.draw)
    if (initial) return
    pause()
    if (document.activeElement === document.body || document.activeElement === back && back.disabled) {
      next.focus({ preventScroll: true })
    }
    const frame = $('proof').querySelector('.proof-frame')
    const bounds = frame.getBoundingClientRect()
    if (bounds.top < 0 || bounds.bottom > innerHeight) frame.scrollIntoView({ block: 'nearest' })
  }
  function forward(chooseYes = true) {
    if (step === 4) yesFirst = chooseYes
    show((step + 1) % story.length)
  }
  next.onclick = () => forward()
  other.onclick = () => {
    next.focus({ preventScroll: true })
    forward(false)
  }
  back.onclick = () => show(step - 1)
  $('proof-reset').onclick = () => show(0)
  chapters.forEach((button, i) => { button.onclick = () => show(starts[i]) })
  art.onclick = event => {
    const button = event.target.closest('button')
    if (!button) return
    pause()
    const choice = [...button.parentElement.children].indexOf(button)
    if (step === 10) endless = choice === 1
    else if (step === 12) onlyOnes = choice === 1
    else sample = choice
    renderArt(story[step].draw)
    art.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
  }
  $('proof').addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
    if (event.key === 'ArrowLeft' && step > 0) show(step - 1)
    else if (event.key === 'ArrowRight' && step < story.length - 1) forward(event.target !== other)
    else return
    event.preventDefault()
  })
  show(0, true)
}
