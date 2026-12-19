import { picture } from './pack-art.mjs'
import { leaf, materials, rules, feeCents, issue, odds, practice, readRival, duelGoal, scoreLink } from './grow.mjs'

const $ = key => document.getElementById(key)
const q = new URLSearchParams(location.search)
let zh = (q.get('lang') || navigator.language).toLowerCase().startsWith('zh')
const tr = (en, cn) => zh ? cn : en
const set = (key,...words) => { $(key).textContent = tr(...words) }
const lang = () => zh ? 'zh' : 'en'
const pct = value => (value*100).toFixed(2) + '%'
const chances = odds()
const fee = (feeCents/100).toFixed(2)
const initial = readRival(location.hash)
let duel = initial === null ? null : duelGoal(initial)
let selected = []
let outcome = null
const buttons = materials.map((mat,i) => {
  const el = document.createElement('button')
  const art = new Image(72,72)
  art.alt = ''
  art.src = picture(Number(mat.quality === 'Silver'),mat.slot)
  el.className = mat.quality === 'Silver' ? 'silver' : 'copper'
  el.append(document.createElement('i'),art,document.createElement('strong'),document.createElement('small'))
  $('cards').append(el)
  el.onclick = () => {
    if (outcome) return
    if (selected.includes(i)) selected = selected.filter(n => n !== i)
    else selected = [...selected.slice(-1),i]
    paint()
  }
  return el
})

function headline() {
  if (!duel) set('title','Can you hit 700 speed?','速度能上 700 吗？')
  else if (duel.match) set('title','Can you match 712?','你也能跑到 712 吗？')
  else set('title','Can you beat '+duel.rival+'?','能跑赢 '+duel.rival+' 吗？')
  document.title = $('title').textContent + ' · Celery'
  if (duel?.match) set('intro','Tie for first in one try. Free practice. No wallet or prizes.','最高速度 712，追平就赢。免费练习，免钱包，无奖励。')
  else if (duel) set('intro','One try at '+duel.required+'+ speed. Free practice. No wallet or prizes.',
    '试一次，速度到 '+duel.required+' 就赢。免费练习，免钱包，无奖励。')
  else set('intro','Try Leaf #2. No wallet, cost or prizes.','培养实卡 #2 的副本，免钱包，无奖励。')
  $('versus').hidden = !duel
  if (!duel) {
    set('q','What are my odds of 700?','一次冲到 700 的概率是多少？')
    return
  }
  const {rival, required, chance, match} = duel
  const p = pct(chance.allAttempts)
  set('q','Odds of winning vs. hitting 700','赢下挑战和达到 700 各有多难？')
  const rule = match ? tr('712 is the maximum. Match it to win.', '712 已经是上限，追平即赢。') :
    tr('Beat '+rival+' with '+required+' or more. A tie falls short.', '超过 '+rival+' 才赢，至少要 '+required+'，打平不算。')
  $('versus').textContent = rule + tr(' '+chance.hits+' of '+chance.steps+' bonuses work. Including failure, your chance is '+p+'.',
    chance.steps+' 档增幅中有 '+chance.hits+' 档能赢。算上失败，胜率 '+p+'。')
}

function shareScore(speed) {
  const {match} = duelGoal(speed)
  const verb = match ? tr('match','追平') : tr('beat','超过')
  return tr('My Celery Leaf got '+speed+' speed. Can you '+verb+' '+speed+' in one try? Pick two cards and roll once. Free practice, no wallet or prizes. ',
    '我的 Celery 叶子速度是 '+speed+'。你能一次'+verb+' '+speed+' 吗？选两张材料，试一次。免费练习，免钱包，无奖励。') + scoreLink(speed,lang())
}

function matchResult(speed) {
  $('match').hidden = !duel
  if (!duel) return
  const {rival, required, match, chance} = duel
  const won = speed >= required
  const label = won ? (match ? tr('Matched the max!','追平上限！') : tr('You win!','赢了！')) :
    speed === rival ? tr('Tie','打平') : tr('You lost','没赢')
  $('match').classList.toggle('won', won)
  const verdict = document.createElement('strong')
  verdict.textContent = label+' · '+speed+' vs '+rival
  const goal = match ? tr('Match 712 to win','追平 712 就赢') : tr(required+'+ to win','达到 '+required+' 才赢')
  $('match').replaceChildren(verdict, ' '+goal+' · '+tr('Win chance ','胜率 ')+pct(chance.allAttempts))
}

function copyText() {
  const path = 'https://celery-web.github.io/leaf-lab/grow.json'
  if (duel) return tr(
    'Play this free Celery Leaf hand in chat. Target '+duel.required+' speed or higher. Which materials fit? What is the chance of winning in one attempt, including failure? Compare with the odds of reaching 700. No wallet, payment or live actions. ',
    '在聊天里试这手 Celery 叶子。挑战目标是速度至少 '+duel.required+'。哪两张材料合适？计入失败，一次获胜的概率是多少？和速度达到 700 比较。只做练习，不用钱包，不付费，不操作链上资产。'
  ) + path
  return tr(
    'Try this Celery Leaf #2 hand. Which two cards can train it? It starts at 594 SPD. Upgrading succeeds 95% of the time. On success SPD gains 15.00%–20.00% of its base, uniform in steps of 0.01%, rounded down. What are the odds of reaching at least 700 in one attempt, including failure? Use this free practice hand only. No wallet or transactions. ',
    '试试 Celery 叶子 #2，哪两张卡能当材料？速度 594，升阶成功率 95%。成功后速度按基础值增加 15.00% 到 20.00%，每 0.01% 一档，等概率，向下取整。算上失败，一次达到 700 速度的概率是多少？只看这手免费练习，不连钱包、不交易。'
  ) + path
}

