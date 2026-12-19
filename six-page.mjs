import {hands,letters,play,readShared,rivals,sharedURL,versus} from './six.mjs'
import {picture} from './pack-art.mjs'

const $=id=>document.getElementById(id)
const el=(name,text='',css='')=>{
  const r=document.createElement(name)
  if(css)r.className=css
  if(text!=='')r.textContent=text
  return r
}
const url=new URL(location.href)
let zh=(url.searchParams.get('lang')||navigator.language).toLowerCase().startsWith('zh')
const t=(en,cn)=>zh?cn:en
const lang=()=>zh?'zh':'en'
const set=(id,...s)=>$(id).textContent=t(...s)
const labels=()=>t(['ATK','DEF','SPD'],['攻击','防御','速度'])
const parts=()=>t(['Root','Stem','Leaf','Heart','Seed','Bloom','Crown','Core'],['根','茎','叶子','心','种子','花朵','冠','核心'])
const rivalNames=()=>[parts()[2],parts()[5]]
const qualities=()=>t(['Bronze','Silver','Gold','Platinum','Diamond'],['青铜','白银','黄金','铂金','钻石'])
let round=0,selections=[],shown=null,revision=0,copyRev=0

function icon(src){
  const img=el('img')
  img.alt=''
  img.src=src
  img.width=img.height=38
  return img
}
function heading(){
  const row=el('div','','row head')
  row.setAttribute('aria-hidden','true')
  row.append(el('span'),...labels().map(name=>el('span',name)))
  return row
}
function rivalBoard(){
  $('versus').replaceChildren(heading())
  rivals.forEach((stats,i)=>{
    const line=el('div','','row')
    const who=el('div','','identity')
    who.append(icon(i?'bloom.svg':'leaf.svg'),el('span',rivalNames()[i]))
    line.append(who,...stats.map(x=>el('span',x)))
    $('versus').append(line)
  })
}

function row(card, index, answer){
  const opening=index===null
  const selecting=!opening&&!answer
  const node=el(selecting?'button':'div','','row')
  const id=el('span','','identity')
  if(!opening)id.append(el('span',letters[index],'letter'))
  if(card.position!==undefined){
    const part=parts()[card.position]
    id.append(icon(picture(card.quality??0,card.position)),el('span',part,'part'))
  }else id.append(el('span',t('Shared','分享的卡')))
  node.append(id)
  const hit=opening||answer?.pick===index
  const points=hit?versus(card.stats).gaps:undefined
  node.classList.toggle('kept',hit)
  node.classList.toggle('best',!opening && answer?.winner===index)
  for(const [i,n] of card.stats.entries()){
    const cell=el('span',n)
    if(hit){
      const wins=Number(points[0][i]>0)+Number(points[1][i]>0)
      cell.append(el('span','+'+wins,'point'+(wins?'':' none')))
    }
    node.append(cell)
  }
  if(selecting){
    node.setAttribute('aria-label',[letters[index],parts()[card.position],...labels().map((l,k)=>l+' '+card.stats[k])].join(', '))
    node.onclick=()=>{
      if(shown||selections.length!==round)return
      cancelRead()
      selections.push(letters[index])
      draw()
      focusResult()
    }
  }
  return node
}
function focusResult(){
  $('outcome').focus({preventScroll:true})
  $('moves').scrollIntoView({block:'nearest'})
  $('outcome').scrollIntoView({block:'nearest'})
}

