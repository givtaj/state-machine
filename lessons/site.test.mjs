import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { course } from './course.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const pages = course.map(item => item.file)
const redirects = {
  'index.html': '01-turing.html',
  '01-job.html': 'print-queue.html',
  '02-job.html': 'print-queue.html',
}

test('ten dated lessons form one chronological path into the separate practice lab', () => {
  const dated = course.slice(0, -1)
  assert.deepEqual(dated.map(item => item.year),
    [1936, 1936, 1936, 1937, 1943, 1951, 1954, 1955, 1956, 1959])
  assert.equal(course.at(-1).file, 'print-queue.html')
  for (const [i, item] of course.entries()) {
    const page = read('dist/' + item.file)
    const links = page.match(/<details id="lessons">([\s\S]*?)<\/details>/)[1]
    assert.deepEqual([...links.matchAll(/<a href="([^"]+)"/g)].map(m => m[1]), pages)
    assert.ok(links.includes(`href="${item.file}" aria-current="page"`))
    assert.equal(links.match(/aria-current="page"/g).length, 1)
    assert.ok(page.includes(`<h1>${item.title}</h1>`))
    if (item.year) {
      const number = String(i + 1).padStart(2, '0')
      assert.ok(item.file.startsWith(number + '-'))
      assert.ok(page.includes(`<span>Lesson ${number}</span> ${item.year}`))
      const footer = page.match(/<footer class="next-lesson">([\s\S]*?)<\/footer>/)[1]
      assert.ok(footer.includes(`href="${pages[i + 1]}"`))
    }
  }
})

test('Pages ships only the course, with working relative navigation and notices', () => {
  const files = readdirSync(new URL('dist/', import.meta.url)).filter(file => !file.startsWith('.'))
  assert.deepEqual(files.sort(), [...pages, ...Object.keys(redirects)].sort())
  for (const [file, target] of Object.entries(redirects)) {
    assert.ok(read('dist/' + file).includes(`content="0;url=${target}"`), file)
  }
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
