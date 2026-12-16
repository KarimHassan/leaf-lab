import {qualities,positions,weights,decode,deal,add,album} from './pack.mjs'
import {picture} from './pack-art.mjs'

const $=id=>document.getElementById(id)
const lang=new URLSearchParams(location.search).get('lang')
let zh=lang==='zh'||(lang!=='en'&&navigator.language.startsWith('zh'))
const t=(en,cn)=>zh?cn:en
const q=i=>t(qualities[i],['青铜','白银','黄金','铂金','钻石'][i])
const p=i=>t(positions[i],['根','茎','叶子','心','种子','花朵','冠','核心'][i])
const name=c=>q(c.quality)+t(' ','')+p(c.position)
const text=(id,str)=>{$(id).textContent=str}
const handURL=()=> 'https://celery-web.github.io/leaf-lab/pack.html?lang='+t('en','zh')+'#'+code
let collection=new Set(),round=0,grade=0,code='',cards=[],picked=-1,duplicate=false
const colors=['#ffc993','#d5e5f9','#ffe77e','#c5f4ed','#eddcff']

function drawSet(){
  const slots=album(collection,grade)
  const n=slots.filter(Boolean).length
  $('grade').value=String(grade)
  text('count',n+' / 8')
  $('slots').replaceChildren(...slots.map((have,i)=>{
    const slot=document.createElement('div')
    slot.className='slot'+(have?' filled':'')
    if(have){
      const img=new Image()
      img.src=picture(grade,i)
      img.alt=t('Collected ','已收集')
      slot.append(img)
    }else{
      const empty=document.createElement('span')
      empty.className='empty'
      empty.textContent='?'
      slot.append(empty)
    }
    slot.append(p(i))
    return slot
  }))
  text('progress',n===8?t('Full '+q(grade)+' set in '+round+' packs! Try a second quality.',round+' 包集齐'+q(grade)+'套装！试试其他品质。'):
    t('Fill all eight '+q(grade)+' spaces. Duplicates count once. Reloading clears your sets.',
    '集齐'+q(grade)+'的八个部位。重复卡只计一次，刷新页面会清空图鉴。'))
}