function pointsFor(stats){
  const {gaps,points}=versus(stats)
  const details=gaps.map((gap,k)=>{
    const wins=labels().filter((_,i)=>gap[i]>0)
    const label=wins.length?wins.join(t(' + ','、')):t('no wins','无得分')
    return rivalNames()[k]+' · '+label
  })
  return {points,details}
}
function showCard(card){
  const {points,details}=pointsFor(card.stats)
  const isReal=card.id!==undefined
  set('your',isReal?'Card #'+card.id:'Shared stats',isReal?'卡号 '+card.id:'分享的属性')
  $('track').textContent=isReal?qualities()[card.quality]+' T'+card.tier:t('Unverified','未核实')
  $('picks').append(row(card,null))
  const title=el('h3',t(points+' of 6 points',points+' / 6 分'))
  $('outcome').append(title,el('p',details.join(t('. ','。'))+t('.','。')))
  if(isReal){
    const state=card.pending?t('Pending','处理中'):card.archived?t('Archived','已消耗'):t('Current stats','当前属性')
    $('outcome').append(el('small',state+t(' · BNB Chain block ',' · BNB Chain 区块 ')+card.block))
  }
  $('outcome').append(el('p',t('Challenge a friend to match this score. Only the three numbers are shared.','邀朋友比一比。链接只含三项属性。')))
  set('next','Try the hands','去选牌')
}
function showHand(){
  const answer=selections.length>round?play(round,selections[round]):null
  set('your','Pick one card','三选一')
  set('track','Hand '+(round+1)+' / '+hands.length,'第 '+(round+1)+' / '+hands.length+' 局')
  hands[round].forEach((c,i)=>$('picks').append(row(c,i,answer)))
  if(!answer)return
  const {winner,pick,scores,points}=answer
  const details=pointsFor(hands[round][pick].stats).details
  const line=letters[pick]+' · '+points+' / 6'
  $('outcome').append(el('h3',line+t(pick===winner?' · Best pick!':' · '+letters[winner]+' scores '+scores[winner],pick===winner?' · 最佳选择！':' · '+letters[winner]+' 得 '+scores[winner]+' 分')),
    el('p',details.join(t('. ','。'))+t('.','。')))
  const note=[
    t('Crown ties Bloom at 458 attack. Core wins that point by one.','冠的攻击与花朵同为 458。核心多 1 点，拿下这分。'),
    t('Stem beats Bloom on speed by one. Root and Bloom only tie it.','茎的速度比花朵高 1 点，根和花朵都只打平。'),
    t('Heart scores twice on defense and once each on attack and speed.','心的防御拿 2 分，攻击和速度各拿 1 分。')
  ]
  $('outcome').append(el('p',note[round]))
  const done=selections.length===hands.length
  if(done)$('outcome').prepend(el('h3',t('Final score · ','总分 · ')+total()+' / 12'))
  set('next',done?'Play again':'Next hand →',done?'再来一轮':'下一局 →')
}
function total(){
  return selections.reduce((n,a,i)=>n+play(i,a).points,0)
}
function clearCopy(){
  copyRev++
  $('manual').value=''
  $('manual').hidden=true
  $('notice').textContent=''
}
function draw(){
  clearCopy()
  document.documentElement.lang=lang()
  set('lang','中文','EN')
  $('manual').setAttribute('aria-label',t('Challenge link','挑战链接'))
  $('lang').lang=zh?'en':'zh'
  set('free','Free practice','免费练习')
  set('rivals','Two rivals','两张对手卡')
  set('headline',shown?'How does this card score?':'Which card scores 4?',shown?'这张卡能拿几分？':'哪张卡能拿 4 分？')
  set('rule','Compare each stat with both rivals. Each higher number wins 1 point. Ties score 0.','每项属性和两张对手卡分别比。每超过一张得 1 分，打平不得分。')
  if(!shown)$('rule').append(t(' Fixed practice hands.',' 练习牌组固定。'))
  rivalBoard()
  $('outcome').replaceChildren()
  $('picks').replaceChildren(heading())
  if(shown)showCard(shown)
  else showHand()
  $('moves').hidden=!shown&&selections.length<=round
  set('copy',shown?'Share stats':'Challenge a friend',shown?'分享属性':'挑战朋友')
  set('own','Score a real card by number','用公开卡号比一局')
  set('how','Read current stats on BNB Chain. The public node sees the number. No wallet or fee. This replaces your practice hand.','只读当前属性，公开节点会收到卡号。无需钱包和费用，会替换当前练习。')
  set('label','Card #','卡号')
  set('byNumber','Score','查看')
  set('recent','Play the latest card','用最新的卡比一局')
  set('more','How would your first card do?','你的首张卡能拿几分？')
  set('about','Practice has no wallet, rewards or live battles. To use your own card here, draw it in Celery and enter its number above. The first eligible Standard request waives one card price. You need a slot or credit. Extra cards, Keeper and gas cost BNB. Accepted draws are random and nonrefundable.',
    '练习免钱包，无奖励，也不影响天梯。想用自己的卡比一局，可在 Celery 抽卡后回到上方输入卡号。符合条件的首次 Standard 抽卡免一张卡价，需额度或额外次数。其余卡、Keeper 和 Gas 仍需 BNB。抽卡结果随机，受理后不退款。')
  set('cost','Preview draw costs without a wallet ↗','免连钱包查看抽卡费用 ↗')
  set('chat','Play in chat','聊天试玩')
  set('practice','Move points','挪点挑战')
  set('records','Draw receipts','两笔实付')
  $('records').href='replay.html?lang='+lang()
  $('practice').href='rematch.html?lang='+lang()+(shown?'#start='+shown.stats.join('-'):'')
}

