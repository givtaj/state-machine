(() => {
  const { $, mount, solve, grid } = window.workshop
  const bundles = { a: 'A only', b: 'B only', ab: 'A + B', abstop: 'Both + block' }
  const lines = [
    ['a', 'M56 56H124C202 56 200 112 262 112'],
    ['b', 'M56 214H119C184 214 215 160 260 155'],
    ['stop', 'M308 13V82'],
  ]
  function diagram() {
    return `<svg class="cell" viewBox="0 0 560 263" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <defs>
        <radialGradient id="tissue" cx=".49" cy=".5" r=".4">
          <stop stop-color="#fcfaf0"/><stop offset="1" stop-color="#b2c7af"/>
        </radialGradient>
        <radialGradient id="activecell"><stop stop-color="#fff5a4"/><stop offset="1" stop-color="#e09b39"/></radialGradient>
      </defs>
      <g stroke="#889881" stroke-width="2.2">
        <path d="M296 111Q288 75 250 64L236 42M250 64 222 61M281 83 277 40 256 26M277 48l10-25M248 62l-29-24"/>
        <path d="M324 103Q358 51 388 64L409 48M371 64l6-24M353 74l4-34-13-24M357 42l13-18M385 64l32 5M335 159l43 28 16 28 30 5M355 172l20 38-4 23M381 192l27-7M394 215l-3 15"/>
        <path d="M290 162Q276 193 259 200L242 226 219 230M258 200l-25-3M289 179l-5 40-28 25M284 214l14 24M314 175l10 34-4 36M324 207l21 21"/>
      </g>
      <g stroke="#5d7c68" stroke-width="2.4" fill="url(#tissue)">
        <path d="M304 89C315 99 337 84 354 57Q342 83 342 101C340 133 392 123 423 132L424 138C378 138 343 142 347 166L368 194Q323 154 322 181L323 206C310 170 290 160 264 196Q284 158 257 162L231 170Q260 149 264 140Q269 115 233 108C278 110 294 101 271 76Q289 93 304 89Z"/>
      </g>
      ${lines.map(([id,d]) => `<g class="wire" id="wire-${id}">
        <path d="${d}" stroke="#c3c6b7" stroke-width="10"/><path class="spark" d="${d}" stroke-width="5"/>
      </g>`).join('')}
      <g fill="#fdfcf4" stroke="#667669" stroke-width="2.5">
        <circle id="input-a" cx="48" cy="56" r="24"/><circle id="input-b" cx="48" cy="214" r="24"/>
        <circle cx="262" cy="112" r="7"/><circle cx="260" cy="155" r="7"/>
      </g>
      <path d="M295 85h26" stroke="#af3d25" stroke-width="7"/>
      <path id="out-wire" d="M383 135H479" stroke="#778679" stroke-width="8"/>
      <circle id="soma" cx="306" cy="134" r="32" fill="#ecf1de" stroke="#53725d" stroke-width="2.5"/>
      <circle cx="506" cy="135" r="39" fill="#fffdf3" stroke="#859181" stroke-width="2"/>
      <path id="out-signal" d="M480 135h52" stroke="#7b897d" stroke-width="4"/>
      <g fill="#293e30" text-anchor="middle" font-size="24" font-weight="680">
        <text x="48" y="64">A</text><text x="48" y="222">B</text>
        <text id="pulse-count" x="306" y="142">0/2</text>
        <text id="out-label" x="506" y="208" font-size="22">Quiet</text>
        <text x="262" y="27" fill="#963820" font-size="20">Block</text>
      </g>
    </svg>`
  }
  const wave = (key, result) => `<div class="pulse-slip" role="img" aria-label="${bundles[key]} produces ${result}">
    ${['a', 'b', 'stop'].map(channel => `<div><span class="pulse-dot ${key.includes(channel) ? 'live' : ''}"></span>${channel === 'stop' ? 'Block' : channel.toUpperCase()}</div>`).join('')}
    <b>→</b><strong>${result}</strong></div>`
  const examples = [
    ['a', 'b', 'Two separate beats never reach two signals on one beat.'],
    ['b', 'ab', 'A and B arrive together on the last beat. That reaches two.'],
    ['ab', 'abstop', 'The block wins even when both signals arrive.'],
  ]
  mount({
    question: 'Can two weak signals make one strong response? Warren McCulloch and Walter Pitts imagined a tiny switch that checks what arrives together.',
    goal: `<div class="threshold" aria-label="Two signals together produce a spike">
      <span>A</span><b>+</b><span>B</span><b>→</b>
      <svg viewBox="0 0 78 46" aria-hidden="true"><path d="M2 25h23l7-21 12 38 6-17h26"/></svg>
      </div><strong>Two at once make a pulse</strong>`,
    label: 'Model neuron · one beat per press',
    art: diagram() + `<div class="pulse-keys" role="group" aria-label="Send signals together">
      ${Object.entries(bundles).map(([key,title]) => `<button data-input="${key}" class="metal-button">${title}</button>`).join('')}</div>`,
    paint({ state, last, log, animate }) {
      const key = last?.event ?? ''
      const count = Number(key.includes('a')) + Number(key.includes('b'))
      const block = key.includes('stop')
      const fire = state === 'fire'
      for (const [channel] of lines) {
        const wire = $('wire-' + channel)
        wire.classList.toggle('live', key.includes(channel))
        if (animate && key.includes(channel) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          wire.lastElementChild.animate([{ strokeDashoffset: 42 }, { strokeDashoffset: 0 }], 390)
        }
      }
      $('pulse-count').textContent = block ? '×' : count + '/2'
      $('out-label').textContent = fire ? 'Fires' : 'Quiet'
      $('out-signal').setAttribute('d', fire ? 'M479 135h14l8-21 10 42 8-21h13' : 'M480 135h52')
      const readout = last ? '<small>Last beat</small>' + wave(key, fire ? 'Fires' : 'Quiet') : '<small>Threshold</small><strong>2 signals on the same beat</strong>'
      if (!key) return ['Start with A alone.', 'Each press lasts one beat. Watch the counter in the middle and the line on the right.', readout]
      if (block) return ['The block wins.', 'Two signals reached the cell. The red input stopped it from sending a pulse. Try A + B without the block.', readout]
      if (fire) return ['A pulse!', 'A and B arrived together. The count reached two, so the neuron fired. Try adding the block.', readout]
      return [log.length > 1 ? 'Still just one.' : 'One is too few.', log.length > 1
        ? 'Each beat starts fresh. Try A + B to send both on one beat.'
        : 'Only one signal arrived. Send ' + (key === 'a' ? 'B' : 'A') + ' alone on the next beat. Will it add up?', readout]
    },
    rules: {
      title: 'When does it fire?',
      draw: () => grid(['Together', 'Block', 'Response'], [
        ['Neither', 'Off', 'Quiet'], ['A or B alone', 'Off', 'Quiet'], ['A and B', 'Off', 'Fires'], ['Any signals', 'On', 'Quiet'],
      ]) + '<p>The counter starts over each beat. The display shows the response to the last group of inputs.</p>',
    },
    paper: {
      title: 'The 1943 model',
      text: 'McCulloch and Pitts asked how a network of simple cells could carry out logic. Their ideal cells had a fixed threshold and a blocking input could veto a pulse. Here we use a threshold of two and show the response after each beat.',
      url: 'https://www.cs.cmu.edu/~cdm/resources/McCullochPitts1943.pdf#page=4',
      link: 'Read the assumptions in the paper',
    },
    terms: {
      Neuron: 'Here, a model cell that either sends a pulse or stays quiet.',
      Beat: 'One interval in which the neuron checks all its inputs together.',
      Threshold: 'How many signals must arrive together to trigger a pulse.',
      Inhibition: 'The blocking signal. It can stop a pulse even when the threshold is met.',
      State: 'The cell’s last response. This single cell forgets earlier inputs on each beat.',
    },
    puzzles: examples.map(([first, last, why]) => ({
      title: 'Will it fire on beat two?',
      hint: 'Read the beats from left to right. Each box lasts one beat.',
      visual: `<div class="two-beats"><div><small>Beat 1</small>${bundles[first]}</div>→<div><small>Beat 2</small>${bundles[last]}</div></div>`,
      options: ['Fires', 'Quiet'], correct: solve([first, last]) === 'fire' ? 'Fires' : 'Quiet',
      why, retry: last.includes('stop') ? 'Check for a blocking signal.' : 'Count only the signals in the second box.',
    })),
  })
})()
