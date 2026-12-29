(() => {
  const { $, mount, solve, icon, ruleTable, names, inputs } = window.workshop
  const { outputs } = window.instrument
  const coin = '<span class="fare-coin" aria-label="One coin">1</span>'
  const ticket = '<span class="fare-ticket"><span>Admit one</span></span>'
  const price = `<div class="price">${coin}${coin}${icon('arrow')}${ticket}</div>`
  const face = `<div class="dispenser">
    <div class="vend-case">
      <div class="fare-sign">Tickets<span>2 coins</span></div>
      <div class="fare-counter"><div class="fare-window"><b id="balance">0</b></div>Saved</div>
      <div class="fare-slot" aria-hidden="true"><div>${coin}</div></div>
      <div class="fare-tray">
        <span id="tray-label">Collection tray</span>
        <div id="dropped"></div>
      </div>
    </div>
    <div class="vend-keys">
      <button class="metal-button" data-input="coin">${coin}Insert coin</button>
      <button class="metal-button" data-input="cancel">Cancel</button>
    </div>
  </div>`
  const describe = {
    coin: { empty: ['One coin saved.', 'Another coin will buy the ticket. Cancel will return the coin instead. Try either button.'],
      paid: ['Take your ticket.', 'The same button did two different things. With a coin already saved, it printed a ticket and cleared the balance.'] },
    cancel: { empty: ['Nothing to return.', 'The balance was zero. Insert a coin first, then try Cancel again.'],
      paid: ['A coin comes back.', 'The balance is zero again. This time you got a refund. The button you chose decided what came out.'] },
  }
  const transfer = (from, event, result) => `<div class="vend-rule">
    <span>${names[from]}</span><b>+</b><span>${inputs[event]}</span>${icon('arrow')}<strong>${result}</strong></div>`
  mount({
    question: 'A ticket costs two coins. Why does the same button do something different the second time? Try George Mealy’s idea on a ticket dispenser.',
    goal: price + '<strong>Two coins buy one ticket</strong>',
    label: 'Ticket dispenser',
    art: face,
    paint({ state, last, animate }) {
      $('balance').textContent = state === 'empty' ? '0' : '1'
      const output = last ? outputs[last.from][last.event] : 'Nothing'
      $('tray-label').hidden = output !== 'Nothing'
      $('dropped').innerHTML = output === 'Ticket' ? ticket : output === 'Refund' ? coin : ''
      if (animate && last?.event === 'coin' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.querySelector('.fare-slot .fare-coin').animate([
          { transform: 'translateY(-85%)', opacity: 0 },
          { transform: 'translateY(-55%)', opacity: 1, offset: .22 },
          { transform: 'translateY(60%)', opacity: 1 },
        ], 410)
      }
      if (!last) return ['Put in a coin.', 'The window shows how many coins are saved. Watch the tray below it when you press the button.',
        '<small>What decides the result?</small><strong>Saved coins + the button you press</strong>']
      return [...describe[last.event][last.from], '<small>On that press</small>' + transfer(last.from, last.event, output)]
    },
    rules: {
      title: 'What comes out on each press?',
      draw: ({ state }) => '<p>Each box shows <strong>new balance / what comes out</strong>. From 1 saved, both buttons take you to zero. Look at the different outputs.</p>' + ruleTable(state) +
        '<p>The tray shows the latest delivery. The machine remembers only the balance.</p>',
    },
    paper: {
      title: 'Mealy’s 1955 design',
      text: 'George Mealy described circuits by labeling each change with an input and an output. In a Mealy machine, what comes out depends on the state before the press and on the press itself. The ticket dispenser is our example.',
      url: 'https://doi.org/10.1002/j.1538-7305.1955.tb03788.x',
      link: 'Open Mealy’s paper',
    },
    terms: {
      State: 'How much the machine has saved, zero coins or one.',
      Input: 'Insert a coin or press Cancel.',
      Output: 'What the machine gives you on a press. It may give you nothing.',
      'Mealy machine': 'A machine whose output depends on the current state and the input together.',
      Transition: 'One step, such as going from one coin to zero and handing out a ticket.',
    },
    puzzles: [
      [['coin'], 'cancel', 'A saved coin comes back when you cancel.'],
      [['coin', 'cancel'], 'coin', 'After the refund the next coin only fills the balance.'],
      [['coin', 'coin', 'coin'], 'coin', 'One was saved. The next one pays for a ticket.'],
    ].map(([before, key, why]) => {
      const start = solve(before)
      return {
        title: 'What lands in the tray?',
        hint: 'Use the starting balance shown here. Predict the result of just this press.',
        visual: transfer(start, key, '?'),
        options: ['Ticket', 'Refund', 'Nothing'], correct: outputs[start][key],
        why, retry: key === 'cancel' ? 'Is there a coin to give back?' : 'A ticket takes two coins in all.',
      }
    }),
  })
})()
