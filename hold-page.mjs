import {updateChat} from './practice-chat.mjs'
import {garden,table,boardFrom,boardHash,shareBoard,grade,solve,validBoard,validBuild,budget} from './hold.mjs?v=2'
import {labels} from './hold-words.mjs?v=2'
import {parseStats} from './duel.mjs'
import {picture} from './pack-art.mjs'

const $=id=>document.getElementById(id)
const element=(tag,text='')=>{
  const e=document.createElement(tag)
  if(text!=='')e.textContent=text
  return e
}
const languages=['en','zh','pt','id']
const choice=(new URLSearchParams(location.search).get('lang')||navigator.language).toLowerCase().split('-')[0]
let lang=languages.includes(choice)?choice:'en'
const text=key=>labels[key][languages.indexOf(lang)]
let rivals=table, invalid=false, readVersion=0, copyVersion=0
let last=null, revealed=false
const slots=['A','B']
const num=(value)=>value.toLocaleString(document.documentElement.lang)
const formatted=v=>v.join(' / ')
const equal=(p,q)=>p.every((line,i)=>line.every((n,j)=>n===q[i][j]))
const isDefault=()=>equal(rivals,table)
const isGarden=()=>equal(rivals,garden)
const names=()=>isDefault()?text('rivals').slice(0,2):isGarden()?text('rivals').slice(2):slots

function drawTable(){
  const images=isDefault()?[picture(2,6),picture(0,4)]:isGarden()?['leaf.svg','bloom.svg']:[null,null]
  $('cards').replaceChildren()
  for(const [idx,stats] of rivals.entries()){
    const row=element('tr'), head=element('th'), who=element('div')
    head.scope='row'
    who.className='tag'
    if(images[idx]){
      const img=element('img')
      img.src=images[idx]
      img.alt=''
      who.append(img)
    }
    who.append(element('span',names()[idx]))
    head.append(who)
    row.append(head,...stats.map(v=>element('td',v)))
    $('cards').append(row)
  }
}
function setupLabels(){
  document.documentElement.lang=['en','zh-CN','pt-BR','id'][languages.indexOf(lang)]
  document.title=text('headline')+' · Celery Leaf Lab'
  $('lang').value=lang
  for(const id of ['free','headline','rule','pair','you','tip','lock','impossible','answer','share','chat','create','privacy','apply','own','how','lookup','title','about','cost','six','rematch','records']){
    $(id).textContent=text(id)
  }
  for(const id of ['lang','manual','set','slot','number'])$(id).setAttribute('aria-label',text(id))
  $('number').placeholder=text('number')
  for(const ids of [['attack','defense','speed'],['atk','def','spd']]){
    ids.forEach((id,i)=>$(id).textContent=text('stats')[i])
  }
  for(const [id,i] of [['d',1],['s',2]]){
    for(const [key,sign] of [['m','−'],['p','+']])$(id+key).setAttribute('aria-label',text('stats')[i]+' '+sign+'1')
  }
  $('power').setAttribute('aria-labelledby','attack')
  $('track').textContent=num(budget)
  updateChat(lang,{rivals})
  $('six').href='six.html?lang='+lang
  $('rematch').href='rematch.html?lang='+lang
  $('records').href='replay.html?lang='+(lang==='zh'?'zh':'en')
  $('default').textContent=text('rivals').slice(0,2).join(' + ')
  $('sample').textContent=text('rivals').slice(2).join(' + ')
  $('default').setAttribute('aria-pressed',String(isDefault()))
  $('sample').setAttribute('aria-pressed',String(isGarden()))
  $('status').textContent=invalid?text('invalid'):(isDefault()||isGarden()?'':text('unknown'))
  drawTable()
  drawEditor()
}

// The opening example beats the default pair until a point is moved.
// Always start from the same split, independent of the solution.
function fields(){
  const values=['armor','pace'].map(k=>$(k).value.trim())
  if(!values.every(n=>/^[1-9][0-9]{0,2}$/.test(n)))return null
  const [d,s]=values.map(Number),v=[budget-d-s,d,s]
  return validBuild(v)?v:null
}
function refresh(){
  const v=fields()
  $('power').value=v?v[0]:'—'
  $('bar').hidden=!v
  if(v) Array.from($('bar').children).forEach((bar,i)=>bar.style.flexGrow=v[i])
  for(const [id,i] of [['d',1],['s',2]]){
    $(id+'m').disabled=!v || v[i]===1
    $(id+'p').disabled=!v || v[0]===1
  }
  $('tip').textContent=text(v?'tip':'adjust')
  $('tip').classList.toggle('warning',!v)
}
function clearScore(){
  last=null
  revealed=false
  $('outcome').replaceChildren()
  $('answer').hidden=true
  refresh()
}
function result(focus=false){
  const out=$('outcome')
  out.replaceChildren()
  $('answer').hidden=true
  if(!last)return
  const {best,count}=solve(rivals)
  const win=key=>{out.classList.add('success');out.append(element('h3',text(key)))}
  const para=msg=>out.append(element('p',msg))
  out.classList.remove('success')
  if(last==='none'){
    if(best)para(text('solves'))
    else {win('right');para(text('none'))}
  }else{
    const value=grade(rivals,last)
    const high=value.holds&&last[0]===best?.[0]
    if(value.holds){
      win('intact')
      para(text('protected')+' · '+value.moves.length+'/'+value.moves.length)
      if(!high)para(text('more'))
    }else{
      const initial=value.before.indexOf(false)
      const bad=initial>=0?initial:value.failed.wins.indexOf(false)
      const build=initial>=0?last:value.failed.after
      const rival=rivals[bad]
      const fail=build[2]<=rival[2]?[2]:[0,1]
      if(initial>=0)out.append(element('h3',text('before')))
      else{
        const {from,to}=value.failed
        out.append(element('h3',text('stats')[from]+' −1 → '+text('stats')[to]+' +1'))
        para(text('edited')+' · '+formatted(build))
      }
      para(text('fails')+' · '+names()[bad]+' · '+fail.map(i=>text('stats')[i]+' '+build[i]+(build[i]===rival[i]?' = ':' < ')+rival[i]).join(', '))
      if(fail.some(i=>build[i]===rival[i]))para(text('higher'))
    }
    if(high)revealed=true
  }
  if(revealed){
    if(best)para(text('best')+' · '+formatted(best))
    else para(text('none'))
    para(text('count')+' · '+num(count))
  }else $('answer').hidden=last==='none'&&!best
  if(focus){
    out.focus({preventScroll:true})
    out.scrollIntoView({block:'nearest'})
  }
}
for(const [key,id] of [['d','armor'],['s','pace']]){
  $(id).oninput=clearScore
  for(const op of ['m','p'])$(key+op).onclick=()=>{
    const step=op==='m'?-1:1
    if(!fields())return
    $(id).value=Number($(id).value)+step
    clearScore()
  }
}
$('play').onsubmit=event=>{
  event.preventDefault()
  const v=fields()
  if(!v){clearScore();return}
  last=v
  revealed=false
  result(true)
}
$('impossible').onclick=()=>{last='none';revealed=false;result(true)}
$('answer').onclick=()=>{if(last){revealed=true;result(true)}}

