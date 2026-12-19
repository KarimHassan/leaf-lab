import {offerQuestion} from './offer-question.mjs?v=7'
import {inspect} from './offer.mjs?v=8'
const $=id=>document.getElementById(id)
let zh=(new URLSearchParams(location.search).get('lang')||navigator.language).startsWith('zh')
let result=null,busy=false,status=''
const t=(en,cn)=>zh?cn:en
function show(id,value){$(id).textContent=value}
function render(){
  document.documentElement.lang=t('en','zh-CN')
  show('lang',t('中文','English'))
  show('title',t('Is your card price waived?','这张卡能免卡价吗？'))
  show('intro',t('Compare one card with a pair. Eligible addresses can waive the first Standard card price once using a draw slot or extra credit. The second card costs extra. Keeper prepayment and network gas still cost BNB.','比一比一次抽 1 张和 2 张。符合条件的地址首次可免一张 Standard 卡价，消耗一次抽卡机会或额外额度。第二张要付卡价。Keeper 预付和网络 Gas 仍需 BNB。'))
  show('without',t('Try a public example without entering an address. Your own eligibility may differ.','看公开示例不用填地址。示例无法判断你的首抽资格。'))
  show('practice',t('Play a free pack','免费练习'))
  show('personalTitle',t('Check a public address instead','用公开地址查个人报价'))
  show('watch',t("“Sample costs” uses a reference address. No need to enter yours. “Check my quote” opens the “Watch an address” form. Enter your public address on BSC. Choosing “Watch this address” saves it in your browser and sends it to the RPC provider. No signature needed. Address already active? Under “Lifetime offer”, choose “Review 1 Standard card” if available.","「Sample costs」为示例，无需地址。点「Check my quote」会打开「Watch an address」表单。填公开地址，无需签名。点「Watch this address」后，浏览器会保存地址并发给 RPC 服务商查询。已选地址？在「Lifetime offer」里点「Review 1 Standard card」。"))
  show('budget-tip',t('“Sample costs” is an example. Use “Check my quote” for one Standard card.','「Sample costs」为示例。查一张 Standard 的个人报价请点「Check my quote」。'))
  $('practice').href='pack.html?lang='+t('en','zh')
  show('label',t('Public BSC address','BSC 公开地址'))
  show('privacy',t('Only enter a public address. Never enter keys or recovery words. Checking an address sends it to bsc-dataseed.bnbchain.org. This page does not store it. No wallet connection or signature.','仅填公开地址。切勿输入私钥或助记词。点击查地址会把它发给 bsc-dataseed.bnbchain.org，页面不保存。无需连接钱包或签名。'))
  show('check',t('Check address','查地址'))
  show('example',t('See example costs','看示例费用'))
  show('live',t('Open Standard costs ↗','去官网查 Standard 费用 ↗'))
  show('play',t('Play 3 free puzzles','免费练习三关'))
  show('choose',t('Pick a card for your set','练习配卡'))
  $('choose').href='replay.html?lang='+t('en','zh')+'#set'
  show('prior',t('Two real examples','查看两次实付'))
  show('guide',t('Agent guide ↗','Agent 指南 ↗'))
  $('play').href='./?lang='+t('en','zh')
  $('prior').href='replay.html?lang='+t('en','zh')+'#fees'
  show('roundTitle',t('Celery Standard · Round 1','Celery Standard · 第 1 轮'))
  show('roundHost',t('ONLINE · BNB SMART CHAIN · UTC','在线 · BNB SMART CHAIN · 北京时间'))
  show('roundStart',t('Start','开始'))
  show('roundEnd',t('Scheduled end','计划结束'))
  for(const key of ['fromTime','toTime']){
    const date=new Date($(key).dateTime)
    const offset=new Date(date.getTime()+(zh?8:0)*3600000)
    const day=date.toLocaleDateString(zh?'zh-CN':'en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:zh?'Asia/Shanghai':'UTC'})
    show(key,day+' · '+offset.toISOString().slice(11,19))
  }
  show('roundGame',t('Collect eight different positions of one quality to fuse a set. Agent ID is optional. Draws may pause or sell out early.','集齐同品质的八个不同部位可融合。Agent ID 可选。卡包可能暂停或提前售罄。'))
  show('roundCost',t('Eligible players can draw their first Standard card with the card price waived once. A draw credit, Keeper prepayment and network gas still apply. Check your BNB total before you decide. Draws are random and accepted requests are nonrefundable.','首抽一张 Standard，符合条件时可免一次卡价。仍消耗一次抽卡额度，并用 BNB 支付 Keeper 预付款和网络 Gas。请先确认费用。结果随机，请求受理后不可退款。'))
  show('roundCheck',t('Public example ↗','公开报价示例 ↗'))
  show('roundBudget',t('Compare costs','比较费用'))
  show('roundPlay',t('Free practice','免费练习'))
  $('roundPlay').href='pack.html?race=14&lang='+t('en','zh')
  show('inviteTitle',t('How do invitation rewards work?','邀请奖励怎么算？'))
  show('inviteRules',t('Binding is permanent. A friend counts once when a draw containing at least one paid card settles after binding. A waived card alone does not count. The inviter can claim a Standard waiver with its own slot. Claimed rewards never expire. Check the terms saved at binding. Keeper prepayment and gas still cost BNB.','绑定不可更改。绑定后，好友有一笔至少包含一张付卡价卡牌的抽卡完成结算，才算一次有效邀请。只抽免卡价的卡不算。邀请人可按绑定时保存的规则领取 Standard 免卡价奖励。奖励自带次数，永久有效。仍需 BNB 预付 Keeper 并支付网络 Gas。'))
  show('feeHelp',t('What happens if settlement fails?', '如果结算失败，已付的费用怎么办？'))
  $('feeHelp').href='agent-id.html?lang='+t('en','zh')+'#settlement'
  show('warn',t('Always check the live quote and wallet preview. Draws are random. Settlement can fail. Accepted draws cannot be cancelled or refunded.','请再次核对正式报价与钱包预览。抽卡随机，结算可能失败，受理后不可取消或退款。'))
  const messages={
    reading:t('Checking a finalized BSC block…','正在核对已确认的 BSC 区块…'),
    address:t('Enter a nonzero BSC address with 0x and 40 hex digits.','请填非零 BSC 地址，包含 0x 和 40 位十六进制字符。'),
    deployment:t('Deployment changed. Check the official guide.','部署信息发生变化，请查看官方指南。'),
    stale:t('Block or time mismatch. Refresh and check again.','区块或时间不匹配，请刷新后再查。'),
    round:t('Round 1 is unavailable. Check the current packs in the game.','第一轮暂不可用，请到游戏中查看当前卡包。'),
    expired:t('Quote expired. Check again for current terms.','报价已过期，请重新查询。'),
    unknown:t('No verified quote. Check your quota and the game or retry later.','未能核实报价。请查看个人额度和卡包状态，或稍后重试。')
  }
  show('state',messages[status]||'')
  for (const id of ['check','example','account'])$(id).disabled=busy
  $('result').hidden=!result
  $('ask').hidden=false
  show('why',t('Ask an agent about BNB costs','请 Agent 说明 BNB 费用'))
  show('copyQ',t('Copy for my agent','复制给 Agent'))
  show('policy',result?t('The prompt includes the quote and block number. Your address stays out of the text.','只复制报价、区块和问题，不含地址。'):t('Use a public example. Check a quote above to include its amounts without your address.','当前使用公开示例。上方查询后可以复制报价，不含地址。'))
  const text=offerQuestion(zh,result)
  if($('question').value!==text){
    $('question').value=text
    show('copied','')
  }
  if(!result)return
  const q=result
  show('scope',q.example?t('EXAMPLE ONLY · YOUR ELIGIBILITY IS UNKNOWN','仅为示例 · 无法说明你的资格'):t('ENTERED ADDRESS · ROUND 1','所填地址 · 第 1 轮'))
  const names={
    holder:t('Holder reward applies first','优先使用持币任务减免'),
    streak:t('Streak reward applies first','优先使用连续签到减免'),
    invite:t('Invitation reward applies','使用邀请奖励免卡价'),
    automatic:t('One-time card price waiver applies','可用一次性卡价减免'),
    none:t('Standard card price applies','这张卡需要支付卡价')
  }
  show('outcome',t('1 card · ','1 张 · ')+names[q.source])
  show('fundTitle',t('1 CARD · HAVE READY FOR THE DEFAULT REQUEST','抽 1 张 · 默认需要准备'))
  show('upfront',q.defaultReservationBNB+t(' BNB + network gas',' BNB + 网络 Gas'))
  show('targetOdds',t('Bronze Leaf · '+q.oneBronzePositionPercent+'% chance on one draw',
    '抽中青铜叶子的概率 · '+q.oneBronzePositionPercent+'%'))
  show('included',t('This reserve already covers the '+q.keeperBNB+' BNB Keeper estimate and '+q.cardBNB+' BNB card price. Check gas in your wallet.',
    '预留金额已含 Keeper 预估费用 '+q.keeperBNB+' BNB 和卡价 '+q.cardBNB+' BNB。网络 Gas 请看钱包预览。'))
  show('change',t('If the request succeeds at this quote, '+q.unusedAtQuoteBNB+' BNB comes back in the same transaction, before the card arrives.',
    '按当前报价请求成功时，会在同一笔交易内退回 '+q.unusedAtQuoteBNB+' BNB。卡牌另行结算。'))
  const rows=[
    [t('Card price','卡价'),q.cardBNB+' BNB'],
    [t('Keeper prepayment','Keeper 预付'),q.keeperBNB+' BNB'],
    [t('Quoted cost before gas','预计花费（不含 Gas）'),q.subtotalBNB+' BNB'],
    [t('Back in the request transaction at this quote','按当前报价在请求交易内退回'),q.unusedAtQuoteBNB+' BNB']
  ]
  const table=(id,items)=>$(id).replaceChildren(...items.map(([name,val])=>{
    const row=document.createElement('div')
    for (const [tag,text] of [['dt',name],['dd',val]]){
      const el=document.createElement(tag)
      el.textContent=text
      row.append(el)
    }
    return row
  }))
  show('oneTitle',t('1 card · cost breakdown','抽 1 张的费用'))
  table('breakdown',rows)
  show('onRevert', t('If the request reverts on-chain, you spend gas. The card price and Keeper fee roll back.',
    '请求上链后回滚，只付已消耗的网络 Gas，卡价和 Keeper 费用都不会扣。'))
  show('onPaid', t('The accepted request pays the Keeper immediately and returns any excess. If settlement fails later, the fee stays paid. The Keeper can retry at no extra charge to you. Completion is not guaranteed.',
    '请求成功时支付 Keeper 费用并退回剩余预留款。后续结算失败，已付费用不退。Keeper 可重试，玩家无需再付费，但不保证结算成功。'))
  show('balance',q.example?'':t('Claimed invitation rewards available · '+q.inviteFreeCredits,'已领取且可用的邀请奖励 · '+q.inviteFreeCredits))
  $('balance').hidden=q.example
  const {standardCardsLeft,standardSupply,holderClaimsToday,holderDailyLimit,holderClaimsLeft}=q.limits
  const count=n=>BigInt(n).toLocaleString('en-US')
  show('capTitle',t('How many cards and task 40 claims are left?','剩余卡牌和任务 40 名额各有多少？'))
  table('counts',[
    [t('Standard cards left in round 1','第 1 轮 Standard 剩余卡牌'),count(standardCardsLeft)+' / '+count(standardSupply)],
    [t('Task 40 claims left today (UTC)','任务 40 今日剩余名额（UTC）'),count(holderClaimsLeft)+' / '+count(holderDailyLimit)]
  ])
  show('capNote',t('Players claimed '+count(holderClaimsToday)+' holder rewards today. The daily cap applies only to task 40. Eligible addresses can still get their one-time automatic waiver when those claims run out. A slot or credit is required. Keeper and gas cost BNB.',
    '今天已领取 '+count(holderClaimsToday)+' 份持币奖励。每日名额只限制任务 40。即使名额用完，符合条件的地址仍可享一次首抽免卡价，消耗一次抽卡机会或额外额度。Keeper 和 Gas 仍需 BNB。'))
  const pair=q.twoCardBatch
  $('increment').hidden=!pair
  show('extraTitle',t('Add a second card to this draw','同一次抽卡多选一张'))
  table('difference',pair?[
    [t('Extra card price','多付卡价'),'+'+pair.additionalCardBNB+' BNB'],
    [t('Extra Keeper fee','多付 Keeper 费用'),'+'+pair.additionalKeeperBNB+' BNB'],
    [t('Total increase before gas','合计多付（不含 Gas）'),'+'+pair.additionalBNBBeforeGas+' BNB']
  ]:[])
  show('extraNote',t('One request for 2 cards versus 1 at the same block. A separate draw needs a fresh quote.',
    '按同一区块比较一次抽 2 张和 1 张的报价。分两次抽需要重新查价。'))
  show('pairTitle',t('2 cards in one request','一次抽 2 张'))
  table('batch',pair?[
    [t('Card prices combined','两张卡价合计'),pair.cardBNB+' BNB'],
    [t('Keeper prepayment for both','两张 Keeper 预付合计'),pair.keeperBNB+' BNB'],
    [t('Subtotal before network gas','小计（不含网络 Gas）'),pair.subtotalBNB+' BNB'],
    [t('Extra credits used','消耗额外额度'),String(pair.extraCredits)],
    [t('Extra vs. 1 card before gas','比 1 张高（不含 Gas）'),'+'+pair.additionalBNBBeforeGas+' BNB']
  ]:[])
  show('pairNote',pair?t('At most one waiver per request. Network gas is extra for either choice.','免卡价时仅免一张。抽 1 张或 2 张仍需另付网络 Gas。'):t('Two-card quote unavailable. Check your quota and refresh.','暂无两张报价。请核对额度后刷新。'))
  const quota=q.source==='invite'?t('Your invitation reward includes its own slot and never expires.','邀请奖励自带一次抽卡机会，永久有效。'):
    q.source==='holder'||q.source==='streak'?t('This task reward includes its own draw.','该任务奖励自带抽卡次数。'):
    q.extraCredits?t('Uses one extra credit.','会消耗一次额外额度。'):t('Uses one draw slot.','会消耗一次抽卡机会。')
  show('details',t('For 1 card · ','抽 1 张 · ')+quota+' '+t('The agent sets aside 102% of the card price and 3× the Keeper quote. Gas costs extra. Prices may change. Keeper health is unknown.','Agent 默认预留卡价的 102% 和三倍 Keeper 报价。网络 Gas 另付。报价会变，未核实 Keeper 运行状态。'))
  show('stamp','BSC #'+q.block+' · '+q.gasPriceGwei+' Gwei · '+q.at.slice(11,19)+' UTC')
}
let expiry
function clear(){
  clearTimeout(expiry)
  result=null
  status=''
  render()
}
async function lookup(example){
  if(busy)return
  clear()
  const input=$('account').value.trim()
  if(example){
    $('account').value=''
    $('personal').open=false
  }
  if(!example && !input){status='address';render();return}
  const startY=window.scrollY
  busy=true
  status='reading'
  render()
  try{
    result=await inspect(example?'':input)
    status=''
    expiry=setTimeout(()=>{result=null;status='expired';render()},60000)
  }catch(e){
    status=['address','stale','round','deployment'].includes(e.message)?e.message:'unknown'
  }finally{busy=false;render()}
  // Keep the example and its eligibility caveat together when the costs fall below the fold.
  if(result && example && window.self===window.top && window.scrollY===startY &&
     !$('budget').open && !$('personal').open && $('change').getBoundingClientRect().bottom>window.innerHeight){
    $('result').scrollIntoView({block:'start'})
  }
}
$('account').oninput=clear
$('check').onclick=()=>lookup(false)
$('example').onclick=()=>lookup(true)
$('lang').onclick=()=>{zh=!zh;render()}
$('copyQ').onclick=async()=>{
  const box=$('question')
  const snapshot=box.value
  try{
    await navigator.clipboard.writeText(snapshot)
    if(box.value===snapshot)show('copied',t('Copied','已复制'))
  }catch{
    box.focus()
    box.select()
    show('copied',t('Select and copy the text','请手动复制'))
  }
}
if(location.hash==='#invites')$('invites').open=true
if(location.hash==='#ask')$('ask').open=true
window.addEventListener('pagehide',()=>{$('account').value='';clear()})
render()
