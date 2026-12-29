(() => {
  const $ = id => document.getElementById(id)
  window.resources.bindPhotos()

  // Match the opening puzzle in Exhibit 01. The first click fills its missing 1.
  const pencil = window.Turing.create()
  const start = 6
  for (let i = 0; i < start; i++) pencil.step()
  const digits = $('digits')
  const lamps = [...$('lamps').children]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const stroke = { duration: 440, easing: 'cubic-bezier(.32,.08,.23,1)' }

  function paint() {
    digits.replaceChildren()
    for (let position = -8; position < 0; position++) {
      const value = pencil.cell(pencil.steps + position)
      if (value === null) continue
      const mark = document.createElementNS('http://www.w3.org/2000/svg', 'text')
      mark.setAttribute('x', 400 + position * 48)
      mark.setAttribute('y', '281')
      mark.textContent = value
      digits.append(mark)
    }
    const index = window.Turing.rows.findIndex(row => row.from === pencil.state)
    lamps.forEach((lamp, i) => lamp.classList.toggle('on', i === index))
    $('turn').style.setProperty('--rotation', (pencil.steps - start) * 22.5 + 'deg')
  }

  $('turn').onclick = () => {
    const { write, to } = pencil.step()
    paint()
    const next = window.Turing.rows.find(row => row.from === to)
    $('press-note').textContent = write === null
      ? `Left a space. Next, write ${next.write}.`
      : `Wrote ${write}. Next, leave a space.`
    if (reduced.matches) return
    const skip = write === null
    if (!skip) {
      $('stylus').animate([{ transform: 'none' }, { transform: 'translateY(17px)' }, { transform: 'none' }], 205)
      digits.lastElementChild.animate([{ opacity: 0 }, { opacity: 0, offset: .47 }, { opacity: 1 }], 175)
    }
    $('feed').animate([
      { transform: 'translateX(48px)' },
      { transform: 'translateX(48px)', offset: skip ? 0 : .46 },
      { transform: 'none' },
    ], stroke)
  }
  paint()
})()
