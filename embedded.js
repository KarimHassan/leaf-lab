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
    const lang = document.documentElement.lang
    const text = (en, zh, ja, pt) => lang.startsWith('pt') ? pt : lang.startsWith('zh') ? zh : lang.startsWith('ja') ? ja : en
    const offer = gameHavn && ['https://app.celery.trade/draw', 'https://app.celery.trade/draw#lifetime-reward'].includes(url.href)
    const box = document.createElement('dialog')
    box.className = 'practice-link'
    const label = document.createElement('label')
    label.textContent = text('Copy this link into a new tab', '复制网址，在新页面查看', 'このリンクをコピーして新しいタブで開く', 'Copie o link e abra em uma nova aba')
    const field = document.createElement('textarea')
    field.readOnly = true
    field.rows = 3
    field.value = url.href
    field.onclick = () => field.select()
    label.append(field)
    box.setAttribute('aria-label', link.textContent.trim())
    if (offer) {
      const heading = document.createElement('strong')
      heading.textContent = text('Check your first Standard draw', '查看首抽条件', '初回の Standard の条件を見る', 'Confira a primeira carta Standard')
      const tip = document.createElement('p')
      tip.textContent = text(
        'On GameHavn, choose “View website” above the game, then “Preview costs”. Or copy the direct link below. Look for “Sample costs”.',
        '在 GameHavn 点游戏上方的「View website」，再点「Preview costs」。也可复制下方直达链接查看「Sample costs」。',
        'GameHavn の「View website」から「Preview costs」の順に進むか、下のリンクをコピーしてください。「Sample costs」で確認できます。', 'No GameHavn, abra “View website” e depois “Preview costs”, ou copie o link abaixo. Procure “Sample costs”.')
      const fee = document.createElement('p')
      fee.textContent = text(
        'Eligible wallets can waive the first card price. Keeper and gas still cost BNB.',
        '符合条件的钱包可免首张卡价，仍需用 BNB 支付 Keeper 费用和 Gas。',
        '条件を満たすと初回のカード代が無料になります。Keeper 手数料とガス代は BNB で支払います。', 'Carteiras elegíveis podem ter isenção do preço da primeira carta. O Keeper e o gas ainda custam BNB.')
      const fallback = document.createElement('details')
      const summary = document.createElement('summary')
      summary.textContent = text('Show the direct link', '显示直达链接', 'リンクを表示', 'Mostrar o link direto')
      fallback.append(summary, label)
      box.append(heading, tip, fee, fallback)
    } else {
      box.append(label)
    }
    const back = document.createElement('button')
    back.textContent = text('Back to practice', '回到练习', '練習に戻る', 'Voltar ao treino')
    back.onclick = () => box.close()
    box.onclose = () => box.remove()
    box.append(back)
    document.body.append(box)
    box.showModal()
    if (offer) back.focus()
    else {
      field.focus()
      field.select()
    }
  })
}
