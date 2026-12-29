(() => {
  const { $, mount, solve, ruleTable, grid, names } = window.workshop
  const { reduced } = window.instrument
  const lamp = `<svg class="call-lamp" viewBox="0 0 510 181" aria-hidden="true">
    <defs>
      <linearGradient id="frame" x2="0" y2="1"><stop stop-color="#b2bbaa"/><stop offset=".18" stop-color="#6b8677"/>
        <stop offset="1" stop-color="#34493f"/></linearGradient>
      <linearGradient id="band" x2="0" y2="1"><stop stop-color="#ae752e"/><stop offset=".49" stop-color="#ffe2a1"/>
        <stop offset="1" stop-color="#885621"/></linearGradient>
      <radialGradient id="lamp-off" cx=".35" cy=".27" r=".72"><stop stop-color="#91a193"/><stop offset="1" stop-color="#405448"/></radialGradient>
      <radialGradient id="lamp-on" cx=".46" cy=".44" r=".62"><stop stop-color="#fffad5"/><stop offset=".62" stop-color="#ffd559"/><stop offset="1" stop-color="#ec7a29"/></radialGradient>
      <radialGradient id="halo"><stop stop-color="#ffce51" stop-opacity=".63"/><stop offset="1" stop-color="#ffe574" stop-opacity="0"/></radialGradient>
    </defs>
    <g fill="none" stroke="#adad9f" stroke-linecap="round" stroke-linejoin="round" stroke-width="8">
      <path id="line-a" d="M75 176V98Q75 76 99 76H216"/><path id="line-b" d="M435 176V98Q435 76 411 76H294"/>
      <path d="M255 131V176" stroke-dasharray="3 12" stroke-width="5"/>
    </g>
    <g fill="#283a32"><circle cx="75" cy="173" r="7"/><circle cx="435" cy="173" r="7"/><circle cx="255" cy="173" r="6"/></g>
    <circle class="lamp-halo" cx="255" cy="77" r="93" fill="url(#halo)"/>
    <rect x="187" y="12" width="136" height="132" rx="26" fill="#24342d"/>
    <rect x="187" y="8" width="136" height="130" rx="26" fill="url(#frame)" stroke="#314439" stroke-width="2.5"/>
    <circle cx="255" cy="73" r="53" fill="url(#band)" stroke="#4a3e22" stroke-width="2"/>
    <circle class="lamp-glass" cx="255" cy="73" r="43" fill="url(#lamp-off)" stroke="#354235" stroke-width="4"/>
    <path d="M229 63Q236 45 255 44" fill="none" stroke="#fff9de" stroke-width="6" stroke-linecap="round" opacity=".69"/>
    <text id="lamp-word" x="255" y="85" font-size="24" font-weight="760" text-anchor="middle" fill="#fffdf3">OFF</text>
    ${[[206,28],[304,28],[206,118],[304,118]].map(([x,y]) =>
      `<g transform="translate(${x} ${y})" stroke="#344940"><circle r="5" fill="#9faea3"/><path d="M-3 2 3-2" stroke-width="2"/></g>`).join('')}
  </svg>`
  let folded = false
  const questions = [
    { rows: [['Via A', 'On', 'Off'], ['Via B', 'On', 'Off']], why: 'Yes. Both stay on until Clear, then both go off.' },
    { rows: [['Via A', 'On', 'Off'], ['Via B', 'On', 'On']], why: 'Clear separates them. Only the first lamp would go out.' },
    { rows: [['Via A', 'Amber', 'Off'], ['Via B', 'Blue', 'Off']], why: 'The color already tells the two states apart.' },
  ]
  mount({
    question: 'Two call buttons share one lamp. If you only need to know that someone called, do you have to remember which button they pressed?',
    goal: `<div class="fold-goal"><div><span>On via A</span><span>On via B</span></div>
      <svg viewBox="0 0 60 64" aria-hidden="true"><path d="M1 8C32 8 15 32 41 32H55M1 56C32 56 15 32 41 32M49 25l8 7-8 7"/></svg>
      <span>On</span></div><strong>Two ways in · one memory</strong>`,
    label: 'Call light',
    art: `${lamp}<div class="call-keys">
      <button class="metal-button" data-input="a">Call A</button>
      <button class="metal-button" data-input="clear">Clear</button>
      <button class="metal-button" data-input="b">Call B</button></div>
      <button id="fold-rows" aria-pressed="false">Merge the two On rows</button>`,
    setup({ show, pause }) {
      $('fold-rows').onclick = () => {
        pause()
        folded = !folded
        show()
      }
    },
    reset() { folded = false },
    paint({ state, log, last }) {
      const on = state !== 'idle'
      const shared = solve(log.map(x => x.event), 'idle', reduced.definition)
      const rows = folded ? reduced.names : names
      const selected = folded ? shared : state
      $('lamp-word').textContent = on ? 'ON' : 'OFF'
      $('fold-rows').setAttribute('aria-pressed', folded)
      $('fold-rows').textContent = folded ? 'Show the two On rows' : 'Merge the two On rows'
      $('line-a').classList.toggle('calling', last?.event === 'a')
      $('line-b').classList.toggle('calling', last?.event === 'b')
      const active = Object.entries(rows).map(([id,name]) =>
        `<span class="${selected === id ? 'selected' : ''}">${name}</span>`).join('')
      const readout = `<small>${folded ? '2 rows · merged' : '3 rows · original'}</small><div class="lamp-rows">${active}</div>`
      if (folded) return ['One row does both jobs.', 'Try either call button, then Clear. The same lamp works with just two rows, Off and On.', readout]
      if (!last) return ['Call from A.', 'Our first design has three rows. One for Off, one for a call from A and one for a call from B.', readout]
      if (last.event === 'clear') {
        const triedBoth = ['left', 'right'].every(from => log.some(s => s.from === from && s.event === 'clear'))
        if (triedBoth) return ['Both clear the same way.', 'The two On rows behave alike for every button. Merge them to try the smaller design.', readout]
        return ['The light is off.', last.from === 'idle' ? 'There was no call to clear. Press either call button.'
          : 'Clear erases the call. Try the other button. Will the lamp look any different?', readout]
      }
      if (last.from !== 'idle') return ['Still on.', 'Once lit, the lamp ignores more calls. Clear is the only button that can turn it off.', readout]
      return [`${last.event.toUpperCase()} lit the lamp.`, log.length === 1 ?
        'Try the other button while the lamp is lit. Watch which row stays selected.' :
        'It looks just the same. Clear will turn it off again. Try merging the two On rows.', readout]
    },
    rules: {
      title: 'Compare the flow tables',
      draw: ({ state }) => '<p>Read along the highlighted row. Each button points to a new row. Both On rows stay lit on a call and go dark on Clear.</p>' +
        ruleTable(state) + '<p>Give both lit rows the same name. The only difference disappears.</p>' +
        ruleTable(state === 'idle' ? 'idle' : 'on', reduced),
    },
    paper: {
      title: 'Huffman’s 1954 method',
      text: 'David Huffman used flow tables to design circuits with memory. Comparing rows let designers remove redundant ones before building the circuit. Our call lamp illustrates a simple case with every button defined.',
      url: 'https://dspace.mit.edu/handle/1721.1/4804',
      link: 'Open MIT’s technical report 274',
    },
    terms: {
      State: 'A piece of memory that can change how a circuit reacts.',
      'Flow table': 'A grid. Find the current row, then follow the column for the button you pressed.',
      'Equivalent states': 'States that give the same visible results now and for every future sequence of presses.',
      Merge: 'Use one row in place of two that behave alike.',
    },
    puzzles: questions.map(({ rows, why }) => ({
      title: 'Can these rows merge?',
      hint: 'Imagine a different lamp. Calls leave its color alone. Clear is the only change it can make.',
      visual: grid(['Row', 'Light now', 'After Clear'], rows),
      options: ['Merge', 'Keep apart'],
      correct: rows[0].slice(1).every((x,i) => x === rows[1][i+1]) ? 'Merge' : 'Keep apart',
      why, retry: 'Check both columns. Does the light ever look different?',
    })),
  })
})()
