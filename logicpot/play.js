'use strict'

// Use the same 32-bit sequence as generate.test.mjs. Read the visible puzzle
// instead of reproducing its rules or touching the published generator.
function puzzle(seed, level) {
  let n = seed
  const {prompt, answer} = generate(seed, level, () =>
    ((n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 2 ** 32))
  const [intro, ...sections] = prompt.split(/\n(?=Bronze\n|Silver\n)/)
  const speed = Number(intro.match(/(\d+) total speed/)[1])
  const defense = Number(intro.match(/(\d+) total defense/)?.[1] ?? 0)
  const sets = sections.map(text => {
    const [quality, ...lines] = text.split('\n')
    const rows = lines.map(line => {
      const [name, cards] = line.split('  ')
      return {name, cards: cards.split(' or ').map(card => card.split('/').map(Number))}
    })
    return {quality, rows, picks: Array(rows.length).fill(null)}
  })
  return {sets, speed, defense, prompt, answer: Number(answer)}
}

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const inRange = (value, low, high) => /^\d+$/.test(value) && +value >= low && +value <= high
const maxSeed = 2 ** 32 - 1
let seed = inRange(params.get('seed'), 0, maxSeed) ? +params.get('seed') : 42
let level = inRange(params.get('level'), 1, 4) ? +params.get('level') : 1
let zh = /^zh/i.test(params.get('lang') || navigator.language)
let board, active
const t = (en, cn) => zh ? cn : en

const copy = {
  title: ['Max out attack', '挑战最高攻击'],
  level: ['Level', '级别'],
  seed: ['Seed', 'Seed'],
  load: ['Load', '开题'],
  fresh: ['New', '换题'],
  clear: ['Reset', '重选'],
  choose: ['One per row', '每行选一张'],
  share: ['Share this puzzle', '一起挑战'],
  link: ['Copy link', '复制链接'],
  prompt: ['Copy for agent', '复制题给 Agent'],
  replay: ['Original set puzzle', '集卡小游戏'],
  practice: [
    'Free practice with fictional cards. No account, wallet or prizes.',
    '免费算分练习，卡牌数值随机生成，仅供练习。无需注册或钱包，无奖励。'
  ],
  live: ['Celery game ↗', 'Celery 正式游戏 ↗'],
  terms: [
    'In the separate Celery game, eligible addresses can use a slot or extra credit to waive the first Standard card price. Keeper prepayment and gas still cost BNB. Draws are random and accepted requests are nonrefundable.',
    '正式游戏中，符合条件的地址可用名额或额外额度免首张 Standard 卡价。Keeper 预付和 Gas 仍需 BNB。抽卡结果随机，受理后不可退款。'
  ]
}

function quality(set) {
  return t(set.quality, set.quality === 'Bronze' ? '青铜' : '白银')
}

function gameLink() {
  // Never share a local filesystem path or unrelated URL parameters.
  const url = new URL(location.protocol === 'file:' ? document.querySelector('[rel=canonical]').href : location.href)
  url.search = new URLSearchParams({seed, level, lang: zh ? 'zh' : 'en'})
  url.hash = ''
  return url.href
}

function agentPrompt() {
  if (!zh) return board.prompt
  const requirements = board.defense ? '，总防御至少 ' + board.defense : '，防御无要求'
  return [
    'Celery Leaf Lab · 八张卡算分挑战',
    '每个位置只选一张卡，八张卡的品质要相同。',
    '每张卡按攻击/防御/速度列出数据，数值不可调整。三项分别相加。',
    '总速度至少 ' + board.speed + requirements + '。总攻击最高能到多少？只给出一个整数。',
    ...board.sets.map(set => [quality(set), ...set.rows.map(({name, cards}) =>
      name + '  ' + cards.map(stats => stats.join('/')).join(' 或 '))].join('\n'))
  ].join('\n')
}

function resetNotice() {
  $('notice').textContent = ''
  $('manual').hidden = true
  $('manual').value = ''
}

async function share(content) {
  resetNotice()
  try {
    await navigator.clipboard.writeText(content)
    $('notice').textContent = t('Copied!', '已复制！')
  } catch {
    const hint = t('Select and copy the text below.', '请选中并复制下方的内容。')
    $('notice').textContent = hint
    $('manual').setAttribute('aria-label', hint)
    $('manual').hidden = false
    $('manual').value = content
    $('manual').focus()
    $('manual').select()
  }
}

const keys = ['atk', 'def', 'spd']
function icon(key) {
  return '<svg class="' + key + '" aria-hidden="true"><use href="#' + key + '"/></svg>'
}

function renderRows() {
  const set = board.sets[active]
  const stats = t(['attack', 'defense', 'speed'], ['攻击', '防御', '速度'])
  const rows = set.rows.map(({name, cards}, i) => {
    const row = document.createElement('div')
    row.className = 'row'
    row.setAttribute('role', 'radiogroup')
    row.setAttribute('aria-label', name)
    const title = document.createElement('strong')
    title.textContent = name
    row.append(title)
    cards.forEach((values, index) => {
      const letter = 'ABC'[index]
      const choice = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = name
      radio.value = letter
      radio.checked = set.picks[i] === index
      radio.setAttribute('aria-label', name + ' ' + letter + ', ' +
        values.map((v, j) => stats[j] + ' ' + v).join(', '))
      radio.onchange = () => {
        set.picks[i] = index
        score()
      }
      const face = document.createElement('span')
      face.className = 'card'
      face.innerHTML = '<b>' + letter + '</b>' + values.map((v, j) =>
        '<span>' + icon(keys[j]) + v + '</span>').join('')
      choice.append(radio, face)
      row.append(choice)
    })
    return row
  })
  $('rows').classList.toggle('three', level === 4)
  $('rows').replaceChildren(...rows)
  score()
}

function feedback(count, attack, defense, speed) {
  if (!count) return t('Pick eight cards for an instant score.', '选齐八张卡，自动算分。')
  if (count < 8) return t('Pick ' + (8 - count) + ' more to finish your set.', '还差 ' + (8 - count) + ' 张卡。')
  const missing = []
  if (defense < board.defense) missing.push((board.defense - defense) + t(' DEF', ' 防御'))
  if (speed < board.speed) missing.push((board.speed - speed) + t(' SPD', ' 速度'))
  if (missing.length) return t('Swap cards to gain ', '换卡加上 ') + missing.join(t(' and ', ' 和 ')) + t('.', '。')
  if (attack === board.answer) return t('Perfect! ' + attack + ' is the highest possible attack.', '通关！最高攻击为 ' + attack + '。')
  return level >= 3
    ? t('Targets met! Try swapping cards or quality for more ATK.', '已达标！试试换卡或换品质，提高攻击。')
    : t('Targets met! Swap a card for more ATK.', '已达标！试试换卡，提高攻击。')
}

function score() {
  const {picks, rows} = board.sets[active]
  const totals = [0, 0, 0]
  const count = picks.filter(x => x !== null).length
  picks.forEach((index, i) => {
    if (index !== null) rows[i].cards[index].forEach((value, j) => { totals[j] += value })
  })
  $('progress').textContent = count + ' / 8'
  $('clear').disabled = count === 0
  $('ticks').innerHTML = picks.map(v => '<i class="' + (v === null ? '' : 'filled') + '"></i>').join('')
  const labels = t(['ATK', 'DEF', 'SPD'], ['攻击', '防御', '速度'])
  const goals = [0, board.defense, board.speed]
  $('totals').innerHTML = totals.map((value, i) => {
    const goal = goals[i]
    const achieved = goal && value >= goal
    const caption = goal ? (achieved ? '✓ ' : '≥ ') + goal : i ? t('Free', '无要求') : t('Max', '最高')
    return '<div class="stat"><span>' + icon(keys[i]) + labels[i] + '</span><b>' + value +
      '</b><span class="target ' + (achieved ? 'met' : '') + '">' + caption + '</span></div>'
  }).join('')
  $('feedback').classList.toggle('win', count === 8 && totals[0] === board.answer &&
    totals[1] >= board.defense && totals[2] >= board.speed)
  $('feedback').textContent = feedback(count, ...totals)
  for (const [index, tab] of [...$('qualities').children].entries()) {
    const set = board.sets[index]
    tab.textContent = quality(set) + (level < 3 ? '' : ' ' + set.picks.filter(x => x !== null).length + '/8')
    if (level >= 3) tab.setAttribute('aria-pressed', index === active)
  }
}

function render() {
  resetNotice()
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  document.title = t('Eight-card challenge', '八张卡挑战') + ' · Celery Leaf Lab'
  $('lang').lang = zh ? 'en' : 'zh-CN'
  $('lang').textContent = t('中文', 'English')
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(...copy[el.dataset.t]) })
  $('rules').textContent = level === 1
    ? t('Pick eight Bronze cards. Reach the speed target with as much attack as possible.', '选八张青铜卡。总速度达标后，总攻击越高越好。')
    : t('Pick eight ' + (level < 3 ? 'Bronze cards' : 'cards of one quality') + '. Meet both defense and speed targets with as much attack as possible.',
        '选八张' + (level < 3 ? '青铜卡' : '同品质的卡') + '。总防御和总速度都要达标，总攻击越高越好。')
  $('seed').value = seed
  $('seed').setCustomValidity('')
  for (const button of document.querySelectorAll('#levels button')) {
    button.setAttribute('aria-pressed', +button.textContent === level)
  }
  $('qualities').replaceChildren(...board.sets.map(({quality}, index) => {
    const tab = document.createElement(level < 3 ? 'span' : 'button')
    tab.className = quality
    if (level >= 3) tab.onclick = () => {
      active = index
      renderRows()
    }
    return tab
  }))
  renderRows()
  if (/^https?:$/.test(location.protocol)) {
    try { history.replaceState(null, '', gameLink()) } catch { /* May be embedded in an opaque origin. */ }
  }
}

function start(nextSeed, nextLevel) {
  level = nextLevel
  seed = nextSeed
  board = puzzle(seed, level)
  active = 0
  render()
}

for (const button of document.querySelectorAll('#levels button')) {
  button.onclick = () => {
    const target = +button.textContent
    if (target !== level) start(seed, target)
  }
}
$('seed').oninput = () => $('seed').setCustomValidity('')
$('seedForm').onsubmit = event => {
  event.preventDefault()
  const input = $('seed')
  if (!inRange(input.value.trim(), 0, maxSeed)) {
    input.setCustomValidity(t('Use a whole number from 0 to 4294967295.', '请输入 0 到 4294967295 的整数。'))
    input.reportValidity()
    return
  }
  start(+input.value, level)
}
$('new').onclick = () => start((seed + 1 + Math.floor(Math.random() * maxSeed)) >>> 0, level)
$('clear').onclick = () => {
  board.sets[active].picks.fill(null)
  renderRows()
}
$('lang').onclick = () => {
  zh = !zh
  render()
}
$('copyLink').onclick = () => share(gameLink())
$('copyPrompt').onclick = () => share(agentPrompt())
start(seed, level)
