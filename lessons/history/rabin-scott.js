(() => {
  const { $, mount, solve, ruleTable, names } = window.workshop
  const { paths } = window.instrument
  function tape(bits, reveal = true, width = 0) {
    return `<div class="bit-row" role="img" aria-label="${bits || 'Empty strip'}">${[...bits.padStart(width)].map((bit,i,all) =>
      `<span class="${reveal && i === all.length - 2 && bit !== ' ' ? 'tested' : ''}">${bit}</span>`).join('')}</div>`
  }
  const lines = [
    ['a', 'a', 'M48 89C-14 3 165 3 104 89'],
    ['a', 'b', 'M120 119H226'],
    ['b', 'c', 'M314 119H420'],
  ]
  const map = `<svg class="tracks" viewBox="0 0 540 215" role="img" aria-label="A keeps reading, and also starts B on a 1. B moves to C on the next digit. C has no way out.">
    <g fill="none" stroke="#babcae" stroke-width="9">
      ${lines.map(([from,to,d]) => `<g id="line-${from + to}"><path d="${d}"/><path class="travel" d="${d}"/></g>`).join('')}
    </g>
    <g fill="#4a564d"><path d="M92 75 110 67 104 93Z"/><path d="M205 108 228 119 205 130Z"/><path d="M399 108 422 119 399 130Z"/></g>
    <g font-size="21" font-weight="650" fill="#444d40" text-anchor="middle">
      <text x="76" y="58" font-size="19">0, 1</text>
      <text x="171" y="95">1</text><text x="365" y="95">0, 1</text>
    </g>
    ${['a','b','c'].map((node,i) => `<g transform="translate(${76 + i*194} 119)" id="node-${node}" class="path-node">
      <circle r="42" stroke="#506655" stroke-width="3" fill="#fffdf3"/>
      ${node === 'c' ? '<circle r="35" stroke="#506655" stroke-width="2.5" fill="none"/>' : ''}
      <text y="12" font-size="34" text-anchor="middle" font-weight="690">${node.toUpperCase()}</text>
      <text y="88" text-anchor="middle" fill="#414b40" font-weight="580" font-size="20">${['Read on','Saw a 1','One later'][i]}</text>
    </g>`).join('')}
  </svg>`

  function message(state, last) {
    if (!last) return ['Start with 1.', 'A reads every digit. On a 1 it also starts a second path at B. Press 1 to see both.']
    if (state === 'abc') return ['Three paths at once.', 'The earlier 1 reached C. The new 1 starts B again. Stop here and the second-to-last digit is a 1.']
    if (state === 'ac') return ['A path reached C.', 'The 1 that started B is now one place from the end. Stop here for a match. Try adding another 0.']
    if (state === 'ab' && last.from.includes('c')) return ['A fresh chance.', 'The old path at C ended. This new 1 starts another path at B. Add one more digit.']
    if (state === 'ab') return ['One digit, two paths.', 'A keeps reading. B marks this 1 as a candidate. The next digit will move B to C.']
    if (last.from.includes('c')) return ['The match slipped away.', 'C has no way out. A keeps reading, but the second-to-last digit is now 0. Try 1 followed by 0.']
    return ['Only A is active.', 'A 0 alone starts no new path. Send a 1 to let a second path begin.']
  }
  const questions = [
    ['1010', 'The third digit is 1. The last 0 moves its path to C.'],
    ['11001', 'The last 1 only starts a path. There is no digit after it yet.'],
    ['011', 'The middle 1 finishes at C while the last 1 starts another path at B.'],
  ]
  mount({
    question: 'Is the second-to-last digit a 1? You don’t know when the message will end. Try keeping more than one possibility alive.',
    goal: tape('10010') + '<strong>Look one place before the end</strong>',
    label: 'Possible paths',
    art: `<div id="bit-strip"></div>${map}
      <div class="bit-input"><button data-input="zero" class="metal-button">Add 0</button>
      <button data-input="one" class="metal-button">Add 1</button></div>`,
    paint({ state, log, last, animate, done }) {
      const bits = log.slice(-7).map(x => x.event === 'one' ? '1' : '0').join('')
      $('bit-strip').innerHTML = tape(bits, true, 7)
      for (const node of Object.keys(paths)) {
        const active = state.includes(node)
        $('node-' + node).classList.toggle('active', active)
        $('node-' + node).querySelector('text').textContent = node.toUpperCase() + (active ? '•' : '')
      }
      for (const [from,to] of lines) {
        const path = $('line-' + from + to)
        const used = Boolean(last && last.from.includes(from) && paths[from][last.event].includes(to))
        path.classList.toggle('used', used)
        if (animate && used && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          path.lastElementChild.animate([{ strokeDashoffset: 56 }, { strokeDashoffset: 0 }], 480)
        }
      }
      const result = bits.length < 2 ? 'Need two digits' : state.includes('c') ? 'Match' : 'No match'
      const readout = `<small>If the message ends here</small><div class="path-result">
        <b>${names[state]}</b> <span class="${state.includes('c') ? 'accepted' : ''}">${result}</span></div>`
      if (done) return ['One group, one state.', 'A and C are active. The machine can remember them together as one state. Open the table below to see all four groups.', readout]
      return [...message(state, last), readout]
    },
    rules: {
      title: 'Follow every path in one machine',
      draw: ({ state }) => '<p>One path can split. A stays at A, and on 1 also starts B. B goes to C on either digit. C ends on the next digit. A message matches if any path is at C when you stop.</p>' +
        '<p>Give each group of active letters a single row. Now each digit has just one next row. This is the machine running the drawing.</p>' + ruleTable(state) +
        '<p>The strip keeps the last seven digits in view. The machine needs only the highlighted row.</p>',
    },
    paper: {
      title: 'Rabin and Scott’s 1959 proof',
      text: 'Michael Rabin and Dana Scott proved that a finite machine with several possible moves can be replaced by one with one move per input. The trick is to remember the whole set of possible states. Our digit puzzle illustrates their construction.',
      url: 'https://www.cs.cmu.edu/~cdm/resources/RabinScott1959.pdf#page=7',
      link: 'Read section 5 on nondeterminism',
    },
    terms: {
      Path: 'One possible route through the letters as the machine reads a message.',
      Nondeterminism: 'One input can allow several moves. Keep every possibility.',
      'Accepting state': 'The double circle, C. At least one path must end here to get a match.',
      'Subset construction': 'Use the whole group of active letters as one state of a new machine.',
    },
    puzzles: questions.map(([bits, why]) => ({
      title: 'Is a path at C?',
      hint: 'Stop at the end of the strip. Look one digit back from the right.',
      visual: tape(bits, false),
      options: ['At C', 'No path at C'],
      correct: solve([...bits].map(b => b === '1' ? 'one' : 'zero')).includes('c') ? 'At C' : 'No path at C',
      why, retry: 'Cover the last digit. Is the digit beside it a 1?',
    })),
  })
})()
