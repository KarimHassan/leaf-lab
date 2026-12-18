import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sum,minimum,score,adjust,readStart,shortfall} from './rematch.mjs'
import {decodeStats,readCard,decodeRival,readRival,readLatestCard} from './rematch-card.mjs'
import {leaf,bloom} from './duel.mjs'

test('chat and browser share both public snapshots and an optional gameplay link',()=>{
  const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
  const puzzle=read('rematch.json')
  const cases=read('replay.json').cards
  assert.deepEqual(puzzle.choices,read('duel.json').snapshots)
  assert.equal(puzzle.fromCard,puzzle.game+'#lookup')
  assert.equal(read('duel.json').fromCard,puzzle.fromCard)
  assert.deepEqual(puzzle.order,['ATK','DEF','SPD'])
  assert.deepEqual(puzzle.choices.map(c=>c.stats),cases.map(card=>puzzle.order.map(k=>card[k])))
  assert.deepEqual(puzzle.choices.map(c=>c.stats),[bloom,leaf])
  assert.equal(puzzle.liveGame.preview,'https://app.celery.trade/draw#lifetime-reward')
})

const options=[
  [bloom,208,[[250,327,595],[459,118,595]]],
  [leaf,172,[[78,327,595]]],
  [[251,326,595],1,[[250,327,595]]],
  [[0,325,598],3,[[1,327,595]]],
  [[1,327,595],0,[[1,327,595]]]
]
test('offline chat hosts see the same fixed rivals, start fragment and scoring thresholds',()=>{
  const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
  const guide=read('skills/celery-leaf-lab/SKILL.md')
  const chat=guide.split('## Beat both cards')[1].split('\n## ')[0]
  const puzzle=JSON.parse(read('rematch.json'))
  const rivals=[...chat.matchAll(/^\| (Silver Bloom|Bronze Leaf) \| (\d+) \| (\d+) \| (\d+) \|$/gm)]
  assert.deepEqual(rivals.map(m=>[m[1],m.slice(2).map(Number)]),puzzle.choices.map(c=>[c.card,c.stats]))
  assert.ok(chat.includes(puzzle.game))
  assert.ok(guide.includes(puzzle.liveGame.preview))
  assert.deepEqual(readStart(chat.match(/#start=[\d-]+/)[0]),[251,326,595])
  const targets=[...chat.matchAll(/`(\d+)\/(\d+)\/(\d+)`/g)].map(m=>m.slice(1).map(Number))
  assert.equal(targets.length,2)
  assert.equal(Math.min(...targets.map(sum)),Number(chat.match(/needs (\d+) points/)[1]))
  for(const start of [...options.map(x=>x[0]),[0,0,922],[0,922,1],[1,326,596],[460,0,595],[65535,65535,0]]){
    const costs=targets.filter(t=>sum(t)<=sum(start)).map(t=>sum(t.map((v,i)=>Math.max(0,v-start[i]))))
    assert.equal(Math.min(...costs),minimum(start))
  }
})
for(const [opening,expected,solutions] of options){
  test('all legal splits from '+opening.join('/'),()=>{
    const total=sum(opening)
    let best=Infinity,found=[]
    for(let a=1;a<total-1;a++)for(let d=1;d<total-a;d++){
      const s=total-a-d
      if(s<=594 || (a<=458 && d<=326) || (a<=250 && d<=156)) continue
      const moved=(Math.abs(a-opening[0])+Math.abs(d-opening[1])+Math.abs(s-opening[2]))/2
      if(moved<best) {best=moved;found=[]}
      if(moved===best) found.push([a,d,s])
    }
    assert.equal(best,expected)
    assert.equal(minimum(opening),best)
    assert.deepEqual(found,solutions)
    for(const combo of found) assert.deepEqual(score(opening,combo),{wins:[true,true],moved:expected,optimal:true})
  })
}
test('a surplus cannot buy an illegal split or win on a tie',()=>{
  assert.equal(score(leaf,[250,327,595]),null)
  assert.equal(score(leaf,[0,405,595]),null)
  assert.equal(score(leaf,[78.5,326.5,595]),null)
  assert.equal(score([65535,65535,65535],[65536,65535,65534]),null)
  assert.deepEqual(score(leaf,[79,326,595]).wins,[true,false])
  assert.deepEqual(score(leaf,[79,327,594]).wins,[false,true])
  assert.deepEqual(score(leaf,[77,327,596]),{wins:[true,true],moved:173,optimal:false})
  assert.equal(shortfall([200,300,422]),1)
  assert.equal(minimum([200,300,422]),Infinity)
  assert.equal(minimum([65123,65123,65123]),0)
})
test('fragment parses only unsigned triples with a positive total',()=>{
  for(const value of ['','0-0-0','1-2','1-01-2','1-1-65536','1-2-3-4','1-2-3%20','<img>-1-2','1.2-3-4'])
    assert.equal(readStart('#start='+value),null)
  assert.equal(readStart('#pair=100-800-2'),null)
  assert.deepEqual(readStart('#start=0-1-65535'),[0,1,65535])
})
test('input stays in bounds, preserves the budget and leaves the original intact',()=>{
  assert.deepEqual(adjust(bloom,2,595,0),[251,326,595])
  assert.deepEqual(adjust([251,326,595],1,327,0),[250,327,595])
  assert.deepEqual(adjust(bloom,0,459,1),[459,325,388])
  assert.deepEqual(adjust([459,325,388],2,595,1),[459,118,595])
  assert.deepEqual(adjust(bloom,2,1171,0),[1,1,1170])
  assert.equal(adjust(bloom,1,345,1),null)
  for(const start of [leaf,bloom,[0,0,1000],[65535,65535,0],[65535,65535,65535]]){
    for(const i of [0,1,2])for(const v of [-50,0,1,150,65535,66000]){
      const next=adjust(start,i,v,(i+1)%3)
      assert.equal(sum(start),sum(next))
      assert.ok(next.every(x=>x>=1 && x<=65535))
    }
  }
})

const attrs=['ATK','DEF','SPD'].map((trait_type,i)=>({trait_type,value:leaf[i]}))
function encode(attributes,kind='data:application/json;base64,'){
  const uri=kind+Buffer.from(JSON.stringify({attributes})).toString('base64')
  return '0x'+'20'.padStart(64,'0')+uri.length.toString(16).padStart(64,'0')+
    Buffer.from(uri).toString('hex').padEnd(Math.ceil(uri.length/32)*64,'0')
}
test('card reader accepts just three distinct numeric attributes in an ABI string',()=>{
  assert.deepEqual(decodeStats(encode(attrs.toReversed())),leaf)
  for(const bad of ['0x','0x42',encode(attrs).slice(0,-2),encode(attrs,'https://example.com/'),
    encode(attrs.concat(attrs[0])),encode(attrs.slice(1)),encode(attrs.map(a=>({...a,value:65536}))),
    encode(attrs.map(a=>({...a,value:'23'}))),encode(attrs.map(a=>({...a,value:0})))])
    assert.throws(()=>decodeStats(bad))
})
test('read fails before network access with invalid IDs, before RPC with invalid deployment',async()=>{
  let calls=0
  const fetcher=async()=>{calls++;return new Response('{}')}
  for(const id of ['0','2e4','01','-2','0x01','123456789012345678901','https://foo','']) await assert.rejects(()=>readCard(id,fetcher))
  assert.equal(calls,0)
  await assert.rejects(()=>readCard('3',fetcher))
  assert.equal(calls,1)
})

const leafAttributes=[
  ...attrs,
  {trait_type:'Quality',value:'Bronze'},
  {trait_type:'Position',value:'Leaf'},
  {trait_type:'Position index',value:2},
  {trait_type:'Set tier',value:1},
  {trait_type:'State',value:'Available'}
]
function face(changes={}){
  return encode(leafAttributes.map(a=>({...a,value:changes[a.trait_type]??a.value})))
}

test('rival art and archival status come only from recognized, unambiguous fields',()=>{
  const target={stats:leaf,quality:0,position:2,tier:1,archived:false,pending:false}
  assert.deepEqual(decodeRival(face()),target)
  assert.deepEqual(decodeRival(face({State:'Consumed','Set tier':2})),{...target,archived:true,tier:2})
  assert.deepEqual(decodeRival(face({State:'Upgrade pending'})),{...target,pending:true})
  for(const changes of [{Quality:'? '},{'Position index':7},{'Set tier':0},{State:'<img>'},{SPD:0}])
    assert.throws(()=>decodeRival(face(changes)))
  assert.throws(()=>decodeRival(encode(leafAttributes.concat(leafAttributes[7]))))
})

test('latest ID and card use one finalized block, even when the prior card is gone',async t=>{
  // Use an imaginary deployment fixture. The real pin rejection is covered separately.
  const digest=Buffer.from('73aa2d0fb924c262c6b4fc05c3795d503d93fc96e66998cb59a13c1e579aaee5','hex')
  t.mock.method(crypto.subtle,'digest',async()=>new Uint8Array(digest).buffer)
  const nft='0x'+'1'.repeat(40)
  const data=[],rpcCalls=[]
  let last=2,stale=false
  async function fake(url,options){
    assert.equal(options.credentials,'omit')
    assert.equal(options.referrerPolicy,'no-referrer')
    assert.equal(options.redirect,'error')
    if(!options.method){
      assert.ok(url.endsWith('/deployments/bsc-mainnet.json'))
      return Response.json({chainId:56,deploymentBlock:9,nft})
    }
    assert.equal(options.method,'POST')
    assert.equal(url,'https://bsc-dataseed.bnbchain.org/')
    const {method,params,id}=JSON.parse(options.body)
    rpcCalls.push(method)
    let result
    if(method==='eth_chainId') result='0x38'
    else if(method==='eth_getBlockByNumber'){
      assert.deepEqual(params,['finalized',false])
      const time=Math.floor(Date.now()/1000)-(stale?600:0)
      result={number:'0x30',hash:'0x'+'a'.repeat(64),timestamp:'0x'+time.toString(16)}
    }else{
      assert.equal(method,'eth_call')
      const [call,block]=params
      assert.equal(block,'0x30')
      assert.deepEqual(Object.keys(call).sort(),['data','to'])
      assert.equal(call.to,nft)
      data.push(call.data)
      result=call.data==='0xf84ddf0b'?'0x'+last.toString(16).padStart(64,'0'):face()
    }
    return Response.json({result,id,jsonrpc:'2.0'})
  }
  const card=await readLatestCard(fake)
  assert.deepEqual(card,{id:'2',block:48,...decodeRival(face())})
  assert.deepEqual(rpcCalls,['eth_chainId','eth_getBlockByNumber','eth_call','eth_call'])
  assert.deepEqual(data.splice(0),['0xf84ddf0b','0x5af61300'+'2'.padStart(64,'0')])
  assert.deepEqual(await readRival('2',fake),card)
  assert.deepEqual(data.splice(0),['0x5af61300'+'2'.padStart(64,'0')])
  last=0
  await assert.rejects(readLatestCard(fake))
  assert.deepEqual(data.splice(0),['0xf84ddf0b'])
  stale=true
  await assert.rejects(readLatestCard(fake))
  assert.deepEqual(data,[])
})
