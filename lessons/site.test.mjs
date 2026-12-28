import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const pages = ['01-turing.html', '02-growing.html', '03-post.html', 'print-queue.html']
const redirects = {
  'index.html': '01-turing.html',
  '01-job.html': 'print-queue.html',
  '02-job.html': 'print-queue.html',
}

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