function render(){
  const language=t('en','zh')
  document.documentElement.lang=t('en','zh-CN')
  document.title=t('Celery · Pick one of three pixel cards','Celery · 三选一像素卡包')
  text('mode',t('FREE PRACTICE','免费练习'))
  text('language',t('中文','EN'))
  text('label','LEAF LAB')
  text('round',t('PACK ','第 ')+Math.max(1,round)+t('',' 包'))
  text('title',t('Open three. Keep one.','翻开三张，留一张'))
  text('rule',t('Collect eight different positions of one quality. No wallet, NFT or prize.','收集同品质的八个部位。无需钱包，不铸造 NFT，没有奖励。'))
  text('open',round?t('Next pack','下一包'):t('Open practice pack','免费开练习包'))
  $('open').disabled=false
  $('open').hidden=!!round&&picked===-1
  $('share').hidden=!round
  text('share',t('Copy challenge','复制挑战给朋友'))
  $('manual').hidden=true
  text('note','')
  text('album',t('Your set','图鉴'))
  $('grade').replaceChildren(...qualities.map((_,i)=>new Option(q(i),String(i))))
  text('live',t('Draw on BNB Chain','在 BNB Chain 正式抽卡'))
  text('cost',t('The live game assigns one random card per draw. An eligible address can waive the Standard card price once. A draw uses a slot or credit. Keeper prepayment and network gas still cost BNB. Accepted draws are nonrefundable.',
    '正式游戏每抽随机获得一张卡，无法三选一。符合条件的地址可免一次 Standard 卡价，消耗一次额度或额外次数。仍需用 BNB 预付 Keeper 费用并支付网络 Gas。请求受理后不可退款。'))
  text('check',t('Check the cost','先看费用'))
  $('check').href='offer.html?lang='+language
  text('game',t('View Standard offer ↗','查看 Standard 首抽条件 ↗'))
  text('cases',t('Two actual draws','两笔实抽案例'))
  $('cases').href='replay.html?lang='+language+'#fees'
  $('brand').href='./?lang='+language
  text('agent',t('Agent guide ↗','Agent 指南 ↗'))
  text('odds',t('How do practice packs work?','练习包怎么抽？'))
  text('math',qualities.map((_,i)=>q(i)+' '+weights[i]+'%').join(' · '))
  text('method',t('This practice game uses Standard round 1 quality weights at BSC block 139608474. Each of the three cards is sampled independently in your browser. Each position has a 1 in 8 chance. Shared packs are fixed. Only quality and position are simulated. Nothing carries over to the live game.',
    '练习采用 BSC 区块 139608474 的 Standard 第 1 轮品质权重。三张卡在浏览器内独立抽取，每个部位概率为八分之一。分享链接里的卡组固定。仅模拟品质和部位，无法带入正式游戏。'))
  const hand=$('hand')
  hand.replaceChildren()
  for(let i=0;i<3;i++){
    const c=cards[i]
    const btn=document.createElement('button'),title=document.createElement('span'),img=new Image(),pos=document.createElement('b')
    btn.disabled=!c||picked!==-1
    btn.className='piece'+(!c?' back':picked===-1?'':picked===i?' picked':' muted')
    img.alt=''
    if(c){
      btn.style.setProperty('--hue',colors[c.quality])
      title.textContent=q(c.quality)
      img.src=picture(c.quality,c.position)
      pos.textContent=p(c.position)
      btn.setAttribute('aria-label',name(c))
      btn.addEventListener('click',()=>pick(i))
    }else{
      title.textContent='celery.'
      img.src='leaf.svg'
      pos.textContent='?'
      btn.setAttribute('aria-hidden','true')
    }
    btn.append(title,img,pos)
    hand.append(btn)
  }
  text('tip',!round?t('Which set will you finish first?','你会先集齐哪一套？'):
    picked<0?t('Tap the card you want to keep.','点一张你想留下的卡。'):
    name(cards[picked])+(duplicate?t(' is a duplicate. Try another pack.','已收集过，再开一包吧。'):
    t(' added to your set!','已加入图鉴！')))
  drawSet()
}

function pick(i){
  if(picked!==-1||!cards[i])return
  picked=i
  grade=cards[i].quality
  const next=add(collection,cards[i])
  duplicate=next.size===collection.size
  collection=next
  render()
  $('open').focus({preventScroll:true})
}
function begin(s){
  cards=decode(s)||[]
  code=cards.length?s:''
  round+=cards.length?1:0
  picked=-1
  render()
}

$('grade').onchange=()=>{grade=Number($('grade').value);drawSet()}
$('open').onclick=()=>{
  if(round&&picked===-1)return
  begin(deal())
  history.replaceState(null,'',handURL().slice(handURL().indexOf('?')))
  $('hand').firstElementChild.focus({preventScroll:true})
}
$('language').onclick=()=>{
  zh=!zh
  history.replaceState(null,'','?lang='+t('en','zh')+location.hash)
  render()
}
$('share').onclick=async()=>{
  const chosen=picked<0?'':t('I kept '+name(cards[picked])+'. ','我留了'+name(cards[picked])+'。')
  const prompt=t('Celery Leaf Lab · free practice. No wallet or prizes. ','Celery Leaf Lab 免费练习，无需钱包，没有奖励。')+
    cards.map(name).join(' / ')+'. '+chosen+t('You need eight different positions of one quality. Which one would you keep and why?','目标是集齐同品质的八个部位。你留哪张？为什么？')+'\n'+handURL()
  try{
    await navigator.clipboard.writeText(prompt)
    text('note',t('Copied! Your friend gets the same three cards.','已复制！朋友会看到同样三张卡。'))
  }catch{
    $('manual').hidden=false
    $('manual').value=prompt
    $('manual').select()
    text('note',t('Select and copy the challenge above.','请手动复制上面的挑战。'))
  }
}
window.addEventListener('hashchange',()=>{round=0;collection.clear();begin(location.hash.slice(1))})
begin(location.hash.slice(1))
