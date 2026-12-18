// Read only a caller-selected public Celery card number. No wallet provider,
// token metadata URL, external image, owner, signature or transaction.
const deployment='https://celery-pub.github.io/celery-agent/public/agent/deployments/bsc-mainnet.json'
const fingerprint='73aa2d0fb924c262c6b4fc05c3795d503d93fc96e66998cb59a13c1e579aaee5'
const endpoint='https://bsc-dataseed.bnbchain.org/'
const check=(ok,reason='invalid')=>{if(!ok) throw new Error(reason)}
const validBlock=x=>typeof x==='string' && /^0x[0-9a-f]{1,14}$/i.test(x) && Number.isSafeInteger(Number(x))

export function decodeStats(raw){
  check(typeof raw==='string' && raw.length<=131202 && raw.length>=194 &&
    raw.length%64===2 && /^0x[0-9a-f]+$/i.test(raw) && Number('0x'+raw.slice(2,66))===32)
  const size=Number('0x'+raw.slice(66,130))
  check(size>0 && Math.ceil(size/32)*64+130===raw.length && /^0*$/.test(raw.slice(130+size*2)))
  const uri=raw.slice(130,130+size*2).replace(/../g,p=>String.fromCharCode(parseInt(p,16)))
  const prefix='data:application/json;base64,'
  check(uri.startsWith(prefix))
  const {attributes}=JSON.parse(atob(uri.slice(prefix.length)))
  check(Array.isArray(attributes))
  const stats=['ATK','DEF','SPD'].map(name=>{
    const fields=attributes.filter(a=>a?.trait_type===name)
    const value=fields[0]?.value
    check(fields.length===1 && Number.isInteger(value) && value>=0 && value<=65535)
    return value
  })
  check(stats.some(n=>n>0))
  return stats
}

export async function readCard(input,io=fetch){
  check(typeof input==='string' && /^[1-9][0-9]{0,19}$/.test(input),'id')
  const signal=AbortSignal.timeout(15000)
  async function json(url,params={}){
    const r=await io(url,{signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',...params})
    check(r.ok)
    const text=await r.text()
    check(text.length<=262144)
    return JSON.parse(text)
  }
  let sequence=0
  async function rpc(method,params=[]){
    const id=++sequence
    const r=await json(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',method,id,params})})
    check(r.id===id && !r.error && r.result!=null)
    return r.result
  }
  const {chainId,deploymentBlock,nft}=await json(deployment)
  const bytes=new TextEncoder().encode([chainId,deploymentBlock,nft].join('|').toLowerCase())
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  check(chainId===56 && typeof nft==='string' && /^0x[0-9a-f]{40}$/i.test(nft) &&
    Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')===fingerprint)
  const [chain,head]=await Promise.all([rpc('eth_chainId'),rpc('eth_getBlockByNumber',['finalized',false])])
  const now=Math.floor(Date.now()/1000)
  check(chain==='0x38' && validBlock(head.number) && /^0x[a-f0-9]{64}$/i.test(head.hash) &&
    validBlock(head.timestamp) && Number(head.timestamp)>now-180 && Number(head.timestamp)<=now+60 &&
    Number(head.number)>=Number(deploymentBlock))
  // previewURI(uint256) also works for archived cards.
  const data='0x5af61300'+BigInt(input).toString(16).padStart(64,'0')
  const stats=decodeStats(await rpc('eth_call',[{to:nft,data},head.number]))
  return {id:input,block:Number(head.number),stats}
}
