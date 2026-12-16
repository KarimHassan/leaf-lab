import {picture} from './pack-art.mjs'

const get = id => document.getElementById(id)
const zh = new URLSearchParams(location.search).get('lang') === 'zh'
const board = deal(39,5)
const data = 'https://celery-web.github.io/leaf-lab/graft.json'
const middle = 'BACAAB'
const prompt = zh
  ? '和我挑战 Celery 的最后一对。读取 '+data+'，用完整牌局找攻击最高的合法组合，给我品质、8 个字母和三项总值。先别告诉我最佳答案，让我选完再对比。只玩离线谜题。'
  : 'Play Celery’s last pair with me. Use the full board at '+data+' to find the legal set with the most attack. Wait for my pick before revealing your quality, eight letters and three totals. Practice only.'
if (zh) {
  document.documentElement.lang = 'zh-CN'
  document.title = 'Celery 练习场 · 最后一对'
  Object.entries({
    mode:'免费练习', locale:'EN', level:'青铜套装 · 牌局 39', title:'最后一对，选哪组？',
    goal:'已选好 6 张。根和核心必须用同一个字母。看下面三组最终属性，防御和速度达标后，哪组攻击最高？',
    pair:'根 + 核心', race:'你的 Agent 能赢你吗？', invite:'让 Agent 从头选 8 张卡，还可以改用白银套装。把你的选择和它的结果比一比。',
    copy:'复制挑战词', read:'完整牌局 JSON',free:'免费练习，无需钱包，没有奖品或链上卡牌。',
    real:'在 BNB Chain 首次抽卡', cost:'符合条件的地址可以免一次标准卡卡价。每次抽卡消耗一次机会或额外额度，结算预付款和 Gas 仍需 BNB。随机出卡，受理后不可退款。',
    terms:'查看首抽条件 ↗',fees:'两次真实抽卡费用',more:'挑战 14 包',long:'在 NoHumans 试五关 ↗'
  }).forEach(([id,text]) => { get(id).textContent = text })
  get('locale').href = '?lang=en'
  get('more').href = 'pack.html?race=14&lang=zh'
  get('fees').href = 'replay.html?lang=zh#fees'
  get('fallback').setAttribute('aria-label','挑战词')
}
get('root').src = picture(0,0)
get('core').src = picture(0,7)
const labels = zh ? ['攻击 ↑','防御 ≥','速度 ≥'] : ['ATK ↑','DEF ≥','SPD ≥']
const goals = [labels[0],labels[1]+board.minDef,labels[2]+board.minSpd]
function cell(tag,value) {
  const elem = document.createElement(tag)
  elem.textContent = value
  return elem
}
get('targets').append(...['',...goals].map(t=>cell('span',t)))
get('verdict').textContent = zh ? '点选 A、B 或 C，查看这套牌的得分。' : 'Tap A, B or C to score the final totals above.'
for (const letter of 'ABC') {
  const pick = assess(board,'Bronze',letter+middle+letter)
  const [atk,def,spd] = pick.totals
  const button = document.createElement('button')
  button.className = 'option'
  button.type = 'button'
  button.setAttribute('aria-pressed','false')
  const stats = zh ? ['攻击','防御','速度'] : ['attack','defense','speed']
  button.setAttribute('aria-label',[letter,...stats.map((s,i)=>s+' '+pick.totals[i])].join(', '))
  button.append(cell('b',letter),...pick.totals.map(t=>cell('span',t)))
  button.onclick = () => {
    for (const other of get('rows').children) other.setAttribute('aria-pressed',String(button===other))
    get('code').textContent = [...pick.code].join(' ')
    const difference = board.par-atk
    let feedback
    if (!pick.valid) feedback = zh ? '攻击虽高，防御还差 '+(board.minDef-def)+' 点。再选一次！' : 'Big attack, but defense falls '+(board.minDef-def)+' short. Try again!'
    else if (difference) feedback = zh ? '达标了！攻击还能再加 '+difference+' 点。' : 'Both minimums met. You can still gain '+difference+' attack.'
    else feedback = zh ? '满分！防御多 '+(def-board.minDef)+' 点，速度只多 '+(spd-board.minSpd)+' 点。' : 'Perfect! You cleared defense by '+(def-board.minDef)+' and speed by just '+(spd-board.minSpd)+'.'
    get('verdict').textContent = pick.points+' / 1000 · '+feedback
  }
  get('rows').append(button)
}
get('copy').onclick = async () => {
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
