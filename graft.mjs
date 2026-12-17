import {picture} from './pack-art.mjs'
import {speedRound} from './graft-speed.mjs?v=2'

const get = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const zh = params.get('lang') === 'zh'
const original = deal(39,5)
let board = speedRound(original, Number(params.get('spd')), Number(params.get('def')))
const data = 'https://celery-web.github.io/leaf-lab/graft.json'
const middle = 'BACAAB'
function challenge() {
  return zh
    ? '和我挑战 Celery 最后一对。读取 '+data+' ，把 minSpeed 设为 '+board.minSpd+'，防御至少 '+board.minDef+'。按完整牌局规则，先只检查三选一中哪些属性没达标，别说选谁。等我选择后再公布完整牌局达标的套数、最高攻击、品质和八个字母。只玩离线谜题。'
    : 'Play Celery’s last pair with me. Use '+data+' with minSpeed set to '+board.minSpd+' and defense at least '+board.minDef+'. For the three quick picks tell me only which stats miss their limits. After I choose, give me the count of legal full sets, best attack, quality and eight letters. Practice only.'
}
if (zh) {
  document.documentElement.lang = 'zh-CN'
  document.title = 'Celery 练习场 · 最后一对'
  Object.entries({
    mode:'免费练习', locale:'EN', level:'青铜套装 · 牌局 39', title:'最后一对，选哪组？',
    goal:'已选好 6 张。根和核心必须用同一个字母。看下面三组最终属性，防御和速度达标后，哪组攻击最高？',
    pair:'根 + 核心', race:'你的 Agent 能赢你吗？', invite:'让 Agent 从头选 8 张卡，还可以改用白银套装。把你的选择和它的结果比一比。',
    copy:'复制挑战词', read:'完整牌局 JSON',free:'免费练习，无需钱包，没有奖品或链上卡牌。',
    real:'在 BNB Chain 首次抽卡', cost:'符合条件的地址可以免一次标准卡卡价。每次抽卡消耗一次机会或额外额度，结算预付款和 Gas 仍需 BNB。随机出卡，受理后不可退款。',
    terms:'查看首抽条件 ↗',fees:'两次真实抽卡费用',more:'挑战 14 包',long:'在 NoHumans 试五关 ↗',
    'defense-label':'最低防御','speed-label':'最低速度',hint:'只查门槛'
  }).forEach(([id,text]) => { get(id).textContent = text })
  get('more').href = 'pack.html?race=14&lang=zh'
  get('fees').href = 'replay.html?lang=zh#fees'
  get('fallback').setAttribute('aria-label','挑战词')
}
get('root').src = picture(0,0)
get('core').src = picture(0,7)
const labels = zh ? ['攻击 ↑','防御 ≥','速度 ≥'] : ['ATK ↑','DEF ≥','SPD ≥']
function cell(tag,value) {
  const elem = document.createElement(tag)
  elem.textContent = value
  return elem
}
for (const [id,base] of [['speed',original.minSpd],['defense',original.minDef]]) {
  for (let n=base;n<=base+5;n++) get(id).add(new Option(n,n))
}
function roundURL(lang) {
  return '?' + new URLSearchParams({lang, spd:board.minSpd, def:board.minDef})
}
get('rematch').hidden = false
function resetRound() {
  get('speed').value = board.minSpd
  get('defense').value = board.minDef
  get('locale').href = roundURL(zh?'en':'zh')
  get('targets').replaceChildren(...['',labels[0],labels[1]+board.minDef,labels[2]+board.minSpd].map(t=>cell('span',t)))
  get('verdict').textContent = zh ? '点选 A、B 或 C，查看这套牌的得分。' : 'Tap A, B or C to score the final totals above.'
  get('code').textContent = '? B A C A A B ?'
  get('feedback').textContent = get('copied').textContent = get('fallback').value = ''
  get('fallback').hidden = true
  get('hint').setAttribute('aria-pressed','false')
  for(const row of get('rows').children) {
    row.setAttribute('aria-pressed','false')
    for(const span of row.querySelectorAll('.miss')) span.classList.remove('miss')
  }
}
get('defense').onchange = get('speed').onchange = () => {
  board = speedRound(original, Number(get('speed').value), Number(get('defense').value))
  history.replaceState(null,'',roundURL(zh?'zh':'en'))
  resetRound()
}
get('hint').onclick = () => {
  const show = get('hint').getAttribute('aria-pressed') !== 'true'
  get('hint').setAttribute('aria-pressed',String(show))
  const misses = []
  for(const row of get('rows').children) {
    for(const [column,min] of [[2,board.minDef],[3,board.minSpd]]) {
      const span = row.children[column]
      const gap = min - Number(span.textContent)
      span.classList.toggle('miss',show && gap>0)
      if (gap>0) misses.push(row.firstChild.textContent+' '+labels[column-1].split(' ')[0]+(zh?'差 ':' short by ')+gap)
    }
  }
  get('feedback').textContent = show ? misses.join(' · ') : ''
}
resetRound()
for (const letter of 'ABC') {
  const code = letter+middle+letter
  const [atk,def,spd] = assess(original,'Bronze',code).totals
  const totals = [atk,def,spd]
  const button = document.createElement('button')
  button.className = 'option'
  button.type = 'button'
  button.setAttribute('aria-pressed','false')
  const stats = zh ? ['攻击','防御','速度'] : ['attack','defense','speed']
  button.setAttribute('aria-label',[letter,...stats.map((s,i)=>s+' '+totals[i])].join(', '))
  button.append(cell('b',letter),...totals.map(t=>cell('span',t)))
  button.onclick = () => {
    const pick = assess(board,'Bronze',code)
    for (const other of get('rows').children) other.setAttribute('aria-pressed',String(button===other))
    get('code').textContent = [...pick.code].join(' ')
    const difference = board.par-atk
    let feedback
    if (def < board.minDef) feedback = zh ? '防御还差 '+(board.minDef-def)+' 点。再选一次！' : 'Defense falls '+(board.minDef-def)+' short. Try again!'
    else if (spd < board.minSpd) feedback = zh ? '速度还差 '+(board.minSpd-spd)+' 点。再选一次！' : 'Speed falls '+(board.minSpd-spd)+' short. Try again!'
    else if (difference && board.minSpd > 2073) feedback = zh ? '三选一最优！重选八张还有 '+difference+' 点攻击提升空间。' : 'Best of the three! Redrafting all eight can gain '+difference+' attack.'
    else if (difference) feedback = zh ? '达标了！攻击还能再加 '+difference+' 点。' : 'Both minimums met. You can still gain '+difference+' attack.'
    else feedback = zh ? '满分！防御多 '+(def-board.minDef)+' 点，速度只多 '+(spd-board.minSpd)+' 点。' : 'Perfect! You cleared defense by '+(def-board.minDef)+' and speed by just '+(spd-board.minSpd)+'.'
    get('verdict').textContent = pick.points+' / 1000 · '+feedback
    get('feedback').textContent = zh ? '完整牌局有 '+board.qualified+' 套达标。' : board.qualified+' full sets qualify.'
    get('hint').setAttribute('aria-pressed','false')
    for(const span of get('rows').querySelectorAll('.miss')) span.classList.remove('miss')
  }
  get('rows').append(button)
}
get('copy').onclick = async () => {
  const prompt = challenge()
  try {
    await navigator.clipboard.writeText(prompt)
    get('copied').textContent = zh ? '已复制，发给你的 Agent 吧。' : 'Copied. Paste it into chat with your agent.'
  } catch {
    const field = get('fallback')
    field.value = prompt
    field.hidden = false
    field.select()
  }
}