function render() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  $('lang').textContent = tr('中文','EN')
  $('lang').lang = zh ? 'en' : 'zh-CN'
  set('free','Free practice','免费练习')
  set('jump','Draw fees ↓','首抽费用 ↓')
  headline()
  set('name','Bronze Leaf','青铜叶子')
  set('wind','Wind','风')
  set('atk','ATK','攻击')
  set('def','DEF','防御')
  set('spd','SPD','速度')
  set('pick','Pick two materials','选两张材料卡')
  set('rule','Match quality and tier. Positions can differ.','品质和 T 阶要相同，部位可以不同。')
  set('a','95% is the chance of reaching T2. On success, attack, defense and speed each gain 15.00–20.00% of their base, in separate rolls. Speed lands from '+chances.min+' to '+chances.max+'.',
    '95% 是升到 T2 的概率。成功后，攻、防、速各自按基础值增加 15.00% 到 20.00%，分别随机。速度在 '+chances.min+' 到 '+chances.max+' 之间。')
  set('b','At +17.84%, 594 becomes 699 after rounding down. At +17.85%, it hits 700. Assuming uniform 0.01% steps, '+chances.hits+' of '+chances.steps+' rolls work. Including failure, that’s 95% × 216/501 ≈ '+pct(chances.allAttempts)+'.',
    '594 加 17.84% 后向下取整是 699，增幅达到 17.85% 才能上 700。假设每 0.01% 一档且等概率，'+chances.steps+' 档里有 '+chances.hits+' 档达标。算上失败，95% × 216/501 ≈ '+pct(chances.allAttempts)+'。')
  set('c','BSC block '+rules.block+'. In the live game this Leaf would need two other eligible Bronze T1 cards. Success or failure keeps the main card but uses both materials and the full fee. This example would cost '+fee+' CELERY plus BNB for Keeper and gas. Check live terms before deciding.',
    'BSC 区块 '+rules.block+' 的规则快照。正式升阶要另备两张符合条件的青铜 T1。无论成败，主卡保留，两张材料和费用都会消耗。按示例计算需 '+fee+' CELERY，另用 BNB 支付 Keeper 和 Gas。操作前要重新核价。')
  set('rules','See the upgrade rules ↗','查看正式升阶规则 ↗')
  set('live','Your first Celery card','抽一张自己的卡')
  set('fees','The first eligible Standard request waives one card price. In a batch, pay for the rest. You need a slot or credit and BNB for Keeper prepayment and gas. Cards are random. No refunds once accepted.',
    'BNB Chain 上，符合条件的首次 Standard 抽卡免一张卡价。一次抽多张，其余照价。仍需一次额度或额外次数，用 BNB 预付 Keeper 并支付网络 Gas。抽卡随机，受理后不可退款。')
  set('draw','See first draw costs ↗','先看首抽费用 ↗')
  set('receipt','Leaf #2 cost 0.0000724402 BNB with gas','叶子 #2 含 Gas 实付 0.0000724402 BNB')
  $('receipt').href = 'replay.html?lang='+lang()+'&card=leaf#ticket'
  set('challenge','Pass this hand to your AI','把同一手牌交给 AI')
  set('challengeText','Ask which two cards it would use, then compare its odds with yours. The practice deck never changes your collection.',
    '请它挑出两张材料，再对比你们算出的概率。练习不会改动真实卡牌。')
  set('share','Copy the question','复制题目')
  set('chat','Chat hand','题目数据')
  set('newest','Challenge the latest card','挑战最新卡')
  $('newest').href = 'duel.html?lang='+lang()+'#board'
  set('rematch','Play a card number','用卡号出题')
  $('rematch').href = 'rematch.html?lang='+lang()+'#lookup'
  set('ladder','3v3 preview ↗','3v3 预告 ↗')
  paint()
}

