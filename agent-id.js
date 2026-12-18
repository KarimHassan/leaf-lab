const byId = id => document.getElementById(id)
const controls = [...document.querySelectorAll('[data-filter]')]
const games = [...document.querySelectorAll('article')]
const labels = [...document.querySelectorAll('[data-zh]')].map(el => [el, el.textContent])
const url = new URL(location.href)
let zh = url.searchParams.get('lang') === 'zh' ||
  (!url.searchParams.has('lang') && navigator.language.startsWith('zh'))
let example = 'none'
const options = [...document.querySelectorAll('[data-example]')]
const explanations = {
  none: ['No Agent ID required to play. Task 39 is unavailable.', '无需 ID 也能抽卡。当前无法领取任务 39。'],
  held: ['An eligible ID holder can claim task 39. Holding the ID alone adds no slots.', '持有符合条件的 ID 可以领取任务 39。只持有 ID 不增加额度。'],
  claimed: ['One extra paid slot today. Claiming task 39 does not waive any fees.', '今天多一次付费抽卡额度。任务 39 不减免任何费用。']
}
function showSlots() {
  const claimed = example === 'claimed'
  byId('slotCount').textContent = (claimed ? 7 : 6) + (zh ? ' 次' : ' slots')
  byId('slotReason').textContent = explanations[example][zh ? 1 : 0]
  byId('slotBar').classList.toggle('earned', claimed)
  for (const button of options) button.setAttribute('aria-pressed', String(button.dataset.example === example))
}
for (const button of options) button.onclick = () => {
  example = button.dataset.example
  showSlots()
}
byId('slotControls').hidden = false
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
  const sevenSites = byId('seven-sites')
  if (sevenSites) sevenSites.href = 'agent-games.html?lang=' + lang
  byId('practice').hidden = filter !== 'practice'
  byId('practice-run').href = 'pack.html?lang=' + lang + '&race=14#picks=AAAAAABBACAAAA'
  byId('try').href = 'pack.html?race=14&lang=' + lang
  byId('askfees').href = 'offer.html?lang=' + lang + '#ask'
  byId('pass').value = 'https://celery-web.github.io/leaf-lab/agent-id.html?lang=' + lang + '#duo'
  paintHand()
  showSlots()
  byId('proof').href = 'offer.html?lang=' + lang + '#budget'
}

function update() {
  url.hash = location.hash
  render()
  url.search = new URLSearchParams({lang: zh ? 'zh' : 'en', filter}).toString()
  if (url.protocol === 'https:' || url.protocol === 'http:') history.replaceState(null, '', url)
}

for (const btn of controls) btn.addEventListener('click', () => {
  filter = btn.dataset.filter
  if (location.hash === '#practice' && filter !== 'practice') history.replaceState(null,'',location.pathname + location.search)
  update()
})
byId('lang').addEventListener('click', () => {
  zh = !zh
  update()
})
function followSection() {
  if (location.hash === '#practice') {
    filter = 'practice'
    update()
    byId('practice').scrollIntoView()
    return
  }
  if (location.hash === '#links' || location.hash === '#duo') {
    byId('links').open = true
    byId(location.hash.slice(1)).scrollIntoView()
    return
  }
  if (!['#settlement', '#celery', '#quest', '#task39'].includes(location.hash)) return
  if (filter === 'gas') {
    filter = 'all'
    update()
  }
  const target = byId(location.hash.slice(1))
  if (target === byId('settlement')) target.open = true
  target.scrollIntoView()
}
const board = typeof deal === 'function' ? deal(1876009502, 1) : null
const picks = new Set()
const startCode = 'AAAABBAB'
const parts = ['根', '茎', '叶', '心', '种子', '花', '冠', '核心']
function paintHand() {
  if (!board) return
  byId('pass').hidden = true
  byId('copied').textContent = ''
  const current = [...startCode]
  byId('hand').hidden = false
  for (const [index, pair] of board.sets.Bronze.entries()) {
    const start = startCode[index] === 'A' ? 0 : 1
    const attack = pair[1-start][0] - pair[start][0]
    const speed = pair[1-start][2] - pair[start][2]
    const group = byId(attack > 0 ? 'pick-attack' : 'pick-speed')
    let button = byId('row-' + index)
    if (!button) {
      button = document.createElement('button')
      button.type = 'button'
      button.id = 'row-' + index
      button.append(document.createElement('b'), document.createElement('span'), document.createElement('span'))
      group.append(button)
      button.onclick = () => {
        const selected = picks.has(index)
        for (const other of group.querySelectorAll('button')) picks.delete(Number(other.id.slice(4)))
        if (!selected) picks.add(index)
        paintHand()
      }
    }
    if (picks.has(index)) current[index] = letters[1-start]
    button.setAttribute('aria-pressed', String(picks.has(index)))
    const signed = value => (value > 0 ? '+' : '') + value
    button.children[0].textContent = zh ? parts[index] : names[index]
    button.children[1].textContent = signed(attack) + (zh ? ' 攻击' : ' ATK')
    button.children[2].textContent = signed(speed) + (zh ? ' 速度' : ' SPD')
  }
  const result = assess(board, 'Bronze', current.join(''))
  const [a, , speed] = result.totals
  const win = picks.size === 2 && result.points === 1000
  const label = (cn,en) => zh ? cn : en
  byId('numbers').textContent = a + label(' 攻击', ' ATK') + ' · ' + speed + label(' 速度', ' SPD')
  byId('feedback').textContent = win ? label('满分 1000 / 1000', 'Perfect · 1,000 / 1,000')
    : picks.size === 0 ? label('起始 995 分。选两张冲满分！','Start at 995. Choose two to reach 1,000!')
    : speed < board.minSpd ? label('速度还差 ', 'Need more speed · +') + (board.minSpd-speed)
    : label('攻击还差 ', 'Need more attack · +') + (board.par-a)
  byId('won').hidden = !win
  byId('hand').classList.toggle('perfect', win)
}
byId('copy-puzzle').onclick = async () => {
  const link = byId('pass')
  try {
    await navigator.clipboard.writeText(link.value)
    byId('copied').textContent = zh ? '已复制' : 'Copied'
  } catch {
    link.hidden = false
    link.style.width = '100%'
    link.select()
    byId('copied').textContent = zh ? '请手动复制' : 'Copy manually'
  }
}
byId('reset').onclick = () => {
  picks.clear()
  paintHand()
}
render()
addEventListener('hashchange', followSection)
byId('lang').hidden = byId('filters').hidden = false
followSection()
