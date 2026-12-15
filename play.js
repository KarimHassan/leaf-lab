const $ = id => document.getElementById(id)
const tags = ['ATK','DEF','SPD']
const base = [250,156,594]
const levels = [
  {title:['Save the sprinter','保住速度'],goal:['Keep 594 SPD. Raise DEF to 200 or more.','速度保持 594，防御至少 200。'],ok:([a,d,s])=>s===594 && d>=200,lock:2},
  {title:['Build a wall','铜墙铁壁'],goal:['Keep 250 ATK. Reach 400 DEF and at least 300 SPD.','攻击保持 250，防御至少 400，速度至少 300。'],ok:([a,d,s])=>a===250 && d>=400 && s>=300,lock:0},
  {title:['A close race','势均力敌'],goal:['Keep 156 DEF. Give ATK a 10–40 point lead over SPD.','防御保持 156，攻击比速度高 10 到 40 点。'],ok:([a,d,s])=>d===156 && a-s>=10 && a-s<=40,lock:1}
]
let zh=(new URLSearchParams(location.search).get('lang') || navigator.language).startsWith('zh'), level=0, lock=-1, points=[...base], done=false, hint=false
let firstAttack=null
const t=(a,b)=>zh?b:a
const moving=()=>[0,1,2].filter(i=>i!==lock)
const cleared=()=>lock===levels[level].lock && levels[level].ok(points)
for(const [i,tag] of tags.entries()){
  const row=document.createElement('button')
  row.className='stat'
  row.innerHTML='<b>'+tag+'</b><span></span><em aria-hidden="true"><i></i></em><small></small>'
  row.style.setProperty('--bar',['#f28b65','#6597df','#65bf83'][i])
  row.onclick=()=>select(i===lock?-1:i)
  $('stats').append(row)
}
function select(i){
  lock=i
  points=[...base]
  hint=false
  if(i>=0){
    $('split').max=999-base[i]
    $('split').value=base[moving()[0]]
  }
  draw()
}
function draw(){
  document.documentElement.lang=t('en','zh-CN')
  const task=levels[level]
  $('invite').hidden=firstAttack===null
  $('copy').textContent=t('Copy my round 1 challenge','复制我的第一关挑战')
  $('notice').textContent=''
  $('manual').hidden=true
  $('manual').setAttribute('aria-label',t('Challenge text','挑战内容'))
  $('free').textContent=t('Free puzzle · No wallet','免费解谜 · 无需钱包')
  $('lang').textContent=t('中文','English')
  $('total').textContent=t('1,000 POINTS','1,000 属性点')
  $('reset').textContent=t('Restart','重新开始')
  $('steps').innerHTML=t('STAGE ','第 ')+(level+1)+' / 3 '+levels.map((_,i)=>'<i class="'+(i<=level?'on':'')+'"></i>').join('')
  $('name').textContent=done?t('Leaf is ready!','叶子毕业啦！'):task.title[+zh]
  $('goal').textContent=done?t('Three builds solved. You kept 1,000 points in every round.','三关全部通过，每套配点都保留了 1,000 点。'):task.goal[+zh]
  Array.from($('stats').children).forEach((row,i)=>{
    row.setAttribute('aria-pressed',String(i===lock))
    row.disabled=done
    row.querySelector('span').textContent=points[i]
    row.querySelector('i').style.width=points[i]/10+'%'
    row.querySelector('small').textContent=i===lock?t('Locked','已锁定'):t('Lock','锁定')
  })
  const [a,b]=moving()
  $('controls').hidden=done
  $('next').hidden=!done
  $('packs').textContent=t('See Lifetime offer ↗','查看首抽条件 ↗')
  $('cost').textContent=t('Optional on-chain game. Check one Standard card. Eligible addresses get one first card price waiver. It uses a slot or extra credit. Keeper and gas still cost BNB. Draws are random and nonrefundable.', '正式游戏可选。查看一张 Standard 卡，符合条件的地址首次免一张卡价，消耗一次机会或额外额度。Keeper 预付和网络 Gas 仍需 BNB。随机抽卡，受理后不可退款。')
  $('split').disabled=done || lock<0
  $('caption').textContent=lock<0?t('Pick a stat above to unlock the slider.','选好属性后就能移动滑块。'):tags[a]+' ↔ '+tags[b]+'   ·   '+(1000-base[lock])+t(' points to split',' 点可分配')
  $('advice').textContent=done?t('You can replay for free or check the live game below.','再来一次免费练习，或者查看正式游戏。'):
    lock<0?t('Lock one stat. Then slide to split the remaining points.','锁定一项属性，再拖动滑块分配剩余点数。'):
    cleared()?t('Perfect fit! Your build meets every target.','达标啦！这套配点满足了所有条件。'):
    hint?(lock!==task.lock?t('Try locking ','试试锁定 ')+tags[task.lock]+t('. Changing locks resets this round.','。更换锁定项会重置本关。'):
      [t('Move the slider left to give DEF more points.','向左拖动，给防御多分一些点。'),t('Aim for 400–450 DEF.','试着把防御调到 400 到 450 之间。'),t('Try 430 ATK. Check the gap with SPD.','试试 430 攻击，看看它和速度的差值。')][level]):
    t('Adjust the slider. Changing locks resets this round.','拖动滑块调整分配。更换锁定项会重置本关。')
  $('action').disabled=!done && lock<0
  $('action').textContent=done?t('Play again','再玩一次'):cleared()?(level===2?t('Finish  ★','完成挑战  ★'):t('Next stage  →','下一关  →')):t('Check my build','检查配点')
  $('note').textContent=t('Practice only. Live Celery reforges are random and cost extra.','这里只练习配点，正式游戏重铸结果随机且另收费。')
  $('detail').hidden=done
  $('detail').textContent=t('No real cards or rewards here. In Celery on BNB Chain, eligible first Standard draws waive the card price. Keeper prepayment and gas still cost BNB. Accepted draws are random and nonrefundable.','练习不发卡或奖励。BNB Chain 上的 Celery 正式游戏中，符合条件的地址首次 Standard 免一张卡价，Keeper 预付和网络 Gas 仍需 BNB。随机抽卡，受理后不可退款。')
  $('replay').textContent=t('Flip 2 cards','翻开两张卡')
  $('replay').href='replay.html?lang='+t('en','zh')
  $('fees').textContent=t('Gacha fees','抽卡费用')
  $('guide').textContent=t('Celery game guide ↗','查看 Celery 玩法 ↗')
}
$('split').oninput=()=>{
  const [a,b]=moving()
  points[a]=+$('split').value
  points[b]=1000-base[lock]-points[a]
  draw()
}
$('lang').onclick=()=>{zh=!zh;draw()}
$('reset').onclick=()=>{done=false;level=0;firstAttack=null;select(-1)}
$('action').onclick=()=>{
  if(done) return $('reset').click()
  if(!cleared()){hint=true;draw();return}
  if(level===0)firstAttack=points[0]
  if(level===2){done=true;draw();return}
  level++
  select(-1)
  $('stats').firstChild.focus({preventScroll:true})
}
function challengeText(){
  const goal=firstAttack===206?t('Can you match it?', '你能做到吗？'):t('Can you beat it?', '你能更高吗？')
  return t(
    '🍃 Celery Leaf Lab · Round 1\nI kept 594 speed and reached at least 200 defense with '+firstAttack+' attack left. '+goal+' Split 1,000 points. Free puzzle, no wallet or rewards.',
    '🍃 Celery 叶子第一关\n总共 1,000 点，我保住了 594 速度，防御至少 200，还剩 '+firstAttack+' 攻击。'+goal+' 免费练习，无需钱包，无奖励。'
  )+'\nhttps://celery-web.github.io/leaf-lab/?lang='+t('en','zh')
}
$('copy').onclick=async()=>{
  if(firstAttack===null)return
  const text=challengeText()
  try{
    await navigator.clipboard.writeText(text)
    $('notice').textContent=t('Copied','已复制')
    $('manual').hidden=true
  }catch{
    $('manual').value=text
    $('manual').hidden=false
    $('manual').select()
    $('notice').textContent=t('Select and copy below','请手动复制')
  }
}
draw()
