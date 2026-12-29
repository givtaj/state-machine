// Each group ends with a device. Additional portraits in the credits are links only.
import { readFileSync } from 'node:fs'

const commons = name => 'https://commons.wikimedia.org/wiki/File:' + name
const mit = id => 'https://mitmuseum.mit.edu/collections/object/GCP-' + id

const turing = {
  file: 'turing-1936', caption: 'Alan Turing, 1936',
  title: 'Alan Turing at Princeton, 1936',
  alt: 'Alan Turing in a suit and tie at Princeton in 1936',
  note: 'In the year of this photograph, Turing described a machine that could follow precise instructions, one step at a time.',
  source: commons('Alan_Turing_(1912-1954)_in_1936_at_Princeton_University_(b%26w).jpg'),
  credit: 'Unknown photographer, Princeton University Archives. Public domain in the US.',
}

const photos = {
  turing: [
    turing,
    {
      file: 'davey-2012', caption: 'Working model by Mike Davey, 2012 photo',
      title: 'A working model of the Turing machine',
      alt: 'Mike Davey’s working model with two reels of white tape and a writing head',
      note: 'Turing described an imaginary machine in 1936. Much later, Mike Davey built this version. The reel feeds a strip of white film past a marker that writes the digits.',
      source: commons('Turing_Machine_Model_Davey_2012.jpg'),
      more: ['https://aturingmachine.com/', 'Mike Davey’s working model'],
      credit: 'Rocky Acosta, Turing Machine Model Davey 2012.', license: 'by/3.0',
    },
  ],
  growing: [
    { ...turing, note: 'Both machines came from the same paper. In the second example, Turing gave the machine a way to leave reminders for itself.' },
    {
      file: 'davey-head', caption: 'Tape and writing head on Mike Davey’s model',
      title: 'Where the machine reads and writes',
      alt: 'A strip of white film passes under a light between two reels on Mike Davey’s working model',
      note: 'Follow the tape between the reels. The head in the middle can read a mark, make a new one or erase it. That’s how the pencil in this lesson keeps notes.',
      source: commons('Model_of_a_Turing_machine.jpg'),
      credit: 'GabrielF, Model of a Turing machine, Harvard, 2012.', license: 'by-sa/3.0',
    },
  ],
  post: [
    {
      file: 'post', caption: 'Emil Post', title: 'Emil Leon Post',
      alt: 'A black-and-white portrait of Emil Post wearing a jacket and tie',
      note: 'Post imagined a worker following numbered instructions. The worker only needs to see whether the box in front of them has a mark.',
      source: commons('Emil_Leon_Post.jpg'), credit: 'Unknown photographer. Listed as public domain by Wikimedia Commons.',
    },
    {
      file: 'perforator', caption: 'A Kleinschmidt paper tape punch',
      title: 'A hole or a blank',
      alt: 'A Kleinschmidt perforator with a black cylinder and a typewriter keyboard',
      note: 'Imagine looking along one row of punched tape. A hole can stand for a mark in Post’s example. Solid paper means the box is empty.',
      source: commons('Kleinschmidt-tape-perforator-34648.jpg'),
      credit: 'Museums Victoria, Kleinschmidt tape perforator, 34648.', license: 'by/4.0',
    },
  ],
  shannon: [
    {
      file: 'shannon', caption: 'Claude Shannon, 1958', title: 'Claude Shannon at MIT',
      alt: 'Claude Shannon sitting at a desk with a magazine, 1958',
      note: 'Shannon showed how to turn a rule about which switches are closed into a working circuit. His 1937 manuscript included a five-button lock.',
      source: commons('Claude_Shannon_1958_MIT_portrait_cropped.jpg'),
      credit: 'MIT Photo Service, digitized by the MIT Museum. Public domain in the US.',
      focus: '42% 30%', zoom: 1.3,
    },
    {
      file: 'keypad', caption: 'A later push-button lock in Moscow',
      title: 'A door that remembers',
      alt: 'A metal keypad fixed beside a red door in Moscow',
      note: 'A keypad has to remember earlier presses to check a combination. This later lock illustrates the problem Shannon tackled with five buttons.',
      source: commons('Moscow_electrinic_door_lock_1989-1990.jpg'),
      credit: 'trolleway, Moscow electronic door lock, 2017.', license: 'by/2.0',
    },
  ],
  neurons: [
    {
      file: 'mcculloch', caption: 'Warren McCulloch', title: 'Warren McCulloch, 1960',
      alt: 'Warren McCulloch, on the left, shaking hands with A. L. Wallace Jr.',
      note: 'McCulloch studied the nervous system. He and Walter Pitts asked how a network of simple cells could make a decision.',
      source: mit('00018255'), credit: 'US Air Force, Wright Air Development Division. Bionics Symposium, 1960. MIT Museum, GCP-00018255.',
      focus: '15% 23%', zoom: 1.36,
    },
    {
      file: 'pitts', caption: 'Walter Pitts (right)', title: 'Walter Pitts with Jerome Lettvin',
      alt: 'Walter Pitts, on the right, and Jerome Lettvin examining a frog',
      note: 'Pitts helped describe the rule for when a cell fires. Years later he worked with Jerome Lettvin, pictured on the left, to study what a frog’s eyes tell its brain.',
      source: commons('Lettvin_Pitts.jpg'), credit: 'Iapx86, Lettvin and Pitts.', license: 'by-sa/3.0',
      focus: '100% 1%', zoom: 2.15,
    },
    {
      file: 'perceptron', caption: 'Mark I Perceptron, 1960 photo',
      title: 'A later machine that could learn',
      alt: 'The Mark I Perceptron facing a white letter C on a dark background',
      note: 'McCulloch and Pitts described a neuron on paper in 1943. Frank Rosenblatt later built a machine that could learn to tell shapes apart by changing how strongly its inputs counted.',
      source: commons('330-PSA-80-60_(USN_710739)_(20897323365).jpg'),
      credit: 'National Museum of the U.S. Navy, 330-PSA-80-60 (USN 710739). Public domain.',
    },
  ],
  kleene: [
    {
      file: 'kleene', caption: 'Stephen Kleene, c. 1963', title: 'Stephen Cole Kleene',
      alt: 'Stephen Kleene in a dark jacket, around 1963',
      note: 'Kleene found a way to describe a whole family of sequences in a short expression. One part of the expression can repeat as many times as needed.',
      source: commons('Stephen_Cole_Kleene_circa_1963.tif'),
      credit: 'Harold N. Hone, University of Wisconsin–Madison Archives, S07194. Public domain in the US.',
    },
    {
      file: 'telegraph-key', caption: 'A Morse telegraph key',
      title: 'Short press, long press',
      alt: 'A telegraph key with a long metal lever, a black knob and a wooden base',
      note: 'A short press sends a dot. A longer press sends a dash. We use those two signals to try Kleene’s pattern rules.',
      source: commons('Morse_Key.jpg'), credit: 'Lauren.mcalary, Morse Key.', license: 'by-sa/4.0',
    },
  ],
  huffman: [
    {
      file: 'huffman-1952', caption: 'David Huffman, 1952',
      title: 'David A. Huffman at MIT',
      alt: 'Printed portrait of David Huffman in the September 1952 issue of Proceedings of the I.R.E.',
      note: 'Two years after this portrait appeared, Huffman showed how to simplify a switching circuit. Try merging the two ways to light the bus sign.',
      source: 'https://archive.org/details/proceedings-of-the-institute-of-radio-engineers_1952-09_40_9/page/1127/mode/1up',
      credit: 'Proceedings of the I.R.E., September 1952, p. 1127. Internet Archive scan. Presumed U.S. public domain based on a renewal search.',
      more: [mit('00011182'), 'Another portrait at the MIT Museum'],
    },
    {
      file: 'stop-requested', caption: 'A stop request light on a Brooklyn bus',
      title: 'Many buttons, one light',
      alt: 'A red Stop Requested light above the windshield of a bus',
      note: 'One passenger presses a button at the front. Another presses one at the back. The driver sees the same message either way. That’s why the two On rows in our example can merge.',
      source: commons('From_the_B61_td_(2018-07-07)_03_-_Stop_Requested.jpg'),
      credit: 'Tdorante10, From the B61, Stop Requested, 2018.', license: 'by-sa/4.0',
    },
  ],
  mealy: [
    {
      file: 'mealy-1959', caption: 'George Mealy, 1959',
      title: 'George Henry Mealy at the IBM 704',
      alt: 'George Mealy in a light shirt at the switch panel on the left, behind J. M. Manley at the printer',
      note: 'Look at the back left. Mealy is leaning over the switches in a light shirt. J. M. Manley is at the printer. Our two-coin ticket machine is a small example of Mealy’s idea.',
      source: 'https://archive.org/details/sim_record-at-t-bell-laboratories_1959-10_37_10/page/386/mode/1up',
      credit: 'Bell Laboratories Record, October 1959, p. 386. Internet Archive scan. Presumed U.S. public domain based on a renewal search.',
      more: ['https://archive.org/details/impprint1945unse/page/9/mode/1up', '1945 yearbook portrait, bottom of p. 9'],
      focus: '0% 26%', zoom: 4.2,
    },
    {
      file: 'ticket-machine', caption: 'A London bus conductor’s ticket machine',
      title: 'A ticket at the right moment',
      alt: 'A mechanical Gibson ticket machine with a ticket slot and a handle',
      note: 'A London bus conductor used this Gibson machine to issue tickets. In our two-coin example, the machine prints a ticket only when the second coin arrives.',
      source: commons('GIBSON_ticket_machine.jpg'),
      credit: 'MedfordWillow, Gibson ticket machine, 2016.', license: 'by-sa/4.0',
    },
  ],
  moore: [
    {
      file: 'moore-1953', caption: 'Edward Moore, 1953',
      title: 'Edward Forrest Moore at Bell Labs',
      alt: 'Printed portrait of Edward Moore in the October 1953 issue of Proceedings of the I.R.E.',
      note: 'Moore studied what you can learn about a machine by watching it from the outside. Cover the dial and see how much the lamp tells you.',
      source: 'https://archive.org/details/proceedings-of-the-institute-of-radio-engineers_1953-10_41_10/page/1527/mode/1up',
      credit: 'Proceedings of the I.R.E., October 1953, p. 1527. Internet Archive scan. Presumed U.S. public domain based on a renewal search.',
      more: ['https://vtechworks.lib.vt.edu/server/api/core/bitstreams/f6cf25a7-6b28-463d-a2dc-01489cd98bda/content#page=88', '1947 yearbook portrait, bottom right of p. 84 (PDF, 18 MB)'],
    },
    {
      file: 'voltmeter', caption: 'A 1950s voltmeter',
      title: 'What can you see from outside?',
      alt: 'An analog voltmeter with a curved scale and a pointer in a black case',
      note: 'A meter lets you see a reading while the mechanism stays hidden. In Moore’s experiment, the only thing you can see is a light. We added a dial so you can peek inside.',
      source: commons('Vintage_Bakelite_case_voltmeter.jpg'),
      credit: 'Mister rf, Vintage Bakelite case voltmeter.', license: 'by-sa/4.0',
      focus: '50% 38%',
    },
  ],
  'rabin-scott': [
    {
      file: 'rabin', caption: 'Michael Rabin', title: 'Michael O. Rabin, 2004',
      alt: 'Michael Rabin at a meeting in Pittsburgh in 2004',
      note: 'Rabin and Dana Scott studied machines that can take several possible paths when they read one symbol. A single successful path is enough to accept the message.',
      source: commons('Michael_O._Rabin_2004.jpg'), credit: 'Andrej Bauer, Michael O. Rabin, Pittsburgh, 2004.', license: 'by-sa/2.5/si',
      focus: '68% 17%', zoom: 1.72,
    },
    {
      file: 'scott', caption: 'Dana Scott', title: 'Dana Scott, 2003',
      alt: 'Dana Scott at Carnegie Mellon University in Pittsburgh',
      note: 'Scott and Michael Rabin showed that one machine can keep track of every possible path. Its state tells you all the places you could be right now.',
      source: commons('Scott_Dana_small.jpg'), credit: 'Andrej Bauer, Dana Scott, Pittsburgh, 2003.', license: 'by-sa/2.5/si',
    },
    {
      file: 'tape-reader', caption: 'PDP-1 paper tape reader',
      title: 'Reading one symbol at a time',
      alt: 'Yellow folded tapes next to the paper tape reader on a PDP-1 computer',
      note: 'This device reads holes in a strip of paper. In Rabin and Scott’s model, each new symbol moves the machine along one or more paths.',
      source: commons('PDP-1_paper_tape_punch_and_reader_at_CHM.agr.jpg'),
      credit: 'ArnoldReinhold, PDP-1 paper tape punch and reader, Computer History Museum.', license: 'by-sa/4.0',
      focus: '50% 65%',
    },
  ],
}

