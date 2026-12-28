// Generate each lesson as one file that also works directly from disk, with no fetch or server.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const run = (tool, ...args) => execFileSync(tool, args, { stdio: 'inherit' })
const read = path => readFileSync(path, 'utf8')
const photo = path => 'data:image/jpeg;base64,' + readFileSync('photos/' + path).toString('base64')
const json = path => JSON.stringify(JSON.parse(read(path))).replaceAll('<', '\\u003c')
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

const commonStyle = read('lesson.css').replace('fonts/dm-sans.woff2',
  'data:font/woff2;base64,' + readFileSync('fonts/dm-sans.woff2').toString('base64'))
const pencil = read('pencil.svg').trimEnd()
const revision = process.env.GITHUB_SHA
const provenance = /^[a-f0-9]{40}$/.test(revision ?? '') ? `<meta name="revision" content="${revision}">` : ''

function lesson(file, { title, content, style = '', model, examples, controller }) {
  const page = render('shell.html', {
    TITLE: title,
    STYLE: `${provenance}<style>\n/*! ${read('fonts/OFL.txt')} */\n${commonStyle}\n${style}\n</style>`,
    CONTENT: content,
    ENGINE: script(engine) + script(model),
    RESOURCES: script(read('resources.js')),
    EXAMPLES: script(read(examples)),
    LESSON: [controller].flat().map(path => script(read(path))).join('\n'),
  }).replace(`href="${file}"`, `href="${file}" aria-current="page"`)
  // SVG symbols and controls share the document's ID space.
  const ids = new Set()
  for (const [, id] of page.slice(0, page.indexOf('<script>')).matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(id)) throw new Error(`Duplicate id "${id}" in ${file}`)
    ids.add(id)
  }
  writeFileSync('dist/' + file, page)
  console.log('Built lessons/dist/' + file)
}

mkdirSync('dist', { recursive: true })
lesson('01-turing.html', {
  title: 'Turing’s paper machine · Lesson 01',
  content: render('turing.html', {
    PORTRAIT: photo('turing-1936.jpg'),
    MACHINE: photo('davey-2012.jpg'),
    PENCIL: pencil,
    INSTRUMENTS: read('proof-instruments.svg'),
  }),
  style: ['turing.css', 'turing-proof.css', 'turing-experiments.css'].map(read).join('\n'),
  model: read('turing-machine.js'),
  examples: 'turing-examples.js',
  controller: ['turing-proof.js', 'turing-experiments.js', 'turing.js'],
})
lesson('02-growing.html', {
  title: 'Turing’s second machine · Lesson 02',
  content: render('growing.html', {
    PORTRAIT: photo('turing-1936.jpg'),
    DRAWING: read('tape-drawing.svg'),
    PENCIL: pencil,
  }),
  style: read('turing.css') + '\n' + read('growing.css'),
  model: read('growing-machine.js'),
  examples: 'growing-examples.js',
  controller: 'growing.js',
})
lesson('03-post.html', {
  title: 'Emil Post’s worker · Lesson 03',
  content: read('post.html'),
  style: read('turing.css') + '\n' + read('post.css'),
  model: read('post-machine.js'),
  examples: 'post-examples.js',
  controller: 'post.js',
})
lesson('print-queue.html', {
  title: 'The print queue · Practice lab',
  content: render('page.html', { ART: read('art.svg') }),
  model: `window.jobDefinition = ${json('../npm/rules/job.json')}
window.jobTrace = ${json('../contracts/v1/fixtures/job.json')}`,
  examples: 'examples.js',
  controller: 'lesson.js',
})

// Start the course at Lesson 01 and keep older print-job bookmarks working.
for (const [alias, file] of [['index.html', '01-turing.html'], ['01-job.html', 'print-queue.html'], ['02-job.html', 'print-queue.html']]) {
  writeFileSync('dist/' + alias, `<!doctype html><meta charset="utf-8"><title>State Machine</title>
<meta http-equiv="refresh" content="0;url=${file}"><a href="${file}">Open lesson</a>\n`)
}
