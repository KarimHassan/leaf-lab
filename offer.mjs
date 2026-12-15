// No dependencies. The page and Node example share this read-only code.
const deployment = 'https://celery-pub.github.io/celery-agent/public/agent/deployments/bsc-mainnet.json'
const fingerprint = '83b8747c02dc2637313a63b2a522e17578810b352659475d8233e029d3666536'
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
export function kind(status,streak){
  const [,,,eligible,,automaticUsed,holder]=status
  check([eligible,automaticUsed,holder,streak].every(isBool))
  const source=holder?'holder':streak?'streak':automaticUsed?'none':'automatic'
  check((source!=='none')===Boolean(eligible))
  return source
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
  const {chainId,deploymentBlock,mint,tasks,settlementQueue:queue}=dep
  check(chainId===56 && [mint,tasks,queue].every(a=>addressPattern.test(a)),'deployment')
  const bits=new TextEncoder().encode([chainId,deploymentBlock,mint,tasks,queue].join('|').toLowerCase())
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
  const [status,[,streak],cost,[keeper]]=await Promise.all([
    read(tasks,'0x3d23ff9b',[buyer],7), // freeStandardStatus(address)
    read(tasks,'0x244e6367',[buyer],2), // streakStatus(address)
    read(mint,'0x8b6839f1',[buyer,1,1],10), // quoteMint(address,uint32,uint32)
    read(queue,'0xaee48253',[0x624194c7n<<224n,1,gas],1) // quoteSettlementFee(finishMint selector, 1, gas price)
  ])
  const again=await rpc('eth_getBlockByNumber',[head.number,false])
  check(again.hash===head.hash && again.number===head.number,'stale')
  const source=kind(status,streak)
  const [day,,usd,card,,,,,,credits]=cost
  check(day===ts/86400n && day===status[0] && credits<=1n && cost[8]===r[6])
  check((card===0n)===(source!=='none') && (usd===0n)===(card===0n))
  const reserve=card*102n/100n+keeper*3n
  return {
    example:buyer.toLowerCase()===example,chainId,block:Number(BigInt(head.number)),
    at:new Date(Number(ts)*1000).toISOString(),round:1,quantity:1,pack:'Standard',source,
    automaticUsed:Boolean(status[5]),extraCredits:Number(credits),gasPriceGwei:units(BigInt(gas),9),
    cardBNB:units(card),keeperBNB:units(keeper),subtotalBNB:units(card+keeper),
    defaultReservationBNB:units(reserve),networkGasBNB:null,keeperHealth:'unknown',
    note:'Network gas is extra. A read cannot guarantee execution or settlement. Recheck the live quote before deciding. Random draws cannot be cancelled or refunded once accepted.'
  }
}
