// Generate each lesson as one file that also works directly from disk, with no fetch or server.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { course, footer, menu } from './course.mjs'
import { gallery, portraits, profile } from './photos/collection.mjs'
import { editions, swatch } from './museum/editions.mjs'
import { history } from './museum/history.mjs'
import { print } from './museum/prints.mjs'
import { machines, paths, reduced } from './history/machines.mjs'
import { examples as historyExamples } from './history/examples.mjs'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const run = (tool, ...args) => execFileSync(tool, args, { stdio: 'inherit' })
const read = path => readFileSync(path, 'utf8')
const inline = data => JSON.stringify(data).replaceAll('<', '\\u003c')
const script = js => `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`

// Use the same release build as the Node package, with browser-specific glue.
run(process.execPath, '../npm/scripts/build.mjs', 'wasm')
run('wasm-bindgen', '../npm/target/wasm32-unknown-unknown/release/machine_wasm.wasm',
  '--target', 'no-modules', '--out-dir', 'target', '--out-name', 'machine',
  '--no-typescript', '--omit-default-module-path')
run(process.execPath, '../npm/node_modules/typescript/bin/tsc', '../npm/src/adapter.ts',
  '--strict', '--module', 'commonjs', '--target', 'ES2022', '--outDir', 'target')

const bytes = readFileSync('target/machine_bg.wasm').toString('base64')
const engine = `/*! ${read('../LICENSE-MIT')} */
/*! ${read('../THIRD_PARTY_NOTICES.txt')} */
(() => {
  const exports = {}
  ${read('target/adapter.js')}
  ${read('target/machine.js')}
  const module = Uint8Array.from(atob('${bytes}'), c => c.charCodeAt(0))
  wasm_bindgen.initSync({ module })
  window.createMachine = exports.bind(wasm_bindgen.Machine)
})()`

function render(path, fields) {
  let page = read(path)
  for (const [name, content] of Object.entries(fields)) {
    const marker = `<!--${name}-->`
    if (!page.includes(marker)) throw new Error(`Missing template marker ${marker} in ${path}`)
    page = page.replace(marker, () => content)
  }
  return page
}

const commonStyle = [read('lesson.css'), read('turing.css'), read('museum/shared.css')].join('\n').replace('fonts/dm-sans.woff2',
  'data:font/woff2;base64,' + readFileSync('fonts/dm-sans.woff2').toString('base64'))
const pencil = read('pencil.svg').trimEnd()
const revision = process.env.GITHUB_SHA
const provenance = /^[a-f0-9]{40}$/.test(revision ?? '') ? `<meta name="revision" content="${revision}">` : ''

const mark = read('museum/mark.svg').trimEnd()
const icon = 'data:image/svg+xml,' + encodeURIComponent(mark.replaceAll('currentColor', '#ae3623'))

function displayFont({ font, weight }, family = 'Display') {
  const data = readFileSync(`fonts/${font}.woff2`).toString('base64')
  return `/*! ${read(`fonts/${font}.txt`)} */
@font-face{font-family:${family};src:url('data:font/woff2;base64,${data}') format('woff2');font-weight:${weight};font-display:swap}`
}

function page(file, { style, ...fields }) {
  const html = render('shell.html', {
    ICON: icon,
    STYLE: `${provenance}<style>\n/*! ${read('fonts/OFL.txt')} */\n${commonStyle}\n${style}\n</style>`,
    RESOURCES: script(read('resources.js')),
    ...fields,
  })
  if (/<!--[A-Z]+-->/.test(html)) throw new Error(`Unfilled template marker in ${file}`)
  // SVG symbols and controls share the document's ID space.
  const ids = new Set()
  for (const [, id] of html.slice(0, html.indexOf('<script>')).matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(id)) throw new Error(`Duplicate id "${id}" in ${file}`)
    ids.add(id)
  }
  writeFileSync('dist/' + file, html)
  console.log('Built lessons/dist/' + file)
}

function lesson(file, { title, content, style = '', model, examples, controller }) {
  const item = course.find(entry => entry.file === file)
  const { key } = item
  const edition = editions[key]
  const nav = render('museum/navigation.html', { MARK: mark, MENU: menu })
  const people = `<button type="button" class="people" data-profile="${key}" aria-haspopup="dialog">
    <svg class="icon" aria-hidden="true"><use href="#info"/></svg>People &amp; history</button>`
  page(file, {
    TITLE: title + ' · State Machine Museum',
    EXHIBIT: key,
    COLOR: edition.ink,
    NAVIGATION: nav.replace(`href="${file}"`, `href="${file}" aria-current="page"`),
    style: [displayFont(edition), style, read('museum/exhibit.css'), read(`museum/${key}.css`)].join('\n'),
    CONTENT: content.replace('<!--PEOPLE-->', people),
    PROFILES: profile(item, history[key]),
    ENGINE: script(engine) + script(model),
    EXAMPLES: script(typeof examples === 'string' ? read(examples) : 'window.codeExamples = ' + inline(examples)),
    LESSON: [controller].flat().map(path => script(read(path))).join('\n'),
  })
}

