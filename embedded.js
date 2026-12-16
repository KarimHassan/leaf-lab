// The GameHavn player permits scripts but blocks new tabs. Leave the hand
// intact and give players a selectable destination inside the frame.
if (window.top !== window.self) {
  const parentOrigin = location.ancestorOrigins?.[0] || (document.referrer && new URL(document.referrer).origin)
  const gameHavn = parentOrigin === 'https://gamehavn.com' || parentOrigin === 'https://www.gamehavn.com'

  // Some browsers omit both the parent origin and the referrer.
  if (gameHavn || !parentOrigin || parentOrigin === 'null') document.addEventListener('click', event => {
    const link = event.target.closest('a[href]')
    if (!link || event.defaultPrevented) return
    const url = new URL(link.href)
    if (!['https:', 'http:'].includes(url.protocol)) return
    if (url.origin === location.origin && link.target !== '_blank') return

    event.preventDefault()
    const zh = document.documentElement.lang.startsWith('zh')
    const box = document.createElement('dialog')
    box.className = 'practice-link'
    const label = document.createElement('label')
    label.textContent = zh ? '复制网址，在新页面查看' : 'Copy this link into a new tab'
    const field = document.createElement('textarea')
    field.readOnly = true
    field.rows = 3
    field.value = url.href
    field.onclick = () => field.select()
    label.append(field)
    box.setAttribute('aria-label', link.textContent.trim())
    box.append(label)

    if (gameHavn && url.origin === 'https://app.celery.trade') {
      const tip = document.createElement('p')
      tip.textContent = zh ? '去 Celery 可点游戏外的 View website。' :
        'You can also use View website above the game to visit Celery.'
      box.append(tip)
    }
    const back = document.createElement('button')
    back.textContent = zh ? '回到练习' : 'Back to practice'
    back.onclick = () => box.close()
    box.onclose = () => box.remove()
    box.append(back)
    document.body.append(box)
    box.showModal()
    field.focus()
    field.select()
  })
}
