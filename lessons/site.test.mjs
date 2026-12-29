import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { course } from './course.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const pages = course.map(item => item.file)

test('ten dated lessons form one chronological path back to the start', () => {
  assert.deepEqual(course.map(item => item.year),
    [1936, 1936, 1936, 1937, 1943, 1951, 1954, 1955, 1956, 1959])
  for (const [i, item] of course.entries()) {
    const page = read('dist/' + item.file)
    const links = page.match(/<details id="lessons">([\s\S]*?)<\/details>/)[1]
    assert.deepEqual([...links.matchAll(/<a href="([^"]+)"/g)].map(m => m[1]), pages)
    assert.ok(links.includes(`href="${item.file}" aria-current="page"`))
    assert.equal(links.match(/aria-current="page"/g).length, 1)
    assert.ok(page.includes(`<h1>${item.title}</h1>`))
    assert.doesNotMatch(page, /print-queue|practice lab|job-trace\.json/i)
    const number = String(i + 1).padStart(2, '0')
    assert.ok(item.file.startsWith(number + '-'))
    assert.ok(page.includes(`<span>Lesson ${number}</span> ${item.year}`))
    const footer = page.match(/<footer class="next-lesson">([\s\S]*?)<\/footer>/)[1]
    assert.ok(footer.includes(`href="${pages[(i + 1) % pages.length]}"`))
    if (i >= 2) assert.ok(footer.includes(`href="${pages[i - 1]}"`))
  }
})

test('every introduction identifies its authors and embeds a different device for offline viewing', () => {
  const authors = [
    ['Alan Turing'], ['Alan Turing'], ['Emil Post'], ['Claude Shannon'],
    ['Warren McCulloch', 'Walter Pitts'], ['Stephen Kleene'], ['David Huffman'],
    ['George Mealy'], ['Edward Moore'], ['Michael Rabin', 'Dana Scott'],
  ]
  const devices = new Set(), embedded = new Set()
  for (const [i, file] of pages.entries()) {
    const page = read('dist/' + file)
    const intro = page.match(/<header class="prologue[^"]*">([\s\S]*?)<\/header>/)[1]
    const figures = [...intro.matchAll(/<figure class="(portrait|device)"[^>]*>([\s\S]*?)<\/figure>/g)]
    assert.deepEqual(figures.map(m => m[1]), [...authors[i].map(() => 'portrait'), 'device'], file)
    for (const [j, [, kind, figure]] of figures.entries()) {
      const caption = figure.match(/<figcaption>([^<]+)<\/figcaption>/)[1]
      if (kind === 'portrait') assert.ok(caption.includes(authors[i][j]), file)
      if (kind === 'portrait' && figure.includes('class="archive"')) continue
      assert.match(figure, /<button class="enlarge" aria-label="[^"]+" aria-haspopup="dialog"/, file)
      assert.match(figure, /data-title="[^"]+" data-note="[^"]+"/, file)
      assert.match(figure, /<img [^>]+ alt="[^"]+">/, file)
      const image = figure.match(/src="data:image\/jpeg;base64,([^"]+)"/)[1]
      const id = figure.match(/data-credit="([\w-]+)-credit"/)[1]
      assert.ok(page.includes(`<p id="${id}-credit"><a href="https://`), file)
      const original = readFileSync(new URL(`photos/${id}.jpg`, import.meta.url))
      assert.ok(original.equals(Buffer.from(image, 'base64')), id)
      embedded.add(id + '.jpg')
      if (kind === 'device') devices.add(id)
    }
  }
  assert.equal(devices.size, pages.length)
  const files = readdirSync(new URL('photos/', import.meta.url)).filter(file => /\.jpe?g$/i.test(file))
  assert.deepEqual(files.sort(), [...embedded].sort())
})

test('portraits without verified reuse rights stay at their archives', () => {
  const archives = new Map([
    ['07-huffman.html', 'https://mitmuseum.mit.edu/collections/object/GCP-00011182'],
    ['08-mealy.html', 'https://archive.org/details/impprint1945unse/page/9/mode/1up'],
    ['09-moore.html', 'https://vtechworks.lib.vt.edu/server/api/core/bitstreams/f6cf25a7-6b28-463d-a2dc-01489cd98bda/content#page=88'],
  ])
  for (const file of pages) {
    const page = read('dist/' + file)
    const source = archives.get(file)
    const links = [...page.matchAll(/<a class="archive" href="([^"]+)"/g)]
    assert.deepEqual(links.map(match => match[1]), source ? [source] : [], file)
    if (!source) continue
    const portrait = page.match(/<figure class="portrait">([\s\S]*?)<\/figure>/)[1]
    assert.match(portrait, /target="_blank" rel="noreferrer"\s+aria-label="View portrait of /, file)
    assert.doesNotMatch(portrait, /<img|<iframe|data:image/, file)
    assert.equal(page.match(/data:image\/jpeg;base64,/g)?.length, 1, file)
  }
})

test('Pages ships only the course, with working relative navigation and notices', () => {
  const files = readdirSync(new URL('dist/', import.meta.url)).filter(file => !file.startsWith('.'))
  assert.deepEqual(files.sort(), [...pages, 'index.html'].sort())
  assert.ok(read('dist/index.html').includes(`content="0;url=${pages[0]}"`))
  for (const file of pages) {
    const html = read('dist/' + file)
    for (const link of pages) assert.ok(html.includes(`href="${link}"`), file + ' → ' + link)
    for (const notice of ['../LICENSE-MIT', '../THIRD_PARTY_NOTICES.txt', 'fonts/OFL.txt']) {
      assert.ok(html.includes(read(notice)), file + ' missing ' + notice)
    }
    if (process.env.GITHUB_SHA) {
      assert.ok(html.includes(`name="revision" content="${process.env.GITHUB_SHA}"`), file)
    }
  }
})

test('npm and Cargo workspaces keep registry publishing disabled', () => {
  assert.equal(JSON.parse(read('../npm/package.json')).private, true)
  for (const dir of ['../', '../npm/']) {
    const metadata = JSON.parse(execFileSync('cargo', [
      'metadata', '--format-version', '1', '--locked', '--offline', '--no-deps',
    ], { cwd: new URL(dir, import.meta.url), encoding: 'utf8' }))
    for (const pkg of metadata.packages) assert.deepEqual(pkg.publish, [], pkg.name)
  }
})
