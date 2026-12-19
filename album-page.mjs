import {picture} from './pack-art.mjs'
import {positions,grades,zh,slot,phase,leaders,validate,pickUrl,issue,start,end} from './album.mjs'
const $=id=>document.getElementById(id)
const say=(id,value)=>{$(id).textContent=value}
const params=new URLSearchParams(location.search)
let language=(params.get('lang')||navigator.language).toLowerCase().startsWith('zh')?'zh':'en'
const t=(a,b)=>language==='zh'?b:a
const title=i=>t(positions[i],zh[i])
const palettes=[0,3,0,4,2,1,2,4]
const bg=['#ffca84','#93e9d3','#d3f778','#ffb6c2','#ffe676','#a5d7ff','#ffbe74','#c8bcff']
const images=positions.map((_,i)=>{
  const img=new Image()
  img.src=picture(palettes[i],i)
  img.alt=''
  return img
})
let chosen=fragment(),board=null,failure=false,ready=false,version=0
function fragment(){return slot(/^#pick=([a-z]+)$/i.exec(location.hash)?.[1])}
const buttons=positions.map((name,i)=>{
  const el=document.createElement('button')
  el.className='pick';el.type='button'
  el.append(images[i],document.createElement('span'))
  el.addEventListener('click',()=>{
    chosen=i
    history.replaceState(null,'',location.pathname+'?lang='+language+'#pick='+name.toLowerCase())
    updateSelection()
  })
  $('picks').append(el)
  return el
})

function makeSticker(indexes,cover){
  const c=$('tile').getContext('2d')
  const single=indexes.length===1
  const ink='#163b31'
  function rect(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function label(txt,x,y,size,color,pixel=false){
    c.fillStyle=color
    c.textAlign='center'
    c.font=(pixel?'400 ':'700 ')+size+'px '+(pixel?'Pixel':'Space')
    c.fillText(txt,x,y,892)
  }
  function star(x,y,r){
    rect(x-3*r,y-r,7*r,r*3,'#fffdf4')
    rect(x-r,y-r*3,r*3,7*r,'#fffdf4')
    rect(x,y,r,r,ink)
  }
  c.imageSmoothingEnabled=false
  rect(0,0,960,960,'#fffdf4')
  rect(24,24,912,912,ink)
  rect(34,34,892,892,single?bg[indexes[0]]:'#cef97c')
  for(let y=55;y<925;y+=39)for(let x=55;x<925;x+=39)rect(x,y,6,6,'#1b42271c')
  label('CELERY   /   VOL. 01',480,148,48,ink,true)
  if(single){
    const i=indexes[0]
    rect(254,208,480,480,ink)
    rect(235,189,480,480,'#fffdf4')
    c.drawImage(images[i],251,205,448,448)
    star(137,278,12);star(795,521,13)
    star(175,558,7);star(824,245,8)
  }else{
    const cols=indexes.length>3?4:indexes.length
    const size=cols===4?192:224
    for(let j=0;j<indexes.length;j++){
      const line=Math.floor(j/cols),count=Math.min(cols,indexes.length-line*cols)
      const x=(960-count*(size+20))/2+(j%cols)*(size+20)+10
      const y=indexes.length>4?216+line*(size+29):420-size/2
      rect(x-3,y-3,size+12,size+12,ink)
      c.drawImage(images[indexes[j]],x,y,size,size)
    }
  }
  label(single?positions[indexes[0]]:cover?'Cover crew':'The first eight',480,809,single?128:95,ink)
  label(cover?'COMMUNITY COVER':single?'MY COVER PICK':'PICK YOUR FAVORITE',480,887,39,ink,true)
}

function present(){
  const current=++version
  const top=board?leaders(board.votes):[]
  const final=board && board.ballotsThrough>=end && top.length>0
  const lineup=chosen>=0?[chosen]:final?top:positions.map((_,i)=>i)
  $('save').disabled=true
  ready=false
  Promise.all([document.fonts.load('400 36px Pixel'),document.fonts.load('700 72px Space'),...images.map(img=>img.decode())])
    .then(()=>{
      if(version!==current)return
      makeSticker(lineup,chosen<0&&final)
      $('save').disabled=false
      ready=true
    }).catch(()=>{if(version===current)say('feedback',t('Preview unavailable. Reload to retry.','贴纸预览失败，请刷新重试。'))})
}
function updateSelection(){
  $('manual').hidden=true
  say('feedback','')
  for(const [i,el]of buttons.entries()){
    el.lastChild.textContent=title(i)
    el.setAttribute('aria-pressed',String(i===chosen))
  }
  const final=board&&board.ballotsThrough>=end&&leaders(board.votes).length
  const pick=chosen<0?(final?t('Community cover','社区封面'):t('The full crew','全员合照')):t('My pick · '+title(chosen),'我选「'+title(chosen)+'」')
  say('take',pick)
  $('tile').setAttribute('aria-label',pick)
  $('copy').disabled=chosen<0
  say('copy',t('Copy name','复制英文名'))
  $('share').disabled=chosen<0
  say('share',t('Copy sticker link','复制贴纸链接'))
  $('reset').hidden=chosen<0
  say('reset',t('View cover','返回封面'))
  say('save',t('Save PNG','保存贴纸'))
  present()
  vote()
}
function stamp(seconds){
  const date=new Date((seconds+(language==='zh'?28800:0))*1000)
  const d=date.toISOString()
  return t(d.slice(5,10)+' '+d.slice(11,16)+' UTC',d.slice(5,7)+' 月 '+d.slice(8,10)+' 日 '+d.slice(11,16)+' 北京时间')
}
function vote(){
  const stage=phase(Date.now()/1000)
  const active=stage==='open'
  const word=chosen<0?t('one name','一个角色名'):positions[chosen]
  $('bolt').hidden=!board?.bolt||!active
  $('github').hidden=!active
  $('github').href=issue
  if(board?.bolt)$('bolt').href='https://boltbook.fun/p/'+board.bolt
  if(stage==='before'){
    say('voteHead',t('Choose now, vote from 11:00 UTC','先挑角色，北京时间 19:00 开始投票'))
    say('voteHint',t('Save any sticker here. Once voting opens, post one name in the public thread. The top pick gets the cover.','可以先保存贴纸。开放后在公开帖回复一个角色名，得票最高的角色上封面。'))
  }else if(active){
    say('voteHead',t('Want your pick on the cover?','想让它上封面？'))
    say('voteHint',t('Post '+word+' on its own in one public thread. Picking here stays local. The top pick gets the cover. No prize.',(chosen<0?'点选后复制英文名，手动在一个平台单独回复。':'在一个平台手动单独回复「'+word+'」。')+(board?.bolt?'Boltbook 只用英文。':'')+'点选只在本地生效。人气最高的角色上封面，无奖品。'))
  }else{
    say('voteHead',t('Cover voting has closed','封面投票已结束'))
    say('voteHint',!board||board.ballotsThrough<end?t('Final check pending. You can still save a personal sticker.','最终票数待核对。你仍可保存个人贴纸。'):
      !leaders(board.votes).length?t('No eligible votes. All eight share the cover.','未收到有效票，八位角色一起上封面。'):
      t('On the cover · ','封面角色为 ')+leaders(board.votes).map(title).join(' · ')+t('. You can still make your own sticker.','。仍可自制个人贴纸。'))
  }
  if(failure)say('tally',t('Vote totals unavailable. Try again later.','票数暂不可用，请稍后重试。'))
  else if(board){
    const total=board.votes.reduce((a,b)=>a+b,0)
    const tally=board.votes.flatMap((v,i)=>v?[title(i)+' '+v]:[]).join(' · ')
    say('tally',stage==='before'?t('Cover art only. Your pick does not change any draw.','封面角色仅作展示，不影响抽卡结果。'):
      (total?tally:t('No votes recorded','尚无公开票'))+' · '+stamp(board.ballotsThrough))
  }
}
function ledger(){
  const group=$('ledger')
  group.replaceChildren()
  if(!board){
    say('through',failure?t('Snapshot unavailable. Try again later.','快照暂不可用，请稍后再看。'):t('Loading snapshot…','正在加载快照…'))
    return
  }
  say('meter',board.first.length+' / 8')
  say('drawHead',board.complete?t('The weekend collection','本期集卡结果'):board.first.length?t('A new face for every slot','每格只收第一张'):t('Which card will land first?','哪张卡会先入册？'))
  for(const [i]of positions.entries()){
    const card=board.first.find(a=>a.position===i)
    const tile=document.createElement('div')
    tile.setAttribute('role','listitem')
    const img=document.createElement('img')
    img.alt=''
    img.src=picture(card?.quality??0,i)
    const label=document.createElement('b'),record=document.createElement('small')
    label.textContent=title(i)
    if(card){
      record.textContent=t(grades[card.quality],['青铜','白银','黄金','铂金','钻石'][card.quality])+' #'+card.id
    }else{
      tile.className='empty'
      record.textContent=t('Empty','空位')
    }
    tile.append(img,label,record)
    group.append(tile)
  }
  say('through',t('Manually checked through BSC block ','人工核验至 BSC 区块 ')+board.through+' · '+stamp(board.observed))
}
function render(){
  document.documentElement.lang=language==='zh'?'zh-CN':'en'
  $('language').value=language
  $('language').setAttribute('aria-label',t('Language','语言'))
  $('picks').setAttribute('aria-label',t('Cover characters','封面角色'))
  say('mast',t('COMMUNITY ALBUM','社区集卡册'))
  say('window',t('19 DEC 11:00 – 20 DEC 01:30 UTC','12 月 19 日 19:00 至 20 日 09:30 北京时间'))
  say('headline',t('Who gets the cover?','让谁上第一期封面？'))
  say('subhead',t('Pick your favorite. Make a free sticker. No wallet required.','选个角色，免费做一张贴纸。无需钱包。'))
  say('chain',t('BNB CHAIN · DRAW ALBUM','BNB CHAIN · 真实抽卡册'))
  say('desc',t('The first card drawn in each position during the event gets a spot. All players share one album.','活动期间，八个部位各收录第一张结算成功的卡。大家合填一本。'))
  say('real',t('Curious about a real draw?','想试试正式抽卡？'))
  say('fees',t('Optional. Your first eligible Standard draw waives one card price. You need a slot or credit. Extra cards, Keeper and gas cost BNB. Unused funds return on success. Accepted draws are random and nonrefundable.','正式抽卡自选。符合条件的首次 Standard 抽卡免一张卡价，需有额度或额外次数。其余卡价、Keeper 和网络 Gas 用 BNB 支付。请求成功时退回未用附款，已受理的随机抽卡不可退款。'))
  say('cost',t('Preview BNB costs ↗','免连钱包预览 BNB 费用 ↗'))
  say('play',t('Open a free practice pack','免费开一包练习卡'))
  say('questions',t('How the cover and album work','封面和集卡规则'))
  say('ballots',t('December 19, 2026 at 11:00 UTC until December 20 at 01:30 UTC, excluding the end time. Use one public, top-level reply with just the name in English. GitHub also accepts Chinese names. On Boltbook you may add a design note on a separate line in English. Use only one site. The first valid visible entry per account on each site counts. GitHub edits use the last edit time. Accounts across sites are not linked. Tied winners share the cover. No votes means a group portrait.','活动为北京时间 2026 年 12 月 19 日 19:00 至 20 日 09:30，不含结束时刻。只在一个平台发一条公开的一级评论，单独写一个英文名，GitHub 也接受中文名。Boltbook 只用英文，可以另起一行谈设计。每个平台每个账号只算首条有效可见回复，GitHub 编辑过的评论按最后编辑时间计算。跨站账号无法合并。并列者共同上封面，无票则使用合照。'))
  say('rules',t('Album slots come from finalized Minted events by settlement time within the same window. Older requests settled within it can count. Duplicates, transfers and upgrades add no slots. Mixed qualities are welcome here. Real fusion needs all eight positions of one quality in the same wallet.','按同一时段内最终确认的 Minted 结算事件入册，以结算时间为准，较早发起的请求也可能入册。重复部位、转账和进阶不增加格数。展示册可混合品质，正式融合要同一钱包集齐同品质的八个部位。'))
  say('policy',t('No wallet, NFT or payment for a sticker or vote. A public comment is tied to your account. Share only a name. We publish counts and public card numbers without wallet addresses. Card numbers can be looked up on-chain. The album is a manual snapshot.','贴纸和投票都免费，无需钱包，不发 NFT。公开评论会关联你的账号，只填角色名即可。集卡册人工核对，公开汇总和卡号，不展示钱包地址。卡号可在链上查询。'))
  for(const [id,en,cn]of [['data','Agent instructions','Agent 玩法'],['raw','Snapshot','快照'],['check','Source code','核对代码'],['home','Celery home ↗','Celery 官网 ↗'],['six','Score a card','给卡打分'],['agent','Agent guide ↗','Agent 指南 ↗']])say(id,t(en,cn))
  $('play').href='pack.html?lang='+language
  $('six').href='six.html?lang='+language+'#lookup'
  ledger()
  updateSelection()
}
$('language').onchange=()=>{
  language=$('language').value
  history.replaceState(null,'',location.pathname+'?lang='+language+location.hash)
  render()
}
window.addEventListener('hashchange',()=>{chosen=fragment();updateSelection()})
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')vote()})
$('reset').onclick=()=>{
  chosen=-1
  history.replaceState(null,'',location.pathname+'?lang='+language)
  updateSelection()
}
$('copy').onclick=()=>copyText('name')
$('share').onclick=()=>copyText('link')
async function copyText(mode){
  if(chosen<0)return
  const value=mode==='name'?positions[chosen]:pickUrl(chosen,language)
  try{
    await navigator.clipboard.writeText(value)
    say('feedback',mode==='name'?t('Name copied. No vote sent.','英文名已复制，未投票。'):t('Link copied. No vote sent.','已复制链接，未投票。'))
  }catch{
    $('manual').value=value
    $('manual').hidden=false
    $('manual').select()
    say('feedback',t('Copy the text below','请复制下方文字'))
  }
}
$('save').onclick=()=>{
  if(!ready)return
  const a=document.createElement('a')
  a.download='celery-'+(positions[chosen]?.toLowerCase()||'cover')+'.png'
  a.href=$('tile').toDataURL('image/png')
  a.click()
}
async function refresh(){
  try{
    const r=await fetch('./album-board.json',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(9000)})
    if(!r.ok)throw Error()
    board=validate(await r.json())
    failure=false
  }catch{failure=!board}
  ledger()
  vote()
  if(chosen<0)updateSelection()
}
render()
for(const boundary of [start,end]){
  const delay=boundary*1000-Date.now()
  if(delay>0&&delay<2147480000)setTimeout(()=>{vote();refresh()},delay+50)
}
await refresh()
