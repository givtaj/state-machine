(() => {
  const { $, mount, solve, icon, ruleTable, names, inputs } = window.workshop
  const { outputs } = window.instrument
  const angles = { q1: -60, q2: -20, q3: 20, q4: 60 }
  const lamp = (state, title = names[state]) => `<span class="probe-lamp ${state}"><i></i>${title}</span>`
  const dial = `<svg class="meter-face" viewBox="0 0 540 225" aria-label="A pointer shows the state. Only position Q4 lights the lamp." role="img">
    <defs>
      <linearGradient id="bakelite" x2="0" y2="1"><stop stop-color="#455853"/><stop offset="1" stop-color="#263630"/></linearGradient>
      <linearGradient id="dial-face" x2="0" y2="1"><stop stop-color="#d7ccaf"/><stop offset=".18" stop-color="#fff9e7"/><stop offset="1" stop-color="#f6edd1"/></linearGradient>
      <linearGradient id="rim" x2="0" y2="1"><stop stop-color="#d2c49d"/><stop offset=".53" stop-color="#a4977c"/><stop offset="1" stop-color="#655842"/></linearGradient>
      <radialGradient id="bulb-off" cx=".35" cy=".2"><stop stop-color="#8d7e63"/><stop offset="1" stop-color="#463f32"/></radialGradient>
      <radialGradient id="bulb-on"><stop stop-color="#fffdda"/><stop offset=".64" stop-color="#ffdc71"/><stop offset="1" stop-color="#f99637"/></radialGradient>
    </defs>
    <rect x="3" y="12" width="534" height="210" rx="23" fill="#192b24"/>
    <rect x="3" y="3" width="534" height="210" rx="23" fill="url(#bakelite)" stroke="#1b2b24" stroke-width="3"/>
    <rect x="27" y="25" width="338" height="165" rx="13" fill="url(#rim)" stroke="#14291e" stroke-width="3"/>
    <rect x="35" y="33" width="322" height="149" rx="7" fill="url(#dial-face)" stroke="#4e4b40" stroke-width="2"/>
    <path d="M114 121A95 95 0 0 1 278 121" stroke="#afa48a" stroke-width="1.5" fill="none"/>
    <g transform="translate(196 168)" stroke="#514d3e" stroke-width="2">
      ${Array.from({ length: 25 }, (_,i) => `<path transform="rotate(${(i-12)*5})" d="M0 -95v${i % 8 ? 5 : 12}"/>`).join('')}
      ${Object.entries(angles).map(([id,a]) => `<text class="dial-label dial-${id}" transform="rotate(${a}) translate(0 -116) rotate(${-a})"
        y="9" stroke="none" fill="#363831" font-weight="680" text-anchor="middle" font-size="24">${names[id]}</text>`).join('')}
      <g id="needle"><path d="M0-102 5 1H-5Z" fill="#b63f21" stroke="#90351d"/></g>
      <circle r="13" fill="#34453a"/><circle r="7" fill="url(#rim)" stroke="#24352d"/>
    </g>
    <circle cx="451" cy="93" r="52" fill="url(#rim)" stroke="#162720" stroke-width="3"/>
    <circle id="probe-light" cx="451" cy="93" r="41" fill="url(#bulb-off)" stroke="#343227" stroke-width="5"/>
    <path d="M424 82Q430 65 449 65" stroke="#fffbeb" opacity=".58" stroke-width="7" fill="none" stroke-linecap="round"/>
    <text id="lamp-name" x="451" y="181" text-anchor="middle" font-size="21" font-weight="600" letter-spacing="2" fill="#faf6e5">OFF</text>
  </svg>`

  const mystery = [
    ['q1', 'q2', 'zero', 'q1'],
    ['q1', 'q3', 'one', 'q3'],
    ['q2', 'q3', 'zero', 'q2'],
  ]
  mount({
    question: 'Can you tell what’s inside a sealed box just by pressing buttons? Try Edward Moore’s experiment with the dial visible, then with it covered.',
    goal: `<div class="probe-line">${Object.keys(names).map(s => lamp(s)).join('')}</div>
      <strong>Four positions · only Q4 lights up</strong>`,
    label: 'Machine A · state and output',
    art: `${dial}<div class="probe-keys" aria-label="Input" role="group">
      <button class="metal-button" data-input="zero">0</button>
      <button class="metal-button" data-input="one">1</button></div>`,
    paint({ state, last, done }) {
      $('needle').style.transform = `rotate(${angles[state]}deg)`
      $('lamp-name').textContent = outputs[state].toUpperCase()
      const options = Object.keys(inputs).map(event => {
        const to = solve([event], state)
        return `<span class="probe-way">${inputs[event]}${icon('arrow')}${lamp(to)}</span>`
      })
      const choices = `<small>From ${names[state]}, press</small><div class="probe-choices">${options.join('')}</div>`
      if (done) return ['Q4 always lights up.', 'You reached Q4 once with 0 and once with 1. In a Moore machine the position alone decides what you see.', choices]
      if (!last) return ['Press 0 to light it.', 'The needle starts at Q1. Button 0 will move it to Q4, the only position where the light stays on.', choices]
      const text = {
        q1: 'The needle is back at the start. Only 0 will take you straight to the light.',
        q2: 'Both buttons lead to a dark position. Try 1 to reach Q3.',
        q3: 'Both buttons now lead to Q4. Either one will light the lamp.',
        q4: 'The light stays on as long as the needle points here. Either button now sends you to Q2.',
      }
      return [`${names[state]} · lamp ${outputs[state].toLowerCase()}.`, text[state], choices]
    },
    rules: {
      title: 'See Moore’s original table',
      draw: ({ state }) => '<p>Start on the highlighted row. Follow the button column to a new row. Read the lamp from that new row.</p>' +
        ruleTable(state) + '<p>In Lesson 8 a press delivered a ticket or a refund. In this box, the lamp belongs to the position itself. It has a value even before the first press.</p>',
    },
    paper: {
      title: 'Moore’s 1956 experiment',
      text: 'Edward F. Moore described experiments for telling hidden states apart. These are his exact transitions for Machine A. We use a lamp for output 1 and darkness for 0. The dial lets you see what his experimenter had to infer.',
      url: 'https://www.cs.cmu.edu/~cdm/resources/Moore1956-gedanken-experiments.pdf#page=6',
      link: 'See Machine A on page 134',
    },
    terms: {
      State: 'The position of the needle. The real question is whether you could infer it with the dial covered.',
      Output: 'The lamp. On means 1 and off means 0.',
      'Moore machine': 'A machine whose current state alone tells you its output.',
      Experiment: 'A series of button presses and observations that can tell two hidden starting states apart.',
    },
    puzzles: mystery.map(([first, second, input, start]) => {
      const to = solve([input], start)
      const other = first === start ? second : first
      return {
        title: 'Where did it start?',
        hint: `The dial is covered. The box started in ${names[first]} or ${names[second]}. You pressed ${inputs[input]}.`,
        visual: `<div class="probe-test">${lamp(start, 'Off')}${icon('arrow')}<span class="tile">Press ${inputs[input]}</span>${icon('arrow')}${lamp(to, outputs[to])}</div>`,
        options: [names[first], names[second]], correct: names[start],
        why: `${names[start]} goes to ${names[to]}. From ${names[other]} the same press goes to ${names[solve([input],other)]}.`,
        retry: `Compare column ${inputs[input]} in the table above. Only Q4 turns the light on.`,
      }
    }),
  })
})()