mkdirSync('dist', { recursive: true })
lesson('01-turing.html', {
  title: 'Turing’s paper machine · Lesson 01',
  content: render('turing.html', {
    ...gallery('turing'),
    PENCIL: pencil,
    INSTRUMENTS: read('proof-instruments.svg'),
  }),
  style: ['turing-proof.css', 'turing-experiments.css'].map(read).join('\n'),
  model: read('turing-machine.js'),
  examples: 'turing-examples.js',
  controller: ['turing-proof.js', 'turing-experiments.js', 'turing.js'],
})
lesson('02-growing.html', {
  title: 'Turing’s second machine · Lesson 02',
  content: render('growing.html', {
    ...gallery('growing'),
    PENCIL: pencil,
  }),
  style: read('growing.css'),
  model: read('growing-machine.js'),
  examples: 'growing-examples.js',
  controller: 'growing.js',
})
lesson('03-post.html', {
  title: 'Emil Post’s worker · Lesson 03',
  content: render('post.html', { ...gallery('post'), FOOTER: footer(2) }),
  style: read('post.css'),
  model: read('post-machine.js'),
  examples: 'post-examples.js',
  controller: 'post.js',
})
for (const [index, { key, file, title, year, number }] of course.entries()) {
  const machine = machines[key]
  if (!machine) continue
  const extra = key === 'huffman' ? { reduced } : key === 'rabin-scott' ? { paths } : {}
  lesson(file, {
    title: `${title} · Lesson ${number}`,
    content: render('history/lesson.html', {
      ...gallery(key), NAME: title, NUMBER: number, YEAR: year, FOOTER: footer(index),
    }),
    style: ['history/bench.css', `history/${key}.css`].map(read).join('\n'),
    model: 'window.instrument = ' + inline({ ...machine, ...extra, paper: history[key].paper }),
    examples: historyExamples(machine),
    controller: ['history/bench.js', `history/${key}.js`],
  })
}

// Remove the former lab and its aliases from incremental builds too.
for (const old of ['print-queue.html', '01-job.html', '02-job.html']) {
  rmSync('dist/' + old, { force: true })
}
function exhibit({ key, file, number, year }) {
  const { people, exhibit } = history[key]
  const names = people.join(' &amp; ')
  return `<li style="${swatch(key)}">
    <a class="open-exhibit" href="${file}">
      <div class="cover">${print(key)}</div>
      <div class="accession">${number} <span></span> ${year}<svg class="icon" aria-hidden="true"><use href="#external"/></svg></div>
      <h3>${exhibit}</h3>
    </a>
    <button class="curator" data-profile="${key}" aria-label="People &amp; history · ${names} · ${exhibit}" aria-haspopup="dialog">
      <svg class="icon" aria-hidden="true"><use href="#info"/></svg>${names}
    </button>
  </li>`
}

// Each person's photo appears just once, including Turing's two exhibits.
const catalogue = [...new Set(course.flatMap(({ key }) => portraits(key)))].join('\n')
page('index.html', {
  TITLE: 'State Machine Museum · 1936–1959',
  EXHIBIT: 'entrance',
  COLOR: '#f8f6ef',
  NAVIGATION: `<a class="brand" href="index.html">${mark}<span>State Machine Museum</span></a>
    <nav aria-label="Museum">
      <a href="#collection"><svg class="icon" aria-hidden="true"><use href="#gallery"/></svg>Exhibits</a>
      <a href="#about">About</a>
    </nav>`,
  style: [displayFont(editions.turing, 'Book'), displayFont(editions['rabin-scott'], 'Display'), read('museum/entrance.css')].join('\n'),
  CONTENT: render('museum/entrance.html', {
    FIRST: course[0].file, MACHINE: read('museum/machine.svg'), PRINTS: course.map(exhibit).join('\n'),
  }),
  PROFILES: `<div hidden>${catalogue}</div>` + course.map(item => profile(item, history[item.key], true)).join('\n'),
  ENGINE: script(engine) + script(read('turing-machine.js')),
  EXAMPLES: '',
  LESSON: script(read('museum/entrance.js')),
})
