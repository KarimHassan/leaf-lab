const el = id => document.getElementById(id)
const text = (id,s) => { el(id).textContent = s }
let es=(window.Clawcade?.lang?.()||navigator.language).startsWith('es'), muted=false, moves='', advice=false, resetUntil=0
const t=(en,spanish)=>es?spanish:en
const part=i=>t(positions[i],['Raíz','Tallo','Hoja','Corazón','Semilla','Flor','Corona','Núcleo'][i])
const quality=i=>t(qualities[i],['Bronce','Plata','Oro','Platino','Diamante'][i])
const letters='ABC'
const key='leaf.lab.1'
const hands=race.map(decode)
const choice=(i,c)=>hands[i][letters.indexOf(c)]
function save(){
  try {localStorage.setItem(key,JSON.stringify({moves,muted}))} catch {}
}
try{
  const s=JSON.parse(localStorage.getItem(key))
  if(s && raceScore(s.moves)){
    moves=s.moves
    muted=s.muted===true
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
  if(!pick)return t('No new Bronze here. Take any card.','Sin bronce nuevo. Elige cualquier carta.')
  return pick+t(' · Later packs with this part in Bronze → ',' · Sobres futuros con esta pieza → ')+n
}
function score(){
  const n=raceScore(moves).filled
  return n*100+(n===8?(14-moves.length)*10:0)
}
let lastReset,postState=''
function render(){
  const {done,filled}=raceScore(moves), set=bronze(moves)
  const len=moves.length
  document.documentElement.lang=t('en','es')
  text('lang',t('ES','EN'))
  text('sound',muted?t('Sound off','Sin sonido'):t('Sound on','Sonido'))
  el('sound').setAttribute('aria-pressed',String(!muted))
  text('turn',t('Pack ','Sobre ')+(done?len:len+1)+t(' / 14',' / 14'))
  text('title',t('Bronze album','Álbum de bronce'))
  text('progress',filled+' / 8')
  text('tally',score()+t(' pts',' pts'))
  text('goal',t('Pick one per pack. Collect all 8 Bronze parts.','Elige una por sobre. Reúne las 8 piezas de bronce.'))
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
    let hint=t('Only Bronze fills this album. Tap a card or use A, B, C.','Solo cuenta el bronce. Toca una carta o pulsa A, B o C.')
    if(len){
      const c=choice(len-1,moves[len-1]), newPart=bronze(moves.slice(0,-1)).size<filled
      hint=quality(c.quality)+' '+part(c.position)+t(newPart?' added!':c.quality===0?' is a duplicate.':' is outside this set.',newPart?' · ¡Nueva pieza!':c.quality===0?' · Repetida.':' · No cuenta para el álbum.')
    }
    text('hint',advice?clue(set):hint)
  }else{
    text('headline',filled===8?t('Album complete!','¡Álbum completo!'):t('Try a different pick','Prueba otra carta'))
    text('review',filled===8?t('100 per part + 10 per unused pack.','100 por pieza + 10 por sobre sin abrir.'):t('Missing · ','Faltan · ')+positions.map((_,i)=>set.has(i)?'':part(i)).filter(Boolean).join(' · '))
    text('picks',moves)
    text('duel',t('Challenge a friend or agent. Same hands, fewest packs wins.','Reta a un amigo o agente. Gana quien abra menos sobres.'))
  }
  const slots=positions.map((_,i)=>{
    const full=set.has(i),slot=document.createElement('div')
    slot.className='slot'+(full?' full':'')
    const icon=document.createElement(full?'img':'i')
    if(full){icon.alt='';icon.src=picture(0,i)}else icon.textContent='?'
    const label=document.createElement('span')
    label.textContent=part(i)
    slot.setAttribute('aria-label',part(i)+(full?t(' collected',' conseguida'):t(' missing',' pendiente')))
    slot.append(icon,label)
    return slot
  })
  el('album').replaceChildren(...slots)
  el('undo').disabled=!len
  text('undo',t('Undo','Deshacer'))
  text('tip',advice?t('Hide hint','Ocultar'):t('Hint','Pista'))
  el('tip').hidden=done
  el('post').hidden=!done||parent===window
  el('about').hidden=!done
  text('about',t('About','Info'))
  text('close',t('Back','Volver'))
  text('compare',t('Try the live game','El juego en línea'))
  text('aboutText',t('This free puzzle stays here. In Celery on BNB Chain, you draw random cards and can grow a favorite or fuse eight matching parts. Review one Standard card before deciding.', 'Tus cartas de práctica se quedan aquí. En Celery, en BNB Chain, las cartas son aleatorias. Mejora una o fusiona ocho partes de la misma calidad. Revisa el coste de una carta Standard antes de decidir.'))
  text('cost',t('Eligible wallets can skip the price of one first Standard card. You still use a draw slot or credit and pay BNB for the Keeper and network gas. Accepted draws are nonrefundable.', 'Si cumples los requisitos, se descuenta el precio de la primera carta Standard. Se consume un turno o crédito y pagas el Keeper y el gas en BNB. No hay reembolso tras la aceptación.'))
  text('post',postState==='sent'?t('Sent','Enviado'):t('Post score','Publicar'))
  text('reset',done?t('Play again','Otra vez'):resetUntil>Date.now()?t('Tap again','Confirmar'):t('Restart','Reiniciar'))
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
el('lang').onclick=()=>{es=!es;render()}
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
el('post').onclick=()=>{
  if(!raceScore(moves).done||postState||window.parent===window)return
  parent.postMessage({clawcade:'score',score:score()},'*')
  postState='sent'
  el('post').disabled=true
  render()
}
el('about').onclick=()=>el('rules').showModal()
el('close').onclick=()=>el('rules').close()
document.addEventListener('keydown',e=>{
  if(el("rules").open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  const i=letters.indexOf(e.key.toUpperCase())
  if(i>=0)pick(i)
})
render()
