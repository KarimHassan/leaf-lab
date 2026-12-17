const byId = id => document.getElementById(id)
const controls = [...document.querySelectorAll('[data-filter]')]
const games = [...document.querySelectorAll('article')]
const labels = [...document.querySelectorAll('[data-zh]')].map(el => [el, el.textContent])
const url = new URL(location.href)
let zh = url.searchParams.get('lang') === 'zh' ||
  (!url.searchParams.has('lang') && navigator.language.startsWith('zh'))
let filter = controls.find(btn => btn.dataset.filter === url.searchParams.get('filter'))?.dataset.filter || 'all'

function render() {
  document.title = zh ? '币安 Agent ID 链游 · 三款 BNB 游戏费用对照' : 'BNB Chain games for Binance Agentic Wallet · What costs BNB?'
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  byId('lang').textContent = zh ? 'EN' : '中文'
  byId('lang').lang = zh ? 'en' : 'zh-CN'
  byId('filters').setAttribute('aria-label', zh ? '按参与条件筛选' : 'Choose an entry condition')
  for (const [el, en] of labels) el.textContent = zh ? el.dataset.zh : en
  for (const btn of controls) btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter))
  for (const game of games) game.hidden = filter !== 'all' && !game.dataset.kind.split(' ').includes(filter)
  const count = games.filter(g => !g.hidden).length
  byId('match').textContent = filter === 'practice'
    ? zh ? '只有练习免费，正式抽卡需要 BNB。' : 'Free practice only. The live draw costs BNB.'
    : zh ? '符合条件的游戏 · ' + count : count + (count === 1 ? ' game' : ' games')
  const lang = zh ? 'zh' : 'en'
  byId('try').href = 'pack.html?race=14&lang=' + lang
  byId('askfees').href = 'offer.html?lang=' + lang + '#ask'
  byId('proof').href = 'offer.html?lang=' + lang + '#budget'
}

function update() {
  render()
  url.search = new URLSearchParams({lang: zh ? 'zh' : 'en', filter}).toString()
  if (url.protocol === 'https:' || url.protocol === 'http:') history.replaceState(null, '', url)
}

for (const btn of controls) btn.addEventListener('click', () => {
  filter = btn.dataset.filter
  update()
})
byId('lang').addEventListener('click', () => {
  zh = !zh
  update()
})
function followSection() {
  if (location.hash === '#links') {
    byId('links').open = true
    byId('links').scrollIntoView()
    return
  }
  if (!['#settlement', '#celery'].includes(location.hash)) return
  if (filter === 'gas') {
    filter = 'all'
    update()
  }
  const target = byId(location.hash.slice(1))
  if (target === byId('settlement')) target.open = true
  target.scrollIntoView()
}
render()
addEventListener('hashchange', followSection)
byId('lang').hidden = byId('filters').hidden = false
followSection()
