import {compare, hands, run} from './coach.mjs?v=2'
import {positions, qualities} from './pack.mjs?v=4'
import {picture} from './pack-art.mjs'

const $=id=>document.getElementById(id)
const zh=new URLSearchParams(location.search).get('lang')==='zh'
const t=(en,cn)=>zh?cn:en
const part=i=>t(positions[i],['根','茎','叶','心','种子','花','冠','核心'][i])
const grade=i=>t(qualities[i],['青铜','白银','黄金','铂金','钻石'][i])
const pack=n=>t('Pack '+n,'第 '+n+' 包')
const base=run()
let results=[]
if(zh){
  document.documentElement.lang='zh-CN'
  const labels={lang:'English',mode:'免费练习',tag:'7 / 8 · 还缺核心',title:'帮机器人换一张牌',
    goal:'换一张牌，找出相差四包的两种集齐方法。每局都从空图鉴开始。',
    packLabel:'卡包',rule:'机器人从左向右选第一个还缺的青铜部位。都不需要就选 A。你帮它选一张，之后它继续按规则选。',
    clear:'重置',replay:'玩完整的 14 包',live:'正式版每次随机抽一张',
    cost:'练习卡不会带入正式版。在 BNB Chain 上，你可以培养单卡，或集齐同品质八个部位后融合。符合条件的地址首次可免一张 Standard 卡价，仍消耗一次抽卡机会或额外额度，需用 BNB 预付 Keeper 和支付网络 Gas。抽卡受理后不可退款。',
    offer:'预览一张 Standard ↗',cases:'两笔首抽实付',preview:'点「Review 1 Standard card」无需提供地址就能查看预付费用。个人资格需另行核实。',
    guide:'Agent 指南 ↗',deck:'剧透 · 全部 14 包（JSON）'}
  for(const [id,label] of Object.entries(labels))$(id).textContent=label
  $('lang').href='?lang=en'
  $('cases').href='replay.html?lang=zh#fees'
  $('replay').href='pack.html?race=14&lang=zh'
  $('prev').setAttribute('aria-label','上一包')
  $('next').setAttribute('aria-label','下一包')
}
const create=(name,text)=>{
  const node=document.createElement(name)
  if(text!==undefined)node.textContent=text
  return node
}
function draw(n){
  $('pack').value=n
  $('prev').disabled=n===1
  $('next').disabled=n===hands.length
  $('auto').textContent=t('Original pick · ','原本会选 · ')+base.picks[n-1]
  const buttons=hands[n-1].map(({quality:q,position:i},index)=>{
    const b=create('button'),letter='ABC'[index]
    const art=create('img')
    art.alt=''
    art.src=picture(q,i)
    b.append(create('small',letter+' · '+grade(q)),art,create('strong',part(i)))
    b.style.setProperty('--tone',['#dd945d','#8596b4','#e8b525','#74b0b0','#be94df'][q])
    b.style.setProperty('--paper',['#ffdfaf','#eef3fd','#fff3ac','#dbfff7','#f5e9ff'][q])
    b.onclick=()=>play(n+letter)
    return b
  })
  $('hand').replaceChildren(...buttons)
}
function show(){
  const gap=results.length===2&&results.every(r=>r.finish)&&Math.abs(results[0].finish-results[1].finish)===4
  $('status').textContent=gap?t('Both complete · 4 packs apart!','全部集齐 · 相差 4 包！'):
    !results.length?t('Choose your first card','选一张牌开始'):results.length===1?t('Try a second run from scratch','再从空图鉴试一局'):
    t('Pick again to replace the older run','再选一张，替换较早的一局')
  $('clear').disabled=!results.length
  const divs=[0,1].map(i=>{
    const d=create('div'),r=results[i]
    if(!r){
      d.textContent=t('Run ','第 ')+(i+1)+t(' · Empty album',' 局 · 空图鉴')
      return d
    }
    d.className=r.finish?'done':'tried'
    const label=r.finish?pack(r.finish):(8-r.missing.length)+'/8'
    d.append(create('b',r.key+' → '+label))
    const code=create('code')
    Array.from(r.picks,(pick,index)=>{
      if(index+1===r.turn)code.append(create('mark',pick))
      else if(index+1===r.firstChange)code.append(create('em',pick))
      else code.append(pick)
    })
    const what=r.firstChange?t('Bot switches · ','机器人改选 · ')+pack(r.firstChange):t('No later change','后面选法不变')
    d.append(code,create('p',what))
    if(r.finish)for(const card of r.pickups){
      const who=card.pack===r.turn?t('You','你'):t('Bot','机器人')
      d.append(create('p',who+' · '+card.pack+card.pick+' → '+part(card.position)))
    }
    if(!r.finish)d.append(create('p',t('Missing · ','还缺 · ')+r.missing.map(part).join(' · ')))
    return d
  })
  $('results').replaceChildren(...divs)
}
function play(key){
  results.push({key,...compare(key)})
  results=results.slice(-2)
  show()
}
hands.forEach((_,i)=>$('pack').add(new Option(String(i+1)+' / '+hands.length,String(i+1))))
$('pack').onchange=()=>draw(Number($('pack').value))
$('prev').onclick=()=>draw(Number($('pack').value)-1)
$('next').onclick=()=>draw(Number($('pack').value)+1)
$('clear').onclick=()=>{results=[];draw(1);show()}
draw(1)
show()
