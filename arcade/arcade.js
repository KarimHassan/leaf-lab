const el = id => document.getElementById(id)
const text = (id,s) => { el(id).textContent = s }
let zh=navigator.language.startsWith('zh'), muted=false, moves='', advice=false, resetUntil=0
const t=(a,b)=>zh?b:a
const part=i=>t(positions[i],['根','茎','叶','心','种子','花','冠','核心'][i])
const quality=i=>t(qualities[i],['青铜','白银','黄金','铂金','钻石'][i])
const letters='ABC'
const key='ags_ignore:leaf.lab.1'
const hands=race.map(decode)
const choice=(i,c)=>hands[i][letters.indexOf(c)]
function save(){
  try {localStorage.setItem(key,JSON.stringify({moves,zh,muted}))} catch {}
}
try{
  const s=JSON.parse(localStorage.getItem(key))
  if(s && raceScore(s.moves)){
    moves=s.moves
    muted=s.muted===true
    zh=s.zh===true
  }
}catch{}
let ac
function sound(steps){
  if(muted || document.hidden || !window.AudioContext) return
  try{
    ac??=new AudioContext()
    if(ac.state==='suspended')ac.resume().catch(()=>{})
    for(const [i,freq] of steps.entries()){
      const o=ac.createOscillator(),g=ac.createGain(),start=ac.currentTime+i*.11
      o.frequency.value=freq
      g.gain.setValueAtTime(.001,start)
      g.gain.exponentialRampToValueAtTime(.035,start+.015)
      g.gain.exponentialRampToValueAtTime(.0001,start+.36)
      o.connect(g).connect(ac.destination)
      o.start(start);o.stop(start+.37)
    }
  }catch{}
}
function bronze(prefix){
  return new Set(Array.from(prefix,(c,i)=>choice(i,c)).filter(p=>p.quality===0).map(p=>p.position))
}
// Find a useful card with the fewest remaining appearances.
function clue(set){
  let n=Infinity,pick=''
  for(const [i,c] of hands[moves.length].entries()){
    if(c.quality!==0 || set.has(c.position)) continue
    const count=hands.slice(moves.length+1).filter(r=>r.some(k=>k.quality===0&&k.position===c.position)).length
    if(count<n){n=count;pick=letters[i]+' · '+part(c.position)}
  }
  if(!pick)return t('No new Bronze here. Take any card.','这包没有新的青铜部位，任选一张。')
  return pick+t(' · Later packs with this part in Bronze → ',' · 之后还有这么多包能选到该青铜部位 → ')+n
}
function score(){
  const n=raceScore(moves).filled
  return n*100+(n===8?(14-moves.length)*10:0)
}
let lastReset,postState=''
function render(){
  const {done,filled}=raceScore(moves), set=bronze(moves)
  const len=moves.length
  document.documentElement.lang=t('en','zh-CN')
  text('lang',t('中文','EN'))
  text('sound',muted?t('Sound off','已静音'):t('Sound on','音效开'))
  el('sound').setAttribute('aria-pressed',String(!muted))
  text('turn',t('Pack ','第 ')+(done?len:len+1)+t(' / 14',' 包 / 14'))
  text('title',t('Bronze album','青铜图鉴'))
  text('progress',filled+' / 8')
  text('tally',score()+t(' pts',' 分'))
  text('goal',t('Pick one per pack. Collect all 8 Bronze parts.','每包三选一，集齐 8 个青铜部位。'))
  el('play').hidden=done
  el('end').hidden=!done
  const hand=el('hand')
  hand.replaceChildren()
  if(!done){
    hands[len].forEach(({quality:q,position:i},idx)=>{
      const btn=document.createElement('button')
      btn.type='button';btn.dataset.q=String(q);btn.className='pick'
      const img=new Image()
      img.alt='';img.src=picture(q,i)
      const title=document.createElement('span'), label=document.createElement('b')
      title.textContent=letters[idx]+' · '+quality(q)
      label.textContent=part(i)
      btn.append(title,img,label)
      btn.addEventListener('click',()=>pick(idx))
      hand.append(btn)
    })
    let hint=t('Only Bronze fills this album. Tap a card or use A, B, C.','只有青铜卡能填入图鉴。点击卡片或按 A、B、C。')
    if(len){
      const c=choice(len-1,moves[len-1]), newPart=bronze(moves.slice(0,-1)).size<filled
      hint=quality(c.quality)+' '+part(c.position)+t(newPart?' added!':c.quality===0?' is a duplicate.':' is outside this set.',newPart?' 已收集！':c.quality===0?' 重复了。':' 不属于青铜套装。')
    }
    text('hint',advice?clue(set):hint)
  }else{
    text('headline',filled===8?t('Album complete!','青铜套装集齐！'):t('Try a different pick','回退一步，换张牌试试。'))
    text('review',filled===8?t('100 per part + 10 per unused pack.','每个部位 100 分，每省一包加 10 分。'):t('Missing · ','还缺 · ')+positions.map((_,i)=>set.has(i)?'':part(i)).filter(Boolean).join(' · '))
    text('picks',moves)
    text('duel',t('Challenge a friend or agent. Same hands, fewest packs wins.','把选牌顺序发给朋友或 Agent，比比谁能少开几包。'))
  }
  const slots=positions.map((_,i)=>{
    const full=set.has(i),slot=document.createElement('div')
    slot.className='slot'+(full?' full':'')
    const icon=document.createElement(full?'img':'i')
    if(full){icon.alt='';icon.src=picture(0,i)}else icon.textContent='?'
    const label=document.createElement('span')
    label.textContent=part(i)
    slot.setAttribute('aria-label',part(i)+(full?t(' collected',' 已收集'):t(' missing',' 未收集')))
    slot.append(icon,label)
    return slot
  })
  el('album').replaceChildren(...slots)
  el('undo').disabled=!len
  text('undo',t('Undo','回退'))
  text('tip',advice?t('Hide hint','收起提示'):t('Hint','提示'))
  el('tip').hidden=done
  el('post').hidden=!done||!window.AIGameShare?.submitScore
  text('post',postState==='sent'?t('Sent','已提交'):postState==='best'?t('Best kept','保留最佳'):t('Post score','提交分数'))
  text('reset',done?t('Play again','再来一局'):resetUntil>Date.now()?t('Tap again','确认重开'):t('Restart','重开'))
  el('reset').disabled=!len
}
function change(s){
  moves=s;advice=false;resetUntil=0;clearTimeout(lastReset)
  postState='';el('post').disabled=false
  save();render()
}
function pick(i){
  if(raceScore(moves).done)return
  const n=bronze(moves).size
  change(moves+letters[i])
  const filled=bronze(moves).size
  sound(filled===8?[392,494,587,784]:filled>n?[440,659]:[294])
}
el('lang').onclick=()=>{zh=!zh;save();render()}
el('sound').onclick=()=>{
  muted=!muted
  if(muted&&ac)ac.suspend().catch(()=>{})
  else sound([440,554])
  save();render()
}
el('tip').onclick=()=>{advice=!advice;render()}
el('undo').onclick=()=>{if(moves)change(moves.slice(0,-1))}
el('reset').onclick=()=>{
  if(raceScore(moves).done||Date.now()<resetUntil){change('');return}
  resetUntil=Date.now()+3500
  lastReset=setTimeout(()=>{resetUntil=0;render()},3550)
  render()
}
el('post').onclick=async()=>{
  const line=moves
  if(!raceScore(line).done)return
  const btn=el('post')
  btn.disabled=true
  try{
    const response=await window.AIGameShare.submitScore('score',score())
    if(moves!==line)return
    if(!response)throw Error()
    postState=response.accepted===false?'best':'sent'
    render()
  }catch{
    if(moves!==line)return
    text('post',t('Retry','重试'));btn.disabled=false
  }
}
window.addEventListener('aigameshare:ready',render)
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  const i=letters.indexOf(e.key.toUpperCase())
  if(i>=0)pick(i)
})
render()
