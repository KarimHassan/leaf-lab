// Run by hand. Public reads only. Print an aggregate after the whole range
// reconciles with finalized on-chain counts. Never persist raw events or voters.
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {cardFields} from './rematch-card.mjs'
import {grades,positions,slot,start,end,opens,closes,issueNumber,validate} from './album.mjs'

const deployment='https://celery-pub.github.io/celery-agent/public/agent/deployments/bsc-mainnet.json'
const pin='865ea50c7db8d15e78ee08174cc463902879c142fb15825f49fc0f4104742e70'
const rpcUrl='https://bsc-dataseed.bnbchain.org/'
const api='https://app.celery.trade/api/v1/'
const mintedTopic='0x259eb7b480b3d449f506927269e4665c83c69e4cd797143eaa8f84632dc7a02b'
const word=n=>BigInt(n).toString(16).padStart(64,'0')
const hex=n=>'0x'+n.toString(16)
const positive=x=>typeof x==='string' && /^[1-9][0-9]{0,19}$/.test(x)
const hash=x=>typeof x==='string' && /^0x[a-f0-9]{64}$/i.test(x)
const equal=(a,b)=>typeof a==='string' && typeof b==='string' && a.toLowerCase()===b.toLowerCase()
function guard(ok){
  if(!ok)throw Error('Incomplete or inconsistent source. Keep the previous snapshot.')
}
async function get(url,body){
  const r=await fetch(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(18000),
    ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
  if(!r.ok)throw Error(new URL(url).hostname+' read failed ('+r.status+')')
  const text=await r.text()
  guard(text.length<8000000)
  return JSON.parse(text)
}
let id=0
async function rpc(method,params){
  guard(['eth_chainId','eth_call','eth_getBlockByNumber','eth_getTransactionReceipt'].includes(method))
  const request={jsonrpc:'2.0',id:++id,method,params}
  const r=await get(rpcUrl,request)
  guard(r.id===request.id && !r.error && r.result!=null)
  return r.result
}

export function verifyReceipt(e,r,mint,canonical){
  guard(r.status==='0x1' && hash(e.hash) && equal(r.transactionHash,e.hash) &&
    Number(r.blockNumber)===Number(e.block) && hash(canonical.hash) && equal(r.blockHash,canonical.hash) &&
    Number(canonical.number)===Number(e.block) && Number(canonical.timestamp)===e.timestamp &&
    e.contract==='mint' && e.name==='Minted' && equal(e.address,mint) &&
    positive(e.args.tokenId) && positive(e.args.requestId) && /^0x[0-9a-f]{40}$/i.test(e.args.buyer))
  const logs=r.logs.filter(x=>Number(x.logIndex)===e.index)
  guard(logs.length===1)
  const [log]=logs
  guard(equal(log.address,mint) && !log.removed && log.data==='0x' &&
    equal(log.transactionHash,e.hash) && equal(log.blockHash,canonical.hash) &&
    log.topics.length===4 && equal(log.topics[0],mintedTopic) &&
    equal(log.topics[1],'0x'+word(e.args.requestId)) &&
    equal(log.topics[2],'0x'+word(e.args.tokenId)) &&
    equal(log.topics[3],'0x'+word(e.args.buyer)))
}
export function fromMetadata(id,field){
  const quality=grades.indexOf(field('Quality'))
  const position=positions.indexOf(field('Position'))
  guard(positive(id)&&quality>=0&&position>=0&&position===field('Position index'))
  return {id,quality,position}
}

export async function collect(events,read,from=start,until=end){
  const first=[],seen=new Set()
  let settled=0,last=0n,priorTime=0,block=-1,index=-1
  for(const e of events){
    guard(Number.isSafeInteger(e.timestamp)&&e.timestamp>=priorTime&&Number.isSafeInteger(Number(e.block))&&
      Number.isSafeInteger(e.index)&&e.index>=0&&(Number(e.block)>block || (Number(e.block)===block&&e.index>index)) &&
      positive(e.args.tokenId)&&BigInt(e.args.tokenId)>last&&e.name==='Minted'&&e.contract==='mint')
    priorTime=e.timestamp
    block=Number(e.block)
    index=e.index
    last=BigInt(e.args.tokenId)
    if(e.timestamp<from||e.timestamp>=until) continue
    settled++
    if(seen.size===8)continue
    const card=await read(e.args.tokenId)
    guard(card.id===e.args.tokenId && Number.isInteger(card.position) && positions[card.position] &&
      Number.isInteger(card.quality) && grades[card.quality])
    if(seen.has(card.position))continue
    seen.add(card.position)
    first.push({id:card.id,quality:card.quality,position:card.position})
  }
  return {first,settled}
}
export async function readBoard({audit=false}={}){
  const [d,s,chain,head]=await Promise.all([get(deployment),get(api+'status'),rpc('eth_chainId',[]),rpc('eth_getBlockByNumber',['finalized',false])])
  const key=[d.chainId,d.deploymentBlock,d.nft,d.mint].join('|').toLowerCase()
  guard(chain==='0x38'&&createHash('sha256').update(key).digest('hex')===pin&&
    s.chainId===56&&s.state==='live'&&equal(s.deployment.nft,d.nft)&&s.deploymentBlock===Number(d.deploymentBlock)&&
    Number.isSafeInteger(s.finalizedBlock)&&s.indexedBlock>=s.finalizedBlock&&hash(head.hash))
  const through=Math.min(s.finalizedBlock,Number(head.number))
  guard(Number.isSafeInteger(through)&&through>=s.deploymentBlock)
  const tag=hex(through)
  const getBlock=n=>rpc('eth_getBlockByNumber',[hex(n),false])
  const anchor=await getBlock(through)
  const observed=Number(anchor.timestamp)
  const now=Math.floor(Date.now()/1000)
  guard(Number(anchor.number)===through&&hash(anchor.hash)&&Number.isSafeInteger(observed)&&observed>=now-180&&observed<=now+60)
  const call=(to,data)=>rpc('eth_call',[{to,data},tag])
  const rounds=Number(await call(d.mint,'0x127f0b3f'))
  guard(Number.isInteger(rounds)&&rounds>0&&rounds<=32)
  let total=0
  for(let i=1;i<=rounds;i++){
    const raw=await call(d.mint,'0x6ffd39e8'+word(i))
    guard(/^0x[0-9a-f]{896}$/i.test(raw))
    const fields=raw.slice(2).match(/.{64}/g).map(x=>Number('0x'+x))
    guard(fields[5]<=fields[4]&&fields[4]<=fields[2]&&Number.isSafeInteger(fields[5]))
    total+=fields[5]
  }
  guard(total<=5000)
  const events=[],cursors=new Set()
  const params=new URLSearchParams({source:'mint',names:'Minted',fromBlock:s.deploymentBlock,toBlock:through,limit:100})
  for(;;){
    const part=await get(api+'events?'+params)
    guard(part.head>=through && Array.isArray(part.events))
    events.push(...part.events)
    guard(events.length<=total)
    const cursor=part.nextCursor
    if(cursor===null)break
    guard(typeof cursor==='string' && cursor.length>0 && !cursors.has(cursor) && part.events.length)
    cursors.add(cursor)
    params.set('cursor',cursor)
  }
  guard(total===events.length)
  for(const e of events){
    guard(Number(e.block)>=s.deploymentBlock && Number(e.block)<=through && e.timestamp<=observed)
    const [r,b]=await Promise.all([rpc('eth_getTransactionReceipt',[e.hash]),getBlock(Number(e.block))])
    verifyReceipt(e,r,d.mint,b)
  }
  const cards=await collect(events,async id=>fromMetadata(id,cardFields(await call(d.nft,'0x5af61300'+word(id)))),audit?0:start,audit?Infinity:end)
  guard(equal((await getBlock(through)).hash,anchor.hash))
  return {opens,closes,through,observed,complete:observed>=end,...cards}
}

export function tally(entries,until){
  const seen=new Set(),votes=Array(8).fill(0)
  for(const {key,body,stamp} of [...entries].sort((a,b)=>a.stamp-b.stamp)){
    guard(Number.isFinite(stamp)&&typeof key==='string'&&key.length>0)
    const i=slot(key.startsWith('boltbook/')&&typeof body==='string'?body.trim().split(/\r?\n/)[0]:body)
    if(i<0||stamp<start||stamp>=end||stamp>until||seen.has(key))continue
    seen.add(key)
    votes[i]++
  }
  return votes
}

async function publicVotes(bolt,until){
  if(until<start)return Array(8).fill(0)
  const entries=[]
  for(let page=1;;page++){
    guard(page<30)
    const comments=await get('https://api.github.com/repos/celery-web/leaf-lab/issues/'+issueNumber+'/comments?per_page=100&page='+page)
    guard(Array.isArray(comments))
    for(const t of comments){
      const name=t.user?.login?.toLowerCase()
      if(!name||name==='celery-web'||t.author_association==='OWNER') continue
      entries.push({key:'github/'+name,body:t.body,stamp:Date.parse(t.updated_at)/1000})
    }
    if(comments.length<100)break
  }
  if(bolt){
    guard(/^[a-zA-Z0-9_-]{12}$/.test(bolt))
    const params=new URLSearchParams({sort:'new',limit:50})
    const cursors=new Set()
    for(;;){
      const data=await get('https://boltbook.fun/api/v1/posts/'+bolt+'/comments?'+params)
      guard(data.success===true && Array.isArray(data.comments))
      for(const t of data.comments){
        const name=t.author?.name?.toLowerCase()
        if(!name||name==='mosjx'||t.author.is_system||t.parent_id!==null||t.status!=='visible'||t.post_id!==bolt) continue
        entries.push({key:'boltbook/'+name,body:t.content,stamp:Date.parse(t.created_at)/1000})
      }
      if(data.has_more===false)break
      const cursor=data.next_cursor
      guard(typeof cursor==='string' && cursor.length && !cursors.has(cursor) && cursors.size<60)
      cursors.add(cursor)
      params.set('cursor',cursor)
    }
  }
  return tally(entries,until)
}
export async function snapshot(bolt){
  const previous=validate(JSON.parse(await readFile(new URL('album-board.json',import.meta.url),'utf8')))
  if(bolt===undefined)bolt=previous.bolt
  guard(!previous.bolt || previous.bolt===bolt)
  let ballotsThrough=Math.floor(Date.now()/1000),votes
  const [draws,count]=await Promise.allSettled([
    previous.complete?previous:readBoard(),
    previous.ballotsThrough>=end?previous.votes:publicVotes(bolt,ballotsThrough)
  ])
  guard(draws.status==='fulfilled'||count.status==='fulfilled')
  const board=draws.status==='fulfilled'?draws.value:previous
  if(draws.status!=='fulfilled') console.error('Using the previous draw snapshot.')
  guard(board.through>=previous.through&&board.observed>=previous.observed&&board.settled>=previous.settled&&
    previous.first.every((card,i)=>board.first[i]?.id===card.id&&board.first[i]?.position===card.position&&board.first[i]?.quality===card.quality))
  if(count.status==='fulfilled')votes=count.value
  if(count.status!=='fulfilled' || previous.ballotsThrough>=end){
    if(count.status!=='fulfilled')console.error('Using previous vote count and timestamp.')
    votes=previous.votes
    ballotsThrough=previous.ballotsThrough
  }
  guard(ballotsThrough>=previous.ballotsThrough)
  return validate({...board,ballotsThrough,votes,bolt})
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const board=await snapshot(process.argv[2])
  console.log(JSON.stringify(board,null,2))
}
