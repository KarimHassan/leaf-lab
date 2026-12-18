import {movePoint,pairScore} from './duel.mjs'

const id = key => document.getElementById(key)
const url = new URL(location.href)
const labels = [...document.querySelectorAll('[data-zh]')].map(el => [el, el.textContent])
const routes = [...document.querySelectorAll('[data-href]')].map(el => [el, el.getAttribute('href')])
const filters = [...document.querySelectorAll('[data-filter]')]
const games = [...document.querySelectorAll('#games article')]
let zh = (url.searchParams.get('lang') || navigator.language).toLowerCase().startsWith('zh')
let filter = filters.find(el => el.dataset.filter === url.searchParams.get('view'))?.dataset.filter || 'all'
const title = document.title
const t = (en, cn) => zh ? cn : en
const start = [79,326,595]
const cells = [...id('you').querySelectorAll('td')]
let selected = null

function showMove() {
  const stats = selected ? movePoint(start, ...selected) : start
  cells.forEach((cell,i) => { cell.textContent = stats[i] })
  for (const el of id('moves').children) {
    const from = Number(el.dataset.from)
    const to = Number(el.dataset.to)
    const labels = t(['ATK','DEF','SPD'],['攻击','防御','速度'])
    el.textContent = labels[from] + ' → ' + labels[to]
    el.setAttribute('aria-pressed', String(selected?.[0] === from && selected?.[1] === to))
  }
  const {wins,cleared} = pairScore(stats)
  const score = wins.filter(Boolean).length
  const hint = !selected ?
    t('1/2. Bloom ties you on defense. Where can you spare one point?', '赢 1 张。你的防御和 Bloom 打平。哪一项能省出 1 点？') :
    cleared ? t('2/2! Defense beats 326 by one. You kept the speed lead against both cards.', '两张都赢！防御比 326 多 1 点，速度依然领先两张卡。') :
    t(score + '/2. ' + (stats[2] <= 594 ? 'Leaf ties you on speed. Keep it above 594.' : 'Bloom has 326 defense. You need to beat it.'),
      '赢 ' + score + ' 张。' + (stats[2] <= 594 ? '你的速度和 Leaf 打平了，要高于 594。' : 'Bloom 的防御是 326。你还得超过它。'))
  id('cost-next').hidden = !cleared
  id('score').textContent = (selected ? stats.join(' / ') + ' · ' : '') + hint
}

function render() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  document.title = t(title, '7 款 Agent ID 游戏 · 两款免钱包试玩')
  for (const [el, en] of labels) el.textContent = t(en, el.dataset.zh)
  for (const [el, en] of routes) el.setAttribute('href', t(en,el.dataset.href))
  id('lang').textContent = t('中文','EN')
  id('lang').lang = zh ? 'en' : 'zh-CN'
  id('filters').setAttribute('aria-label',t('Filter games','筛选游戏'))
  filters.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.filter === filter)))
  games.forEach(el => {
    el.hidden = filter !== 'all' && filter !== el.dataset.mode && filter !== el.dataset.topic
    el.querySelector('.ref').setAttribute('aria-label', el.querySelector('h2').textContent + t(' reference',' 出处'))
  })
  showMove()
}

function change() {
  render()
  url.hash = location.hash
  url.searchParams.set('lang',zh ? 'zh' : 'en')
  if (filter === 'all') url.searchParams.delete('view')
  else url.searchParams.set('view',filter)
  history.replaceState(null,'',url)
}

for (let from=0; from<3; from++) {
  for (let to=0; to<3; to++) {
    if (from === to) continue
    const el = document.createElement('button')
    el.type = 'button'
    el.dataset.from = from
    el.dataset.to = to
    el.addEventListener('click', () => {
      selected = [from,to]
      showMove()
    })
    id('moves').append(el)
  }
}
filters.forEach(el => el.addEventListener('click', () => {
  filter = el.dataset.filter
  change()
}))
id('lang').addEventListener('click', () => {
  zh = !zh
  change()
})
render()
id('steps').hidden = id('filters').hidden = id('lang').hidden = false