function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
}

function link(url, label) {
  return `<a href="${escape(url)}" target="_blank" rel="noreferrer">${escape(label)}</a>`
}

function attribution({ file, source, caption, credit, license, more }) {
  const terms = license ? link('https://creativecommons.org/licenses/' + license + '/',
    'CC ' + license.replaceAll('/', ' ').toUpperCase()) : ''
  const parts = [link(source, caption) + '.', escape(credit), terms, more && '· ' + link(...more)]
  return `<p id="${file}-credit">${parts.filter(Boolean).join(' ')}</p>`
}

function image({ file, alt }) {
  const data = readFileSync(new URL(`./${file}.jpg`, import.meta.url)).toString('base64')
  return `<img class="${file}" src="data:image/jpeg;base64,${data}" alt="${escape(alt)}">`
}

function framing({ focus, zoom = 1 }) {
  return focus ? ` style="--focus:${focus};--zoom:${zoom}"` : ''
}

const notice = '<p>The appearance of U.S. Department of War (DoW) visual information does not imply or constitute DoW endorsement.</p>'

// Both the gallery and the history dialog use the same local image and credit.
export function portraits(key) {
  return photos[key].slice(0, -1).map(item =>
    `<div data-portrait="${item.file}"${framing(item)}>${image(item)}</div>${attribution(item)}`)
}