function paint() {
  clearCopy()
  $('moves').classList.toggle('done', Boolean(outcome))
  $('sendScore').hidden = !outcome
  $('match').hidden = true
  $('tier').textContent = outcome?.success ? 'T2' : 'T1'
  $('power').textContent = tr('Power ','战力 ') + (outcome?.power ?? leaf.power)
  $('hero').classList.toggle('raised',Boolean(outcome?.success))
  const stats = outcome?.stats ?? leaf.stats
  document.querySelectorAll('.line').forEach((line,i)=>{
    line.querySelector('strong').textContent = stats[i]
    line.querySelector('b').style.width = (stats[i] / 720 * 100)+'%'
  })

  $('count').textContent = selected.length+' / 2'
  buttons.forEach((btn,i) => {
    const m = materials[i], on = selected.includes(i)
    const tag = m.quality === 'Bronze' ? tr('Bronze','青铜') : tr('Silver','白银')
    const letter = 'ABCD'[i]
    const title = tr(...m.title)
    btn.setAttribute('aria-pressed',String(on))
    btn.classList.toggle('spent',Boolean(outcome && on))
    btn.disabled = !!outcome
    btn.querySelector('strong').textContent = title
    btn.querySelector('i').textContent = on ? '✓ '+letter : letter
    btn.querySelector('small').textContent = tag+' T'+m.tier
    btn.setAttribute('aria-label',letter+' '+title+' '+tag+' T'+m.tier)
  })
  const problem = issue(selected)
  $('try').disabled = Boolean(problem)
  $('status').hidden = !outcome
  if (!outcome) {
    $('status').textContent = ''
    set('try','Try T1 → T2 for free','免费试升 T2')
    if (problem === 'quality') set('explain','Leaf matches the position. Silver is the wrong quality. Swap it for Bronze.','叶子部位相同，但白银不能当青铜材料。再点一下换掉它。')
    else if (problem === 'tier') set('explain','A T2 Leaf is one tier too high. Find another T1.','T2 叶子高了一阶，再找一张 T1。')
    else if (problem === 'two') set('explain','The main card stays. Both materials are used even if the upgrade fails.','主卡保留。即使升阶失败，也会消耗两张材料。')
    else if (duel) set('explain','95% chance of T2. You need '+duel.required+' speed to win.','有 95% 的概率升到 T2。速度达到 '+duel.required+' 才能赢。')
    else set('explain','Two Bronze T1s fit. 95% chance of T2. Will that be enough for 700?','两张青铜 T1，匹配成功！升阶成功率 95%，速度就能上 700 吗？')
    return
  }
  set('try','Play again','再试一次')
  const speed = stats[2]
  set('sendScore','Copy '+speed+' challenge','复制 '+speed+' 挑战')
  matchResult(speed)
  if (outcome.success) {
    const gain = '+'+(outcome.rolls[2]/100).toFixed(2)+'%'
    if (duel && outcome.reached) set('status','T2 upgrade · 700 reached','升阶到 T2 · 达到 700')
    else if (duel) set('status','T2 upgrade · '+(700-speed)+' short of 700','升阶到 T2 · 离 700 还差 '+(700-speed)+' 点')
    else if (outcome.reached) set('status','T2 · '+speed+' speed. Hit 700!','T2 · 速度 '+speed+'，达到 700！')
    else set('status','T2 · '+speed+' speed. '+(700-speed)+' short of 700.','T2 · 速度 '+speed+'，离 700 还差 '+(700-speed)+' 点。')
    set('explain','594 → '+speed+' ('+gain+'). Both practice cards spent. Your collection is unchanged.',
      '速度 594 → '+speed+'（'+gain+'）。两张练习材料已消耗，真实卡牌没有改变。')
  } else {
    set('status','Failed · T1 stays at 594 speed','升阶失败 · 仍是 T1，速度 594')
    set('explain','Both practice materials are gone. You keep the Leaf. Nothing happened on-chain.','两张练习材料消耗了，主卡还在。没有链上操作。')
  }
}
$('try').onclick = () => {
  if (outcome) { selected = []; outcome = null }
  else if (!issue(selected)) outcome = practice(selected)
  paint()
  if (outcome && duel) {
    $('moves').scrollIntoView({block:'nearest'})
    $('match').scrollIntoView({block:'nearest'})
  }
}
$('lang').onclick = () => {
  zh = !zh
  history.replaceState(null,'','?lang='+lang()+location.hash)
  render()
}
function clearCopy() {
  for (const key of ['clip','scoreClip']) {
    $(key).hidden = true
    $(key).value = ''
  }
  $('feedback').textContent = ''
  $('scoreMessage').textContent = ''
}

async function copy(value, field, feedback) {
  clearCopy()
  const el = $(field)
  el.value = value
  try {
    await navigator.clipboard.writeText(value)
    if (el.value === value) set(feedback,'Copied','已复制')
  } catch {
    if (el.value !== value) return
    el.hidden = false
    el.focus()
    el.select()
    set(feedback,'Select and copy','请手动复制')
  }
}
$('share').onclick = () => copy(copyText(),'clip','feedback')
$('sendScore').onclick = () => {
  if (outcome) copy(shareScore(outcome.stats[2]),'scoreClip','scoreMessage')
}
$('jump').onclick = event => {
  if (!duel || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  $('official').focus({preventScroll:true})
  $('official').scrollIntoView()
}
window.addEventListener('hashchange', () => {
  const rival = readRival(location.hash)
  // Pasting another challenge into the same tab may change only the fragment.
  // Do not compare the previous roll against a newly received score.
  if (rival !== null && rival !== duel?.rival) {
    selected = []
    outcome = null
    $('math').open = false
    window.scrollTo(0,0)
  }
  duel = rival === null ? null : duelGoal(rival)
  render()
})
render()
