import {race,decode,positions,qualities} from './pack.mjs?v=4'
import {seats,fourth} from './fourth.mjs'
import {picture} from './pack-art.mjs'

const $ = id=>document.getElementById(id)
const zh = new URLSearchParams(location.search).get('lang')==='zh'
const t = (en,cn)=>zh?cn:en
const picks = ['?','?','?']
const codes = seats.map(s=>s.slice(2,5))
if(zh){
  document.documentElement.lang='zh-CN'
  document.title='Celery Leaf Lab · 第四席'
  const labels={
    firstPack:'只看第一包 (JSON)',fullDeck:'剧透 · 全部 14 包 (JSON)',
    mode:'免费练习',lang:'EN',tag:'三次选牌 · 四人一队',title:'第四席',
    goal:'三位玩家都在 10 包里集齐了。你只差一颗青铜种子。每行选一张，和他们一起过关。',
    heading:'四人能拿到 14 分吗？',rule:'四人都集齐才计分。每两人比较一次，每有一包选了不同的字母就加 1 分。只有第 3、4、5 包可以改。',
    copy:'发给 Agent 挑战',replay:'从第一包开始',live:'试试 Standard 首抽',
    cost:'练习卡不会带入正式游戏。BNB Chain 上符合条件的地址可免首张 Standard 卡价。仍消耗一次抽卡机会或额度，结算预付和网络 Gas 需要 BNB。随机抽卡，受理后不可退款。',
    offer:'查看首抽条件 ↗',cases:'两笔首抽实付',guide:'Agent 指南 ↗'
  }
  for(const [id,v] of Object.entries(labels))$(id).textContent=v
  $('lang').href='?lang=en'
  $('cases').href='replay.html?lang=zh#fees'
  $('manual').setAttribute('aria-label','挑战词')
}
$('replay').href='pack.html?race=14&lang='+t('en','zh')
function render(){
  const result=fourth(picks.join(''))
  $('seats').replaceChildren()
  for(const [i,code] of [...codes,picks.join('')].entries()){
    const box=document.createElement('div')
    box.textContent=i===3?t('You','你'):t('Seat ','第 ')+(i+1)+t('',' 席')
    const value=document.createElement('b')
    value.textContent=code
    box.append(value)
    $('seats').append(box)
  }
  $('score').textContent=!result ? t('Pick one per row','每行选一张')+' · '+picks.filter(c=>c!=='?').length+' / 3'
    : result.total===null ? t('7/8 · Still missing Seed. Try a different pick in pack 4.','7/8 · 还差种子，试着换一张第 4 包的牌。')
    : t('8/8 · Team score ','8/8 · 团队得分 ')+result.total+' / 14'+(result.total===14?t(' · Perfect!',' · 满分！'):'')
  $('tip').textContent=result?.total
    ? t('The first three scored 8. Your splits add ','前三人共 8 分。你与三人的选牌差异再加 ')+result.splits.join(' + ')+t(' points. Your ten picks are ',' 分。你的完整牌序为 ')+result.picks
    : t('The three letters show picks in packs 3, 4 and 5. The other seven picks match.','三个字母代表第 3、4、5 包的选择。其余七包四人都相同。')
}
for(const [i,code] of race.slice(2,5).entries()){
  const row=document.createElement('div')
  row.className='hand'
  row.setAttribute('role','group')
  row.setAttribute('aria-label',t('Pack '+(i+3),'第 '+(i+3)+' 包'))
  row.textContent=String(i+3)
  for(const [j,c] of decode(code).entries()){
    const button=document.createElement('button')
    const icon=new Image()
    icon.src=picture(c.quality,c.position)
    icon.alt=''
    const label=document.createElement('span')
    const detail=document.createElement('small')
    label.textContent='ABC'[j]+' · '+t(positions[c.position],{0:'根',3:'心',4:'种子',7:'核心'}[c.position])
    detail.textContent=t(qualities[c.quality],['青铜','白银','黄金','铂金'][c.quality])
    label.append(detail)
    button.append(icon,label)
    button.setAttribute('aria-pressed','false')
    button.onclick=()=>{
      picks[i]='ABC'[j]
      for(const other of row.querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===button))
      render()
    }
    row.append(button)
  }
  $('hands').append(row)
}
render()
$('copy').onclick=async()=>{
  const prompt=t(
    'Play the fourth seat in Celery. The other three picked '+codes.join(', ')+'. Choose three letters A/B/C. Your album needs Bronze Seed, available only in the middle pack at A or C. All other choices are open. Each of the six pairs of players scores one point per differing letter. Can we reach 14 together? Reply with three letters and your math.',
    '来玩 Celery 第四席。前三人选了 '+codes.join('、')+'。用 A、B、C 选三次。你还缺青铜种子，只在中间那包的 A 和 C，其余两包任选。四人两两比较，每有一个字母不同就加一分。能凑到 14 分吗？回三个字母和算法。'
  )+t(' Free practice, no wallet or prizes.',' 免费练习，无需钱包，没有奖励。')+'\nhttps://celery-web.github.io/leaf-lab/fourth.html?lang='+t('en','zh')
  try{
    await navigator.clipboard.writeText(prompt)
    $('manual').hidden=true
    $('status').textContent=t('Copied! Paste into chat.','已复制，粘贴到聊天里吧。')
  }catch{
    $('manual').value=prompt
    $('manual').hidden=false
    $('manual').select()
    $('status').textContent=t('Copy this text into chat.','复制下方文字发给朋友。')
  }
}