export function profile({ key, number, year, file }, { people, story, paper, design }, entrance = false) {
  const authors = photos[key].slice(0, -1)
  if (authors.length !== people.length) throw new Error(`Missing portrait for ${key}`)
  return `<template id="profile-${key}">
    <section class="profile">
      <div class="profile-date">Exhibit ${number} · ${year}</div>
      <div class="contributors">${authors.map((item, i) => `<figure>
        <div class="miniature" data-face="${item.file}"${framing(item)}></div>
        <figcaption>${escape(people[i])}</figcaption>
      </figure>`).join('')}</div>
      <p>${escape(story)}</p>
      <div class="profile-actions">${link(paper, 'Original work ↗')}
        ${entrance ? `<a href="${file}">Explore exhibit →</a>` : ''}</div>
      <details><summary>Credits &amp; design <svg class="icon"><use href="#down"/></svg></summary>
        <p>Design inspired by ${link(design[1], design[0])}.</p>
        ${key === 'neurons' ? notice : ''}
      </details>
    </section>
  </template>`
}

export function gallery(key) {
  const group = photos[key]
  const figures = group.map((item, i) => {
    const { file, title, caption, note } = item
    const kind = i === group.length - 1 ? 'device' : 'portrait'
    return `<figure class="${kind}" data-portrait="${file}"${framing(item)}>
      <button class="enlarge" aria-label="Enlarge photo · ${escape(caption)}" aria-haspopup="dialog"
        data-title="${escape(title)}" data-note="${escape(note)}" data-credit="${file}-credit">
        ${image(item)}
        <svg class="icon" aria-hidden="true"><use href="#external"/></svg>
      </button>
      <figcaption>${escape(caption)}</figcaption>
    </figure>`
  })
  const credits = group.map(attribution)
  if (key === 'neurons') {
    credits.push(notice)
  }
  return {
    PHOTOS: `<div class="photos${group.length === 3 ? ' two-authors' : ''}">\n    ${figures.join('\n    ')}\n  </div>`,
    CREDITS: credits.join('\n    '),
  }
}
