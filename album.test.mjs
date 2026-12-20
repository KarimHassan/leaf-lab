import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {opens,closes,start,end,positions,zh,leaders,slot,phase,pickUrl,validate} from './album.mjs'
import {tally,collect,fromMetadata,verifyReceipt} from './album-check.mjs'
const here=name=>new URL(name,import.meta.url)
const fixture=()=>({opens,closes,through:321,observed:start+19,complete:false,settled:0,
  first:[],votes:Array(8).fill(0),ballotsThrough:start+10,bolt:null})
test('the checked-in album and task agree on times, positions, and card schema',async()=>{
  const published=JSON.parse(await readFile(here('album-board.json')))
  const task=JSON.parse(await readFile(here('album.json')))
  const record=JSON.parse(await readFile(here('collection.json')))
  assert.doesNotMatch(JSON.stringify(task),/celery\.trade|BNB|collection\.html|Keeper|\/draw/)
  assert.match(task.optionalVote,/design note/)
  if(published.ballotsThrough>=end){
    assert.equal(task.status,'closed')
    assert.doesNotMatch(task.optionalVote,/If you want to vote/)
    const html=await readFile(here('album.html'),'utf8')
    assert.doesNotMatch(html,/optionally vote|Help choose|How to vote/)
  }
  assert.deepEqual(record.positions,task.positions)
  assert.equal(record.opens,opens)
  assert.equal(record.closes,closes)
  assert.equal(record.states,task.states)
  assert.match(record.onchain,/slot or credit.*BNB.*Keeper.*gas.*nonrefundable/)
  assert.deepEqual(validate(published),published)
  assert.equal(task.opens,opens)
  assert.equal(task.closes,closes)
  assert.deepEqual(task.positions,positions)
  assert.equal(JSON.stringify(published).includes('0x'),false)
  assert.deepEqual(Object.keys(published).sort(),Object.keys(fixture()).sort())
})
test('recognizes only a single name and generates allowlisted picks',()=>{
  for(let i=0;i<8;i++){
    assert.equal(slot(positions[i].toUpperCase()+'\n'),i)
    assert.equal(slot('  '+zh[i]),i)
    const u=new URL(pickUrl(i,'zh'))
    assert.equal(u.pathname,'/leaf-lab/album.html')
    assert.equal(u.search,'?lang=zh')
    assert.equal(slot(u.hash.substring(6)),i)
  }
  for(const bad of [null,'#','Crown!','Root Stem','core?','https://example.test','<svg>',' '])assert.equal(slot(bad),-1)
  for(const bad of [8,-1,0.1,'1','length'])assert.throws(()=>pickUrl(bad,'en'))
})
test('window includes the opening second and excludes the closing one',()=>{
  assert.deepEqual([start-1,start,end-1,end].map(phase),['before','open','open','closed'])
})
test('first eligible reply per account with no cross-site identity matching',()=>{
  const entries=[
    ['gh/a','Seed',start+50],['gh/a','Leaf',start],['gh/a','Root',start-1],
    ['bb/a','Root',start+10],['bb/b','a link',start],['bb/b','种子',end-1],['bb/c','Bloom',end]
  ].map(([key,body,stamp])=>({key,body,stamp}))
  assert.deepEqual(tally(entries,start+1),[0,0,1,0,0,0,0,0])
  assert.deepEqual(tally(entries,end+100),[1,0,1,0,1,0,0,0])
  assert.deepEqual(leaders(tally(entries,end+100)),[0,2,4])
  assert.deepEqual(leaders(Array(8).fill(0)),[])
})
test('no future result, duplicate, invalid thread, invalid vote or identity-bearing card',()=>{
  const card={id:'19',position:2,quality:1}
  const ok={...fixture(),settled:1,first:[card]}
  validate(ok)
  for(const patch of [
    {settled:0},{complete:true},{observed:start-1},{votes:[2]},{votes:Array(8).fill(-1)},
    {votes:Array(8).fill(1),ballotsThrough:start-1},{bolt:'javascript:bad'},
    {first:[{...card,owner:'secret'}]},{first:[{...card,position:-1}]},
    {first:[{...card,quality:5}]},{first:[card,{...card,id:'22'}],settled:2}
  ])assert.throws(()=>validate({...ok,...patch}))
})
const event=(id,at)=>({block:'11',index:id,contract:'mint',name:'Minted',timestamp:at,
  args:{tokenId:String(id),buyer:'discard',requestId:'1'}})
const load=id=>({id,quality:0,position:Number(id)%2,buyer:'private'})
test('settlement time, first per position and no wallet values',async()=>{
  const data=await collect([event(1,start-1),event(2,start),event(4,start),event(5,end-1),event(6,end)],load)
  assert.deepEqual(data,{first:[{id:'2',quality:0,position:0},{id:'5',quality:0,position:1}],settled:3})
})
test('misordered, duplicate, upgrade or undecodable logs cannot partially populate the board',async()=>{
  const first=event(1,start)
  for(const batch of [[first,first],[event(2,start),first],[event(1,start+1),event(2,start)],
    [first,{...event(2,start),name:'TraitsMinted'}],[{...first,contract:'upgrade'}]])await assert.rejects(collect(batch,load))
  await assert.rejects(collect([first],()=>({id:'7',quality:1,position:1})))
})
test('metadata is cross-checked without requiring battle stats or ownership',()=>{
  const fields={Quality:'Gold',Position:'Stem','Position index':1}
  assert.deepEqual(fromMetadata('8',k=>fields[k]),{quality:2,position:1,id:'8'})
  assert.throws(()=>fromMetadata('8',k=>({...fields,Position:'Bloom'})[k]))
})
test('receipt must match the canonical block, event, transaction, issuer, request and token',()=>{
  const mint='0x'+'1'.repeat(40),buyer='0x'+'2'.repeat(40),hash='0x'+'3'.repeat(64),blockHash='0x'+'4'.repeat(64)
  const e={...event(9,start),hash,address:mint,args:{buyer,tokenId:'9',requestId:'1'}}
  const canon={hash:blockHash,number:'0xb',timestamp:'0x'+start.toString(16)}
  const sig='0x259eb7b480b3d449f506927269e4665c83c69e4cd797143eaa8f84632dc7a02b'
  const word=x=>'0x'+BigInt(x).toString(16).padStart(64,'0')
  const log={logIndex:'0x9',address:mint,blockHash,transactionHash:hash,data:'0x',topics:[sig,word(1),word(9),word(buyer)]}
  const r={blockHash,transactionHash:hash,status:'0x1',blockNumber:'0xb',logs:[log]}
  verifyReceipt(e,r,mint,canon)
  for(const patch of [{status:'0x0'},{transactionHash:blockHash},{blockHash:hash},{logs:[]},{logs:[log,log]},
    {logs:[{...log,removed:true}]},{logs:[{...log,address:buyer}]},{logs:[{...log,topics:[sig,word(1),word(8),word(buyer)]}]}]){
    assert.throws(()=>verifyReceipt(e,{...r,...patch},mint,canon))
  }
  assert.throws(()=>verifyReceipt(e,r,mint,{...canon,timestamp:start+1}))
})

test('only design notes on a second line in the Boltbook thread are optional',()=>{
  const rows=[['boltbook/a','Root\nWhy that silhouette?'],['github/b','Leaf\nBloom'],['boltbook/c','Stem or Crown?']]
  assert.deepEqual(tally(rows.map(([key,body])=>({key,body,stamp:start+1})),end),[1,0,0,0,0,0,0,0])
})