function drawEditor(){
  const header=element('div')
  header.append(element('span'),...text('stats').map(s=>element('small',s)))
  $('custom').replaceChildren(header)
  for(const [k,line] of rivals.entries()){
    const row=element('div')
    row.append(element('b',slots[k]))
    for(const [i,v] of line.entries()){
      const input=element('input')
      input.value=v
      input.inputMode='numeric'
      input.maxLength=5
      input.id='n'+k+i
      input.setAttribute('aria-label',slots[k]+' · '+text('stats')[i])
      row.append(input)
    }
    $('custom').append(row)
  }
}
function cancelRead(){
  readVersion++
  $('lookup').disabled=false
  $('message').textContent=''
}
function clearShare(){
  copyVersion++
  $('manual').value=''
  $('manual').hidden=true
  $('notice').textContent=''
}
function writeURL(){
  invalid=false
  history.replaceState(null,'','?lang='+lang+(isDefault()?'':boardHash(rivals)))
}
function reset(board,update=true){
  invalid=!board
  rivals=board||table
  if(update)writeURL()
  cancelRead()
  clearShare()
  $('maker').open=false
  $('number').value=''
  $('armor').value='101'
  $('pace').value='401'
  setupLabels()
  clearScore()
}
$('default').onclick=()=>reset(table)
$('sample').onclick=()=>reset(garden)
$('lang').onchange=()=>{
  const edits=Array.from($('custom').querySelectorAll('input'),el=>el.value)
  lang=$('lang').value
  cancelRead()
  clearShare()
  writeURL()
  setupLabels()
  $('custom').querySelectorAll('input').forEach((el,i)=>el.value=edits[i])
  refresh()
  result()
}

$('share').onclick=async()=>{
  clearShare()
  const rev=copyVersion,link=shareBoard(rivals,lang)
  try{
    await navigator.clipboard.writeText(link)
    if(rev===copyVersion)$('notice').textContent=text('copy')
  }catch{
    if(rev!==copyVersion)return
    $('notice').textContent=text('fallback')
    $('manual').value=link
    $('manual').hidden=false
    $('manual').select()
  }
}
$('edit').onsubmit=event=>{
  event.preventDefault()
  cancelRead()
  const values=[0,1].map(k=>parseStats([0,1,2].map(i=>$('n'+k+i).value.trim())))
  if(!validBoard(values)){
    $('message').textContent=text('data')
    $('message').scrollIntoView({block:'nearest'})
    return
  }
  reset(values)
  $('rival').scrollIntoView({block:'start'})
}
$('custom').oninput=cancelRead
$('maker').ontoggle=()=>{if(!$('maker').open)cancelRead()}
$('number').oninput=cancelRead
$('slot').onchange=cancelRead
$('read').onsubmit=async event=>{
  event.preventDefault()
  cancelRead()
  const id=$('number').value.trim()
  if(!/^[1-9][0-9]{0,19}$/.test(id)){
    $('message').textContent=text('error')
    return
  }
  const rev=readVersion,index=Number($('slot').value)
  $('lookup').disabled=true
  $('message').textContent=text('reading')
  try{
    const {readRival}=await import('./rematch-card.mjs')
    if(rev!==readVersion)return
    const card=await readRival(id)
    if(rev!==readVersion||!$('maker').open)return
    card.stats.forEach((v,i)=>$('n'+index+i).value=v)
    $('number').value=''
    const status=card.pending?'pending':card.archived?'archived':'current'
    $('message').textContent=[text('saved')+' '+slots[index],text(status),text('block')+' '+card.block].join(' · ')
    $('custom').scrollIntoView({block:'nearest'})
  }catch{
    if(rev===readVersion)$('message').textContent=text('error')
  }finally{
    if(rev===readVersion)$('lookup').disabled=false
  }
}

function load(){
  reset(location.hash?boardFrom(location.hash):table,false)
}
window.addEventListener('hashchange',load)
load()