function cancelRead(){
  revision++
  $('recent').disabled=$('byNumber').disabled=false
  $('message').textContent=''
}
function replaceQuery(hash=location.hash){
  history.replaceState(null,'','?lang='+lang()+hash)
}
function begin(){
  cancelRead()
  selections=[]
  round=0
  $('number').value=''
  const stats=readShared(location.hash)
  shown=stats?{stats}:null
  $('lookup').open=location.hash==='#lookup'
  draw()
}
$('lang').onclick=()=>{
  cancelRead()
  zh=!zh
  replaceQuery()
  draw()
}
$('next').onclick=()=>{
  cancelRead()
  if(shown||selections.length===hands.length){
    replaceQuery('')
    begin()
  }else{
    round++
    draw()
  }
  $('picks').querySelector('button').focus({preventScroll:true})
  $('headline').scrollIntoView({block:'start'})
}
$('copy').onclick=async()=>{
  clearCopy()
  const base='https://celery-web.github.io/leaf-lab/six.html?lang='+lang()
  const copy=shown?t('Can you match my '+versus(shown.stats).points+'/6? ','能追平我的 '+versus(shown.stats).points+'/6 吗？')+sharedURL(shown.stats,lang())
    :t('Celery · '+selections.length+'/3 hands · '+total()+' points. Your turn! ','我玩了 '+selections.length+'/3 局，拿了 '+total()+' 分。能追平我吗？')+base
  const seq=copyRev
  try{
    await navigator.clipboard.writeText(copy)
    if(seq===copyRev)set('notice','Challenge copied.','挑战已复制。')
  }catch{
    if(seq!==copyRev)return
    set('notice','Select and copy this challenge.','请手动复制挑战。')
    $('manual').hidden=false
    $('manual').value=copy
    $('manual').select()
  }
}
async function loadCard(id){
  cancelRead()
  if(id!==null&&!/^[1-9][0-9]{0,19}$/.test(id)){
    set('message','Enter a positive card number.','请输入有效的卡号。')
    return
  }
  const seq=revision
  $('recent').disabled=$('byNumber').disabled=true
  set('message','Reading public stats…','正在读取公开属性…')
  try{
    const api=await import('./rematch-card.mjs')
    if(seq!==revision)return
    const card=await (id===null?api.readLatestCard():api.readRival(id))
    if(seq!==revision||!$('lookup').open)return
    cancelRead()
    shown=card
    replaceQuery('')
    $('number').value=''
    $('lookup').open=false
    draw()
    focusResult()
  }catch{
    if(seq!==revision)return
    cancelRead()
    set('message','Could not read this card. Check the number or try later. Your hand is unchanged.','读取失败，请核对卡号或稍后再试。牌组已保留。')
  }
}
$('lookup').ontoggle=()=>{if(!$('lookup').open)cancelRead()}
$('number').oninput=cancelRead
$('recent').onclick=()=>loadCard(null)
$('read').onsubmit=event=>{
  event.preventDefault()
  if(!$('byNumber').disabled)loadCard($('number').value.trim())
}
window.addEventListener('hashchange',begin)
begin()
