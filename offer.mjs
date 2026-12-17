// No dependencies. The page and Node example share this read-only code.
const deployment = 'https://celery-pub.github.io/celery-agent/public/agent/deployments/bsc-mainnet.json'
const fingerprint = '6bdf358665a38deca0d08ea7b7ca535b8f496f72e6cb2281e4139739e062e805'
const endpoint = 'https://bsc-dataseed.bnbchain.org/'
const example = '0x' + '1'.padStart(40,'0')
const addressPattern = /^0x[0-9a-fA-F]{40}$/
const hex = /^0x[0-9a-fA-F]+$/
const check = (ok,reason='unknown')=>{if(!ok) throw new Error(reason)}
const word = value=>BigInt(value).toString(16).padStart(64,'0')
const isBool = value=>value===0n || value===1n

export function units(amount,scale=18){
  const text=amount.toString().padStart(scale+1,'0')
  return (text.slice(0,-scale)+'.'+text.slice(-scale)).replace(/\.?0+$/,'')
}
// Funds needed up front and the quoted cost both exclude the wallet's separate gas charge.
export function oneCardFunds(card,keeper){
  check(typeof card==='bigint' && card>=0n && typeof keeper==='bigint' && keeper>0n)
  const quote=card+keeper
  const reserve=card*102n/100n+keeper*3n
  return {subtotalBNB:units(quote),defaultReservationBNB:units(reserve),
    unusedAtQuoteBNB:units(reserve-quote),networkGasBNB:null}
}
// Global round supply and task 40 claims have distinct denominators.
// Governance can lower a cap below the number of claims already made.
export function limits(round,status){
  const [,,supply,,reserved,settled]=round
  const [,claims,cap]=status
  check([supply,reserved,settled,claims,cap].every(x=>typeof x==='bigint' && x>=0n))
  check(settled<=reserved && reserved<=supply && cap<=65535n && claims<=65535n)
  return {standardCardsLeft:String(supply-reserved),standardSupply:String(supply),
    holderClaimsToday:Number(claims),holderDailyLimit:Number(cap),
    holderClaimsLeft:Number(cap>claims?cap-claims:0n)}
}
export function kind(status,streak,invite){
  check(typeof invite==='bigint' && invite>=0n && invite<2n**256n)
  const [,,,eligible,,automaticUsed,holder]=status
  check([eligible,automaticUsed,holder,streak].every(isBool))
  const source=holder?'holder':streak?'streak':invite?'invite':automaticUsed?'none':'automatic'
  check((source!=='none')===Boolean(eligible))
  return source
}
// Compare complete requests. A batch is priced by the contract and has its own Keeper fee.
export function comparePair(first,two,keeper,pairKeeper){
  const [day,,usd,card,,,,nonce,version,credits]=two
  check(day===first[0] && nonce===first[7] && version===first[8])
  check(credits>=first[9] && credits-first[9]<=1n && credits<=2n)
  check(usd>first[2] && card>first[3] && pairKeeper>=keeper && keeper>0n)
  return {
    quantity:2,extraCredits:Number(credits),cardBNB:units(card),keeperBNB:units(pairKeeper),
    subtotalBNB:units(card+pairKeeper),
    additionalCardBNB:units(card-first[3]),additionalKeeperBNB:units(pairKeeper-keeper),
    additionalBNBBeforeGas:units(card+pairKeeper-first[3]-keeper),
    networkGasBNB:null
  }
}
// getRound returns five quality weights in basis points, followed by the tier.
// Each quality has eight equally likely positions. Keep fractional bps exact.
export function oneBronzePositionPercent(round){
  const weights=round.slice(8,13)
  check(weights.length===5 && weights.every(w=>typeof w==='bigint' && w>=0n) &&
    weights.reduce((sum,w)=>sum+w,0n)===10000n && round[13]===0n,'round')
  return units(weights[0]*125n,5)
}

