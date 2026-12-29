(() => {
  const { $, mount, solve, icon, ruleTable } = window.workshop
  const dot = '<i class="ink-dot" aria-hidden="true"></i>'
  const dash = '<i class="ink-dash" aria-hidden="true"></i>'
  const tape = (symbols, slots = symbols.length) => {
    const marks = [...symbols.slice(-slots)]
    const description = marks.map(c => c === '.' ? 'dot' : 'dash').join(', ')
    return `<div class="signal-tape" role="img" aria-label="${description || 'Blank tape'}">
      ${Array.from({ length: slots }, (_, i) =>
        `<span class="${i === marks.length - 1 ? 'latest' : ''}">${marks[i] ? marks[i] === '.' ? dot : dash : ''}</span>`).join('')}</div>`
  }
  const key = `<svg class="sounder" viewBox="0 0 510 176" aria-hidden="true">
    <defs>
      <linearGradient id="oak" x2="0" y2="1">
        <stop stop-color="#cd8249"/><stop offset=".18" stop-color="#9c5e33"/><stop offset=".78" stop-color="#673617"/><stop offset="1" stop-color="#432b18"/>
      </linearGradient>
      <linearGradient id="housing" x2="0" y2="1">
        <stop stop-color="#657865"/><stop offset=".38" stop-color="#465b4f"/><stop offset="1" stop-color="#2f4037"/>
      </linearGradient>
      <linearGradient id="alloy">
        <stop stop-color="#864a24"/><stop offset=".18" stop-color="#e0a549"/><stop offset=".36" stop-color="#ffe9a1"/>
        <stop offset=".65" stop-color="#d69738"/><stop offset="1" stop-color="#98632c"/>
      </linearGradient>
      <g id="terminal" stroke="#674624" fill="url(#alloy)" stroke-width="1.7">
        <rect x="-7" y="-35" width="14" height="38"/><rect x="-13" y="-29" width="26" height="9" rx="3"/>
        <rect x="-14" y="-44" width="28" height="13" rx="3"/><rect x="-16" y="-5" width="32" height="9" rx="3"/>
      </g>
    </defs>
    <ellipse cx="255" cy="158" rx="230" ry="12" fill="#714719" opacity=".15"/>
    <g stroke="#46351e" stroke-width="2">
      <rect x="34" y="126" width="444" height="32" fill="url(#oak)" rx="9"/>
      <rect x="41" y="113" width="430" height="21" rx="7" fill="#b4723f"/>
      <path d="M56 126h400M49 142h403" stroke="#e9b875" opacity=".52"/>
      <rect x="66" y="94" width="376" height="26" fill="url(#housing)" rx="6"/>
      <rect x="171" y="82" width="171" height="14" fill="url(#alloy)" rx="4"/>
      <rect x="103" y="58" width="18" height="40" fill="url(#alloy)" rx="2"/>
      <path d="M311 93v-7l-10-3 20-5-20-4 20-5-10-3v-6" fill="none" stroke="#5d675c" stroke-width="4"/>
      <g id="key-arm">
        <rect x="104" y="44" width="314" height="16" rx="4" fill="url(#alloy)"/>
        <rect x="391" y="19" width="18" height="28" fill="url(#alloy)"/>
        <path d="M360 16Q361 4 402 4T445 16V26Q402 34 360 26Z" fill="url(#housing)"/>
        <path d="M370 14q15-9 47-5" fill="none" stroke="#dfebdd" stroke-width="3" opacity=".68"/>
        <rect x="391" y="60" width="17" height="12" fill="url(#alloy)"/>
      </g>
      <path d="M205 89V50a32 32 0 0 1 64 0v39Z" fill="url(#housing)"/>
      <circle cx="237" cy="51" r="20" fill="url(#alloy)"/>
      <circle cx="237" cy="51" r="11" fill="#a2a795"/><path d="m231 57 12-12" stroke-width="3"/>
      <rect x="383" y="85" width="32" height="10" fill="url(#alloy)" rx="3"/>
      <use href="#terminal" x="157" y="44"/><use href="#terminal" x="66" y="112"/>
    </g>
  </svg>`
  const questions = [
    ['..', 'There can be zero dashes. Two dots are enough.'],
    ['.--.-', 'The second dot closed the message. There is a spare dash.'],
    ['.----.', 'Only dashes lie between the two dots. Four works just as well as one.'],
  ]
  mount({
    question: 'A message starts and ends with a dot. Any number of dashes can go between them. Can a reader check the message without counting?',
    goal: `<div class="pattern" role="img" aria-label="Dot, zero or more dashes, dot">${dot}<span>${dash}${dash}${dash}</span>${dot}</div><strong>Dot · zero or more dashes · dot</strong>`,
    label: 'Signal reader',
    art: `<div class="message-roll" id="received"></div>${key}
      <div class="signal-keys"><button class="metal-button" data-input="dot">${dot}Dot</button>
      <button class="metal-button" data-input="dash">${dash}Dash</button></div>`,
    paint({ state, log, animate }) {
      const current = log.slice(-8).map(x => x.event === 'dot' ? '.' : '-').join('')
      $('received').innerHTML = tape(current, 8)
      if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        $('key-arm').animate([{transform:'rotate(0)'},{transform:'rotate(4.5deg)'},{transform:'rotate(0)'}], 300)
        $('received').firstElementChild.animate([{transform:'translateX(6%)'},{transform:'translateX(0)'}], 250)
      }
      const readout = `<div class="stations">${['start','middle','match'].map((s, i) =>
        `<span class="${s === state ? 'current' : ''}">${['Start', 'Inside', 'Match'][i]}</span>`).join(icon('arrow'))}</div>`
      if (state === 'start') return ['Send a dot.', 'The reader needs a dot to open the message. Try it, then send a few dashes.', readout]
      if (state === 'miss') return ['No match.', log[0].event === 'dash' ? 'A dash came first. Adding more marks cannot fix the beginning. Try Start over.'
        : 'A second dot finished the message. Anything after that spoils the match. Go back to remove the extra marks.', '<strong>Miss · outside the pattern</strong>']
      if (state === 'match') return ['It matches.', log.length === 2 ? 'The two dots touch. Zero dashes is allowed.' :
        'A dot at each end and only dashes inside. Try again with just two dots.', readout]
      return [log.length === 1 ? 'You’re inside.' : 'Still inside.', log.length === 1
        ? 'A dash keeps you here. A dot finishes the message. Try either one.'
        : 'Every dash takes the reader back to this same state. One dot will finish the message.', readout]
    },
    rules: {
      title: 'The loop and the star',
      draw: ({ state }) => '<p>Call a dot A and a dash B. Today we write <strong>AB*A</strong>. The star means you may repeat B as often as you like, including zero times. Follow the Dash column from Inside.</p>' + ruleTable(state) +
        '<p>The reader checks the entire message. The strip shows the last eight marks.</p>',
    },
    paper: {
      title: 'Kleene’s 1951 report',
      text: 'Stephen Kleene showed that patterns built by choosing, joining and repeating can be recognized by finite machines, and vice versa. His 1951 report appeared in book form in 1956. The telegraph example and notation here are ours.',
      url: 'https://www.cs.cmu.edu/~cdm/resources/Kleene1951.pdf',
      link: 'Read section 7 on regular events, p. 46',
    },
    terms: {
      Pattern: 'A rule for deciding which complete messages count.',
      State: 'What the reader needs to remember, such as whether the first dot has arrived.',
      Loop: 'An input that brings you back to the same state. Here a dash loops while you are inside.',
      'Kleene star': 'Zero or more repetitions of the part immediately before the star.',
      Match: 'The entire input follows the pattern when you stop reading.',
    },
    puzzles: questions.map(([symbols, why]) => ({
      title: 'Does this message match?',
      hint: 'Check the whole strip. Dashes can go only between the two dots.',
      visual: tape(symbols),
      options: ['Match', 'Miss'],
      correct: solve([...symbols].map(s => s === '.' ? 'dot' : 'dash')) === 'match' ? 'Match' : 'Miss',
      why, retry: symbols.length === 2 ? 'How few dashes are allowed?' : 'Look at the very last mark.',
    })),
  })
})()
