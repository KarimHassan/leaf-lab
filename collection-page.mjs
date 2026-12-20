import {picture} from './pack-art.mjs'
import {positions,grades,start,end} from './album.mjs'
import {$,say,t,title,language,stamp,bindLanguage,snapshot} from './album-shared.mjs'
let board=null,failure=false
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
  say('mast',t('CARD RECORD','集卡记录'))
  say('chain',t('BNB CHAIN · ','币安智能链 · ')+stamp(start)+' – '+stamp(end))
  say('desc',t('This archive covers the first card settled in each position during the dates above. New draws cost BNB and cannot change the archive.','这里仅记录上述时段内每个部位最早结算的卡。新抽卡需要 BNB，不会改变本期记录。'))
  say('real',t('What a draw costs','抽一张要准备多少钱？'))
  say('fees',t('An eligible first Standard draw waives one card price. You need a slot or credit. Have enough BNB for the full amount shown up front, including the Keeper reserve and any additional cards, plus network gas. Unused funds return on success. Accepted draws are random and nonrefundable.','符合条件的首次 Standard 抽卡免一张卡价，需有额度或额外次数。准备的 BNB 要够付完整预付款（含 Keeper 预留和其余卡价）及网络 Gas。请求成功时退回未用附款。随机抽卡一经受理不可退款。'))
  say('cost',t('Preview BNB costs ↗','免连钱包预览 BNB 费用 ↗'))
  say('play',t('Open a free practice pack','免费开一包练习卡'))
  say('questions',t('What counts in this record?','怎样计入集卡记录？'))
  say('rules',t('Album slots come from finalized Minted events by settlement time during the period shown above, excluding the end time. Older requests settled within it can count. Duplicates, transfers and upgrades add no slots. Mixed qualities are welcome here. Real fusion needs all eight positions of one quality in the same wallet.','按以上时段内（不含结束时刻）最终确认的 Minted 结算事件入册，以结算时间为准，较早发起的请求也可能入册。重复部位、转账和进阶不增加格数。展示册可混合品质，正式融合要同一钱包集齐同品质的八个部位。'))
  say('policy',t('We publish a manually checked record of card numbers, without wallet addresses. The numbers are traceable on-chain.','我们人工核对并公开卡号，不展示钱包地址。卡号可在链上查询。'))
  for(const [id,en,cn]of [['data','Record format','记录格式'],['raw','Snapshot','快照'],['check','Source code','核对代码'],['home','Celery home ↗','Celery 官网 ↗'],['six','Score a card','给卡打分'],['agent','Agent guide ↗','Agent 指南 ↗']])say(id,t(en,cn))
  $('play').href='pack.html?lang='+language
  $('six').href='six.html?lang='+language+'#lookup'
  ledger()
}
bindLanguage(render)
try{board=await snapshot()}catch{failure=true}
ledger()
