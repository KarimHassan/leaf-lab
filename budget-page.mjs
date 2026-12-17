import {budget,settledBudget,checkBudget} from './request-cost.mjs?v=2'
const $=id=>document.getElementById(id)
const fields=['valueBNB','gasLimit','capGwei'].map($)
const t=(en,zh)=>document.documentElement.lang==='zh-CN'?zh:en
const label=(id,en,zh)=>$(id).textContent=t(en,zh)
let examples=[], selected=null, state='', manual=false
function fill(item){
  selected=item
  manual=!item
  const numbers=item?[item.card.attachedBNB,item.r.gasLimit,item.r.maxFeePerGasGwei]:['','','']
  fields.forEach((input,i)=>{
    input.readOnly=!manual
    input.value=numbers[i]
  })
  render()
}
function costs(items){
  $('bill').replaceChildren(...items.map(([name,amount])=>{
    const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=name
    dd.textContent=amount+' BNB'
    row.append(dt,dd)
    return row
  }))
}
function render(){
  label('budgetTitle','How much BNB should I have ready?','一笔请求要准备多少 BNB？')
  label('budgetIntro','Compare two settled draws or enter three numbers from one BSC preview. Your inputs stay on this page.','选一笔已结算的抽卡，或填写同一笔 BSC 钱包预览里的三项数字。仅在本页计算，无需连接钱包。')
  label('valueTag','Value · BNB','交易附带金额 · BNB')
  label('limitTag','Gas limit','Gas 上限')
  label('priceTag','Max fee per gas · Gwei','Gas 单价上限 · Gwei')
  label('budgetNote','Use gas price for a legacy request. Value includes the card and Keeper reserve. Separate transactions and wallet service fees are excluded.','传统交易填写 Gas Price。附带金额已含卡价和 Keeper 预留。其他交易及钱包服务费另计。')
  label('budgetTag','My spending limit · BNB (optional)','我的预算上限 · BNB（可选）')
  label('budgetHint','Compare before any returns. This checks one request and grants no spending permission.','按退回前的请求上限比较。仅计算这一笔，不授权任何支出。')
  label('manualCost','My preview','填钱包预览')
  $('manualCost').setAttribute('aria-pressed',String(manual))
  $('resetBudget').hidden=!manual
  label('resetBudget','Clear','清空')
  label('bloomLabel','Silver Bloom','白银花朵')
  label('leafLabel','Bronze Leaf','青铜叶子')
  label('proofCost','View request ↗','查看请求 ↗')
  label('receiptError','Examples unavailable. You can still enter your own numbers.','示例暂不可用，仍可手动填入数字。')
  $('receiptError').hidden=state!=='failed'
  for(const [i,id] of ['bloomCost','leafCost'].entries()){
    $(id).disabled=!examples[i]
    $(id).setAttribute('aria-pressed',String(!!selected&&selected===examples[i]))
  }
  const values=fields.map(el=>el.value.trim())
  $('proofCost').hidden=!selected
  $('proofCost').removeAttribute('href')
  $('budgetResults').hidden=true
  $('requestCap').textContent=''
  const delta=$('budgetDelta')
  delta.textContent=''
  delta.removeAttribute('data-stop')
  $('mathCost').textContent=''
  costs([])
  $('budgetState').textContent=''
  if(values.some(x=>!x))return
  let estimate
  try{estimate=budget(...values)}catch{
    label('budgetState','Check the three numbers. Use a whole gas limit, a decimal point and no commas.','请检查数字。Gas 上限填整数，小数用点号，不加千位分隔符。')
    return
  }
  $('budgetResults').hidden=false
  label('maxTag',selected?'REQUEST CEILING · EXAMPLE ONLY':'REQUEST CEILING · YOUR INPUTS',selected?'示例 · 请求上限':'按输入计算 · 请求上限')
  $('requestCap').textContent=estimate.maxRequestBNB+' BNB'
  const cap=$('budgetBNB').value.trim()
  if(cap){
    try{
      const [valueBNB,gasLimit,priceGwei]=values
      const {withinBudget,differenceBNB}=checkBudget({valueBNB,gasLimit,priceGwei,budgetBNB:cap})
      const amount=differenceBNB+' BNB'
      delta.toggleAttribute('data-stop',!withinBudget)
      delta.textContent=!withinBudget?t('Over your limit by '+amount+'. Stop here.','超出预算 '+amount+'，请停止。')
        :differenceBNB==='0'?t('Exactly at your limit. No margin.','刚好达到预算上限，没有余量。')
        :t('Below your limit by '+amount+'.','低于预算上限 '+amount+'。')
    }catch{
      delta.toggleAttribute('data-stop',true)
      label('budgetDelta','Enter a BNB limit of zero or more with up to 18 decimal places.','请输入非负的 BNB 预算，最多 18 位小数。')
    }
  }
  const rows=[[t('Maximum network fee','网络费上限'),estimate.maxNetworkGasBNB]]
  if(selected){
    const {card,r}=selected
    rows.push([t('BNB returned by contract','合约退回'),card.returnedBNB],
      [t('Gas budget never charged','未扣除的 Gas 预算'),r.unusedGasBudgetBNB],
      [t('Keeper prepayment','Keeper 预付'),selected.keeper],
      [t('Actual network fee','实际网络费'),card.gas],
      [t('Actual total','实际总支出'),card.totalCostBNB])
    $('proofCost').href='https://bscscan.com/tx/'+card.request
    label('mathCost','This card price was waived. The draw used '+r.gasUsed+' gas at '+r.effectiveGasPriceGwei+' Gwei. The total includes the Keeper prepayment and actual network fee. Future costs can differ.',
      '此卡已免卡价。实际用了 '+r.gasUsed+' Gas，单价 '+r.effectiveGasPriceGwei+' Gwei。实付含 Keeper 预付和实际网络费。每笔费用可能不同。')
  }else{
    label('mathCost','Value plus gas limit × price cap. This calculation checks neither eligibility nor execution. Check a fresh wallet preview before deciding.',
      '附带金额加上 Gas 上限乘以单价上限。这里只计算费用，无法确认资格或交易能否成功。请核对钱包最新预览。')
  }
  costs(rows)
}
const section=$('budget')
function jump(){
  if(location.hash==='#budget'){
    section.open=true
    section.scrollIntoView({block:'start'})
  }
}
window.addEventListener('hashchange',jump)
function clearBudget(){
  $('budgetBNB').value=''
  fill(null)
}
window.addEventListener('pagehide',clearBudget)
$('budgetBNB').addEventListener('input',render)
for(const x of fields)x.addEventListener('input',render)
$('manualCost').onclick=()=>{
  if(!manual)fill(null)
  fields[0].focus()
}
$('resetBudget').onclick=()=>{clearBudget();fields[0].focus()}
$('bloomCost').onclick=()=>fill(examples[0])
$('leafCost').onclick=()=>fill(examples[1])
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
async function load(){
  if(state||!section.open)return
  state='loading'
  try{
    const resp=await fetch('./replay.json',{cache:'no-cache',credentials:'omit',mode:'same-origin',redirect:'error'})
    if(!resp.ok)throw new Error()
    const data=await resp.json()
    examples=['Bloom','Leaf'].map(pos=>{
      const card=data.cards.find(c=>c.position===pos)
      if(!/^0x[a-f0-9]{64}$/.test(card.request))throw new Error()
      const tx=data.receipts.samples.find(row=>row.tokenId===String(card.id))
      return {card,keeper:data.keeperPrepaymentBNB,r:settledBudget(card,tx)}
    })
    state='ready'
    if(!manual)return fill(examples[1])
  }catch{state='failed';if(!manual)fill(null)}
  render()
}
fields.forEach(x=>x.readOnly=true)
section.addEventListener('toggle',load)
render()
jump()
load()
