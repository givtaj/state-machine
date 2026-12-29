(() => {
  const { $, mount, strip, grid, solve, inputs } = window.workshop
  const { demo } = window.instrument
  const order = ['locked', 'first', 'second', 'third', 'open']
  const keys = demo.map(input => inputs[input])
  const prompts = [
    ['Start with C.', 'A relay is a switch that can stay on. Press C and watch the first one light up.'],
    ['C is still in memory.', 'You let go, but the first light stayed on. Now B can switch on the next relay.'],
    ['Two keys together.', 'The lock remembers C, then B. Use the A + C key to press both at once.'],
    ['One more key.', 'Three lights are on. D can now pull the bolt out of the catch.'],
    ['The bolt slides free.', 'D worked because the first three steps were right. Try pressing D first after a reset.'],
  ]
  const hardware = `<svg class="lock-face" viewBox="0 0 540 170" role="img" aria-label="Four step lights beside a sliding brass bolt">
    <defs>
      <linearGradient id="pin" x2="0" y2="1">
        <stop stop-color="#805325"/><stop offset=".18" stop-color="#e4b760"/><stop offset=".33" stop-color="#fff0b5"/>
        <stop offset=".58" stop-color="#cf8e3c"/><stop offset=".83" stop-color="#a2652e"/><stop offset="1" stop-color="#d19957"/>
      </linearGradient>
      <linearGradient id="socket" x2="0" y2="1">
        <stop stop-color="#a8b7a3"/><stop offset=".28" stop-color="#e0e2c7"/><stop offset=".65" stop-color="#839283"/><stop offset="1" stop-color="#5a6c5e"/>
      </linearGradient>
      <radialGradient id="shine" cx=".35" cy=".27"><stop stop-color="#ffffe9"/><stop offset=".4" stop-color="#ffe999"/><stop offset="1" stop-color="#e99c26"/></radialGradient>
      <g id="screw"><circle r="6.5" fill="url(#socket)" stroke="#27362e"/><path d="M-3.5 2.5 3.5-2.5" stroke="#424c42" stroke-width="2"/></g>
    </defs>
    <g fill="#20362e" stroke="#abb59c" stroke-width="1">
      <rect x="10" y="12" width="297" height="142" rx="10"/><rect x="322" y="12" width="207" height="142" rx="10"/>
    </g>
    <g fill="#fff5da" font-size="16" font-weight="620" letter-spacing="3.3" text-anchor="middle">
      <text x="159" y="43">RELAYS</text><text x="426" y="43" id="lock-state"></text>
    </g>
    ${keys.map((key,i) => `<g transform="translate(${58 + 67*i},85)" id="relay-${i}">
      <circle r="25" fill="url(#pin)" stroke="#141e1a" stroke-width="2"/>
      <circle class="glass" r="19.5" fill="#39433b" stroke="#171e19" stroke-width="4"/>
      <path d="M-11-3Q-9-11-2-11" fill="none" stroke="#fffde3" stroke-width="4" opacity=".52" stroke-linecap="round"/>
      <text x="0" y="51" fill="#fffae7" text-anchor="middle" font-size="20" font-weight="550">${key}</text>
    </g>`).join('')}
    <g stroke="#191d19" stroke-width="2">
      <rect x="335" y="80" width="177" height="26" rx="10" fill="#17261e"/>
      <g id="lock-bolt"><rect x="398" y="80" width="110" height="24" rx="4" fill="url(#pin)"/>
        <rect x="404" y="65" width="12" height="55" rx="4" fill="url(#pin)"/></g>
      <rect x="429" y="56" width="38" height="74" rx="4" fill="url(#socket)"/>
      <rect x="485" y="56" width="30" height="74" rx="4" fill="url(#socket)"/>
      <path d="M429 76h38M429 111h38M485 76h30M485 111h30" stroke="#425349"/>
    </g>
    ${[448,500].flatMap(x=>[66,120].map(y=>`<use href="#screw" x="${x}" y="${y}"/>`)).join('')}
  </svg>`

  const tests = [
    [['c', 'b', 'ac'], 'D', 'The first three relays are ready. D releases the bolt.'],
    [['c', 'b'], 'C', 'C alone misses the pair. Both keys must go down together.'],
    [['c', 'b', 'ac'], 'E', 'E is a decoy. Only D can finish this combination.'],
  ]
  mount({
    question: 'Claude Shannon designed a lock with five buttons. How can it remember which ones you pressed, and in what order?',
    goal: strip(keys) + '<strong>The combination · A and C together</strong>',
    label: 'Electric lock',
    art: `<div class="lock-case">${hardware}
      <div class="lock-keys" role="group" aria-label="Press a key or the pair">
        ${Object.entries(inputs).map(([event, name]) =>
          `<button class="metal-button" data-input="${event}" aria-label="${event === 'ac' ? 'A and C together' : name}">${name}</button>`).join('')}
      </div></div>`,
    paint({ state, log, last }) {
      const alarm = state === 'alarm'
      const count = alarm ? log.length - 1 : order.indexOf(state)
      $('lock-state').textContent = alarm ? 'ALARM' : state === 'open' ? 'OPEN' : 'LOCKED'
      keys.forEach((_, i) => $('relay-' + i).classList.toggle('on', i < count))
      const readout = `<small>${alarm ? 'Keys you tried' : 'Your combination'}</small>` +
        strip(keys.map((_, i) => log[i] ? inputs[log[i].event] : ' · '), log.length - 1)
      if (alarm) return ['The alarm went off.', `You pressed ${inputs[last.event]}. The lock expected ${keys[count]}. Go back one step to try again.`, readout]
      return [...prompts[count], readout]
    },
    rules: {
      title: 'What the relays remember',
      draw: ({ state }) => grid(['Lights on', 'Press', 'Result'], keys.map((key,i) =>
        [String(i), key, i < 3 ? 'Light ' + (i + 1) + ' turns on' : 'Bolt opens']), String(order.indexOf(state))) +
        '<p>A different key sets off the alarm. Use Start over to clear the alarm or lock the door again.</p>',
    },
    paper: {
      title: 'Shannon’s 1937 design',
      text: 'Claude Shannon used algebra to design circuits from switches. His MIT manuscript, signed in August 1937, gives this exact combination. He allowed a short delay for A and C. Here one key sends the pair. The lights show your progress.',
      url: 'https://fab.cba.mit.edu/classes/862.16/notes/computation/Shannon-1937.pdf#page=56',
      link: 'Read the electric lock design, pp. 55–57',
    },
    terms: {
      Relay: 'An electrically operated switch. One relay can enable the next.',
      State: 'How much of the combination the lock remembers, or whether the alarm has gone off.',
      Input: 'One press. A and C together count as one input.',
    },
    puzzles: tests.map(([before, key, why]) => {
      const open = solve([...before, key.toLowerCase()]) === 'open'
      return {
        title: 'Open or alarm?',
        hint: `Start with the door locked. The last key you press is ${key}.`,
        visual: strip([...before.map(x => inputs[x]), key], before.length),
        options: ['Open', 'Alarm'], correct: open ? 'Open' : 'Alarm',
        why, retry: 'Compare the keys with C → B → A+C → D from the start.',
      }
    }),
  })
})()
