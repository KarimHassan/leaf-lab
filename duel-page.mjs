import {leaf,bloom,readChallenge,readPair,pairScore,parseStats,compare,canBeat} from './duel.mjs'
const $=id=>document.getElementById(id)
const fields=['a','d','s'].map($)
let zh=(new URLSearchParams(location.search).get('lang')||navigator.language).startsWith('zh')
let rival, pair, lastHash
const t=(en,cn)=>zh?cn:en
const txt=(id,...args)=>$(id).textContent=t(...args)
const stats=()=>parseStats(fields.map(x=>x.value))
function enter(nums){
  fields.forEach((f,i)=>f.value=nums[i])
  show()
}
function render(){
  const shared=readPair(location.hash)
  const other=readChallenge(location.hash)
  pair=!!shared || (!other && new URLSearchParams(location.search).get('mode')==='pair')
  rival=other||leaf
  const limit=rival.reduce((a,b)=>a+b)
  document.documentElement.lang=t('en','zh-CN')
  txt('lang','中文','English')
  txt('intro','Free practice','免费练习')
  txt('title','Can you beat '+rival[2]+' speed?','速度能超过 '+rival[2]+' 吗？')
  document.title=$('title').textContent+' · Celery'
  txt('challenge','Split '+limit+' points. Beat the rival on speed and either attack or defense. Ties earn nothing.','分配 '+limit+' 点。速度要超过对手，攻击或防御再赢一项。平局不算赢。')
  if (!canBeat(rival))txt('challenge','No winning split for this target. Compare the numbers, or challenge Leaf below.','这组数字没有获胜解。可以对比属性，也可以在下方挑战青铜叶子。')
  txt('rival',other?'Shared build':'Bronze Leaf #2',other?'对手配点':'青铜叶子 #2')
  $('face').hidden=!!other
  txt('source',other?'Unverified':'Draw snapshot',other?'数值未经验证':'抽卡时的属性')
  $('warning').hidden=!location.hash||!!other||!!shared
  txt('warning','Invalid link. Showing Leaf instead.','链接无效，已换成青铜叶子。')
  for(const [i,id] of ['ra','rd','rs'].entries())$(id).textContent=rival[i]
  txt('you','You','你')
  txt('gap','Gap','差值')
  txt('other','Rival','对手')
  txt('reset','Reset','重置')
  txt('sample','Try Silver Bloom','用白银花朵试试')
  txt('share','Share my stats','分享我的配点')
  txt('privacy','Compare any three displayed stats or make up a build. Silver Bloom uses its draw snapshot. Share only numbers you want others to see. Unverified practice, no wallet, prizes or live battles.','可以填实卡属性，也能自由配点。白银花朵使用抽卡时的数值。分享的三个数字公开可见，未经验证。练习无需钱包，没有奖品，天梯尚未开放。')
  txt('live','What will your first card roll?','你的第一张实卡会有多少速度？')
  txt('fees','Eligible wallets get the card price waived once on their first single Standard draw. A draw uses one slot or credit. Keeper prepayment and gas cost BNB. Accepted draws are random and nonrefundable.','符合条件的地址首次单抽 Standard 可免一次卡价。消耗一次额度或额外次数，仍需用 BNB 预付 Keeper 费用并支付网络 Gas。抽卡结果随机，受理后不可退款。')
  txt('preview','Preview without an address ↗','免地址预览费用 ↗')
  txt('after','Preview a draw · Keeper and gas cost BNB ↗','预览费用 · Keeper 和 Gas 需 BNB ↗')
  txt('ladder','3v3 preview ↗','3v3 预览 ↗')
  txt('guild','Already drawn? Check 100 Guild XP · no cash value ↗','已抽过卡？查看 100 点公会经验 · 无现金价值 ↗')
  txt('costs','First draw costs ↓','首抽费用 ↓')
  txt('mode',pair?'← One-card challenge':'Two-card challenge →',pair?'← 单卡挑战':'双卡挑战 →')
  $('table').classList.toggle('pair',pair)
  for(const id of ['flower','silver','ba','bd','bs'])$(id).hidden=!pair
  for(const [i,id] of ['ba','bd','bs'].entries())$(id).textContent=bloom[i]
  if(pair){
    txt('title','Beat both cards','一组配点，赢两张卡')
    document.title=$('title').textContent+' · Celery'
    txt('rival','Bronze Leaf + Silver Bloom','青铜叶子 + 白银花朵')
    txt('source','Two real draw snapshots','两次实抽的属性快照')
    txt('other','Leaf','叶子')
    txt('silver','Bloom','花朵')
    txt('challenge','Split 1,000 points. Beat each card on speed and one other stat. How much attack can you keep?','分配 1,000 点。对每张卡都要赢速度，再赢攻击或防御。你最多能保留多少攻击？')
    txt('gap','vs Leaf','比叶子')
    txt('share','Share this run','分享本局')
    txt('sample','Try a close call','试试差一点的解')
    txt('privacy','Share only these three practice stats. Anyone can replay your run. No wallet, prizes or live battles.','分享链接只带本局三项练习数值，所有人都能复盘。练习无需钱包，没有奖励，天梯尚未开放。')
  }
  txt('again','Challenge Leaf','挑战青铜叶子')
  txt('cards','Both snapshots','两张实卡回放')
  txt('agents','Play in chat · JSON','用 AI 试玩 · JSON')
  $('url').setAttribute('aria-label',t('Challenge URL','挑战链接'))
  const q='?lang='+t('en','zh')
  $('cards').href='replay.html'+q
  $('again').href='duel.html'+q
  $('mode').href='duel.html'+q+(pair?'':'&mode=pair')
  if(lastHash!==location.hash)enter(shared||rival)
  else show()
  lastHash=location.hash
}
function show(){
  $('url').hidden=true
  $('notice').textContent=''
  const yours=stats()
  $('share').disabled=!yours
  $('result').classList.remove('success')
  $('after').hidden=true
  if(!yours){
    for(const id of ['oa','od','os']){$(id).textContent='–';$(id).className=''}
    txt('result','Enter whole numbers from 1 to 65535.','请输入 1 到 65535 之间的整数。')
    return
  }
  const {delta,ahead,behind,total}=compare(yours,rival)
  for(const [i,id]of ['oa','od','os'].entries()){
    const d=delta[i]
    $(id).textContent=(d>0?'+':'')+d
    $(id).className=d>0?'win':d<0?'loss':''
  }
  const left=rival.reduce((a,b)=>a+b)-total
  if(pair){
    const {wins,cleared}=pairScore(yours)
    const score=Number(wins[0])+Number(wins[1])
    const msg=left>0?t('Add '+left+' points.','还差 '+left+' 点。'):
      left<0?t('Remove '+(-left)+' points.','多了 '+(-left)+' 点。'):
      cleared&&yours[0]===78?t('Perfect! 78 is the most attack you can keep.','满分！最多可保留 78 点攻击。'):
      cleared?t('Both beaten! '+yours[0]+' attack left. Can a friend do better?','双卡挑战成功！保留了 '+yours[0]+' 攻击。发给朋友比一比？'):
      yours[2]<=leaf[2]?t('Speed must beat 594.','速度需要超过 594。'):
      t('Beat Bloom on attack or defense too.','还需要在攻击或防御上赢过花朵。')
    $('result').classList.toggle('success',cleared)
    $('after').hidden=!cleared
    $('result').textContent=(left===0?score+'/2 · ':'')+msg
    return
  }
  const result=!canBeat(rival)?t('Comparison only.','仅对比。'):left>0?t('Add '+left+' points.','还差 '+left+' 点。'):
    left<0?t('Remove '+(-left)+' points for equal totals.','减去 '+(-left)+' 点才能同分挑战。'):
    delta[2]<=0?t('Boost speed to take the lead.','先把速度调到超过对手。'):
    ahead<2?t('Now beat attack or defense too.','还需赢攻击或防御。'):t('You won the speed challenge!','挑战成功！')
  $('result').textContent=t(total+' points · '+ahead+' ahead, '+behind+' behind. ',total+' 点 · 领先 '+ahead+' 项，落后 '+behind+' 项。')+result
  $('after').hidden=!(left===0 && delta[2]>0 && ahead>=2)
}
for(const f of fields)f.oninput=show
$('sample').onclick=()=>enter(pair?[79,326,595]:bloom)
$('costs').onclick=()=>{ $('live').scrollIntoView(); $('preview').focus({preventScroll:true}) }
$('reset').onclick=()=>enter(rival)
$('share').onclick=async()=>{
  const vals=stats()
  if(!vals)return
  const url='https://celery-web.github.io/leaf-lab/duel.html?lang='+t('en','zh')+(pair?'&mode=pair#pair=':'#stats=')+vals.join('-')
  $('url').value=url
  $('url').hidden=false
  try{
    await navigator.clipboard.writeText(url)
    if(pair)txt('notice','Link copied. A friend can change your three picks.','链接已复制，朋友可以调整你的三项配点。')
    else txt('notice','Link copied. Your stats set the new target.','链接已复制，对方将挑战你的配点。')
  }catch{
    $('url').select()
    txt('notice','Copy the link above to challenge a friend.','复制上面的链接，邀请朋友挑战。')
  }
}
$('url').onclick=()=>$('url').select()
$('lang').onclick=()=>{
  zh=!zh
  history.replaceState(null,'','?lang='+t('en','zh')+(pair?'&mode=pair':'')+location.hash)
  render()
}
addEventListener('hashchange',render)
render()
