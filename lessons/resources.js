(() => {
  const $ = id => document.getElementById(id)
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`
  const modal = $('dialog')
  const menu = $('lessons')
  document.addEventListener('click', event => {
    if (menu && !menu.contains(event.target)) menu.open = false
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.open) {
      menu.open = false
      menu.querySelector('summary').focus()
    }
  })
  function openDialog(heading, html, kind = 'term') {
    modal.dataset.kind = kind
    $('dialog-title').textContent = heading
    $('dialog-body').innerHTML = html
    modal.showModal()
    modal.scrollTop = 0
  }
  $('close').onclick = () => modal.close()
  modal.onclick = e => {
    const r = modal.getBoundingClientRect()
    if (e.target === modal && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) modal.close()
  }

  function credit(id) {
    const source = $(id).cloneNode(true)
    source.removeAttribute('id')
    source.className = 'credit'
    return source
  }

  function bindPhotos(pause = () => {}) {
    for (const button of document.querySelectorAll('button[data-profile]')) {
      button.onclick = () => {
        pause()
        const content = $('profile-' + button.dataset.profile).content.cloneNode(true)
        const details = content.querySelector('details')
        for (const frame of content.querySelectorAll('[data-face]')) {
          const file = frame.dataset.face
          frame.append(document.querySelector(`[data-portrait="${file}"] img`).cloneNode())
          details.append(credit(file + '-credit'))
        }
        openDialog('People & history', '', 'history')
        $('dialog-body').append(content)
      }
    }
    for (const button of document.querySelectorAll('.photos .enlarge')) {
      button.onclick = () => {
        pause()
        const { title, note, credit: source } = button.dataset
        const description = document.createElement('p')
        description.textContent = note
        openDialog(title, '', 'photo')
        $('dialog-body').append(button.querySelector('img').cloneNode(), description, credit(source))
      }
    }
  }

  function showExamples(heading, examples, first = 'TypeScript') {
    openDialog(heading, `<div class="code-bar">
      <div class="tabs" role="group" aria-label="Code example">${Object.keys(examples).map(key => `<button>${key}</button>`).join('')}</div>
      <button class="outline" id="copy">${icon('duplicate')}Copy</button>
    </div><pre tabindex="0"><code id="snippet"></code></pre>`, 'code')
    const snippet = $('snippet'), copy = $('copy')
    const tabs = [...document.querySelectorAll('.tabs button')]
    let text
    function select(key) {
      for (const tab of tabs) tab.setAttribute('aria-pressed', tab.textContent === key)
      copy.innerHTML = icon('duplicate') + 'Copy'
      text = examples[key]
      snippet.replaceChildren()
      const tokens = /(\/\/[^\n]*|"[^"\n]*"|'[^'\n]+'|\b(?:fn|for|const|try|finally|import|from|true|false|use|enum|let|mut|impl|match|return|type|of|as)\b)/g
      for (const [i, token] of text.split(tokens).entries()) {
        if (i % 2 === 0) snippet.append(token)
        else {
          const mark = document.createElement('span')
          mark.className = token.startsWith('//') ? 'comment' : /^['"]/.test(token) ? 'string' : 'keyword'
          mark.textContent = token
          snippet.append(mark)
        }
      }
      snippet.parentElement.scrollTo(0,0)
    }
    for (const tab of tabs) tab.onclick = () => select(tab.textContent)
    copy.onclick = async () => {
      let copied = false
      try {
        await navigator.clipboard.writeText(text)
        copied = true
      } catch {
        const range = document.createRange()
        range.selectNodeContents(snippet)
        const selection = getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        copied = document.execCommand('copy')
      }
      copy.innerHTML = copied ? icon('check') + 'Copied' : 'Text selected'
    }
    select(first)
  }

  window.resources = { openDialog, showExamples, bindPhotos }
})()