export async function inspect(publicAddress=''){
  const buyer=publicAddress.trim() || example
  check(addressPattern.test(buyer) && BigInt(buyer)!==0n,'address')
  const opts={cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit',redirect:'error'}
  const signal=AbortSignal.timeout(20000)
  async function json(url,config={}){
    const r=await fetch(url,{...opts,signal,...config})
    check(r.ok)
    return r.json()
  }
  let seq=0
  async function rpc(method,params=[]){
    const id=++seq
    const resp=await json(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',method,params,id})})
    check(resp.id===id && !resp.error && resp.result!=null)
    return resp.result
  }
  const dep=await json(deployment)
  const {chainId,deploymentBlock,mint,tasks,settlementQueue:queue,gateway}=dep
  check(chainId===56 && [mint,tasks,queue,gateway].every(a=>addressPattern.test(a)),'deployment')
  const bits=new TextEncoder().encode([chainId,deploymentBlock,mint,tasks,queue,gateway].join('|').toLowerCase())
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bits))
  check(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')===fingerprint,'deployment')
  const [chain,head,gas]=await Promise.all([rpc('eth_chainId'),rpc('eth_getBlockByNumber',['finalized',false]),rpc('eth_gasPrice')])
  check(BigInt(chain)===56n && hex.test(head.number) && /^0x[a-f0-9]{64}$/i.test(head.hash))
  const ts=BigInt(head.timestamp)
  const now=BigInt(Math.floor(Date.now()/1000))
  check(ts>now-180n && ts<=now+60n && BigInt(head.number)>=BigInt(deploymentBlock),'stale')
  check(hex.test(gas) && BigInt(gas)>0n)
  async function read(to,selector,args,count){
    const data=selector+args.map(word).join('')
    const raw=await rpc('eth_call',[{to,data},head.number])
    check(hex.test(raw) && raw.length===2+64*count)
    return raw.slice(2).match(/.{64}/g).map(v=>BigInt('0x'+v))
  }
  const [r,[taskRoute],[queueRoute],[mintPause],[queuePause],[retired],[taskPause]]=await Promise.all([
    read(mint,'0x6ffd39e8',[1],14), // getRound(uint32)
    read(mint,'0xc305a6d9',[],1),read(mint,'0xb41edef6',[],1), // tasks, settlementQueue
    ...[mint,queue].map(c=>read(c,'0x5c975abb',[],1)), // paused()
    read(queue,'0x2eb38ae0',[],1),read(tasks,'0x5c975abb',[],1)
  ])
  check(taskRoute===BigInt(tasks) && queueRoute===BigInt(queue),'deployment')
  check(r[13]===0n && r[7]===0n && r[0]<=ts && r[1]>ts && r[4]<r[2] && r[5]<=r[4] &&
    [mintPause,taskPause,queuePause,retired].every(n=>n===0n),'round')
  const settlement=n=>read(queue,'0xaee48253',[0x624194c7n<<224n,n,gas],1)
  // A final remaining slot can still be quoted even if the two-card call reverts.
  const [status,[,streak],[invite],cost,[keeper],[gatewayPaused],pair]=await Promise.all([
    read(tasks,'0x3d23ff9b',[buyer],7), // freeStandardStatus(address)
    read(tasks,'0x244e6367',[buyer],2), // streakStatus(address)
    read(tasks,'0x94b0e239',[buyer],1), // inviteFreeCredits(address), claimed balance only
    read(mint,'0x8b6839f1',[buyer,1,1],10), // quoteMint(address,uint32,uint32)
    settlement(1), read(gateway,'0x5c975abb',[],1),
    r[2]-r[4]>=2n ? Promise.all([read(mint,'0x8b6839f1',[buyer,1,2],10),settlement(2)])
      .catch(()=>null) : null
  ])
  const again=await rpc('eth_getBlockByNumber',[head.number,false])
  check(again.hash===head.hash && again.number===head.number,'stale')
  const source=kind(status,streak,invite)
  const [day,,usd,card,,,,,,credits]=cost
  check(day===ts/86400n && day===status[0] && credits<=1n && cost[8]===r[6])
  check((card===0n)===(source!=='none') && (usd===0n)===(card===0n))
  if(['holder','streak','invite'].includes(source))check(credits===0n)
  check(keeper>0n && isBool(gatewayPaused))
  check(!gatewayPaused || !card,'round')
  const twoCardBatch=pair && !gatewayPaused ? comparePair(cost,pair[0],keeper,pair[1][0]) : null
  return {
    example:buyer.toLowerCase()===example,chainId,block:Number(BigInt(head.number)),
    at:new Date(Number(ts)*1000).toISOString(),round:1,quantity:1,pack:'Standard',source,
    inviteFreeCredits:invite.toString(),automaticUsed:Boolean(status[5]),extraCredits:Number(credits),gasPriceGwei:units(BigInt(gas),9),
    ...oneCardFunds(card,keeper),oneBronzePositionPercent:oneBronzePositionPercent(r),
    cardBNB:units(card),keeperBNB:units(keeper),
    limits:limits(r,status),keeperHealth:'unknown',twoCardBatch,
    note:'Network gas is extra. A read cannot guarantee execution or settlement. Recheck the live quote before deciding. Random draws cannot be cancelled or refunded once accepted.'
  }
}
