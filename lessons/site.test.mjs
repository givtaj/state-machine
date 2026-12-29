import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { course } from './course.mjs'
import { editions } from './museum/editions.mjs'
import { history } from './museum/history.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const pages = course.map(item => item.file)

test('ten dated lessons form one chronological path back to the start', () => {
  assert.deepEqual(course.map(item => item.year),
    [1936, 1936, 1936, 1937, 1943, 1951, 1954, 1955, 1956, 1959])
  for (const [i, item] of course.entries()) {
    const page = read('dist/' + item.file)
    const links = page.match(/<details id="lessons">([\s\S]*?)<\/details>/)[1]
    assert.ok(links.includes('href="index.html#collection"'))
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
  assert.equal(embedded.size, 21)
  const files = readdirSync(new URL('photos/', import.meta.url)).filter(file => /\.jpe?g$/i.test(file))
  assert.deepEqual(files.sort(), [...embedded].sort())
})

test('the three periodical photographs have traceable credits and earlier portraits stay link-only', () => {
  for (const [file, image, publication, earlier] of [
    ['07-huffman.html', 'huffman-1952', '1952-09_40_9/page/1127/', 'mitmuseum.mit.edu/collections/object/GCP-00011182'],
    ['08-mealy.html', 'mealy-1959', '1959-10_37_10/page/386/', 'archive.org/details/impprint1945unse/page/9/'],
    ['09-moore.html', 'moore-1953', '1953-10_41_10/page/1527/', 'vtechworks.lib.vt.edu/server/api/core/bitstreams/'],
  ]) {
    const page = read('dist/' + file)
    const portrait = page.match(/<figure class="portrait"[^>]*>([\s\S]*?)<\/figure>/)[1]
    assert.ok(portrait.includes(`data-credit="${image}-credit"`), file)
    const credit = page.split(`<p id="${image}-credit">`)[1].split('</p>')[0]
    assert.ok(credit.includes(publication) && credit.includes(earlier), file)
    assert.match(credit, /renewal search/)
    assert.doesNotMatch(portrait, /<a |<iframe/)
    assert.equal(page.match(/data:image\/jpeg;base64,/g)?.length, 2, file)
  }
})

test('the museum entrance offers ten chronological exhibits and a working tape machine', () => {
  const entrance = read('dist/index.html')
  assert.doesNotMatch(entrance, /http-equiv="refresh"/i)
  assert.match(entrance, /<title>State Machine Museum/)
  assert.ok(entrance.includes(read('turing-machine.js')))
  assert.ok(entrance.includes(read('museum/entrance.js')))
  assert.ok(entrance.includes(`class="enter" href="${pages[0]}"`))
  assert.deepEqual([...entrance.matchAll(/class="open-exhibit" href="([^"]+)"/g)].map(m => m[1]), pages)
  assert.equal(entrance.match(/<svg class="print"/g).length, course.length)
  assert.equal(entrance.match(/data:image\/jpeg;base64,/g).length, 11)
  assert.equal(entrance.match(/<button class="curator"/g).length, course.length)
})

test('each person has a credited portrait and a short history in both views', () => {
  const entrance = read('dist/index.html')
  for (const { key, year, file } of course) {
    const { paper, design, people, story } = history[key]
    assert.ok(story.split(/\s+/).length <= 55, key)
    const page = read('dist/' + file)
    assert.match(page, /class="brand" href="index.html"/)
    for (const html of [entrance, page]) {
      assert.ok(html.includes(`data-profile="${key}"`), key)
      const profile = html.split(`<template id="profile-${key}">`)[1].split('</template>')[0]
      assert.ok(profile.includes(String(year)) && profile.includes(story), key)
      for (const link of [paper, design[1]]) {
        assert.ok(link.startsWith('https://') && profile.includes(`href="${link}"`), key)
      }
      const faces = [...profile.matchAll(/data-face="([^"]+)"/g)].map(m => m[1])
      assert.equal(faces.length, people.length, key)
      for (const [i, id] of faces.entries()) {
        assert.ok(profile.includes(`<figcaption>${people[i]}</figcaption>`), key)
        assert.ok(html.includes(`data-portrait="${id}"`), id)
        assert.ok(html.includes(`id="${id}-credit"`), id)
      }
    }
  }
})

test('every period design includes only its display font and license alongside DM Sans', () => {
  const fonts = new Set()
  for (const { key, file } of course) {
    const html = read('dist/' + file)
    const { font } = editions[key]
    assert.ok(html.includes(`data-exhibit="${key}"`))
    assert.ok(html.includes(read(`museum/${key}.css`)), file)
    assert.ok(html.includes(read(`fonts/${font}.txt`)), font)
    assert.equal(html.match(/data:font\/woff2;base64,/g).length, 2, file)
    fonts.add(font)
  }
  assert.equal(fonts.size, course.length)
  for (const { font } of [editions.turing, editions['rabin-scott']]) {
    assert.ok(read('dist/index.html').includes(read(`fonts/${font}.txt`)), font)
  }
})

test('Pages ships only the museum, with working relative navigation and notices', () => {
  const files = readdirSync(new URL('dist/', import.meta.url)).filter(file => !file.startsWith('.'))
  assert.deepEqual(files.sort(), [...pages, 'index.html'].sort())
  for (const file of files) {
    const html = read('dist/' + file)
    assert.doesNotMatch(html, /<(?:iframe|script|img)\b[^>]*\bsrc="(?!data:)|@import\s|url\(['"]?https?:/i)
    assert.match(html, /prefers-reduced-motion:\s*reduce/)
    const markup = html.split('<script>')[0]
    for (const [, id] of markup.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(markup.includes(`id="${id}"`), file + ' → #' + id)
    }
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
