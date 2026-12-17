import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {budget,settledBudget} from './request-cost.mjs'
import {compareCosts} from './webmcp.mjs'

const data=JSON.parse(readFileSync(new URL('replay.json',import.meta.url)))
const tx=data.receipts.samples[0],card=data.cards[0]
test('match request caps and actual fees by token ID, independently of input order',()=>{
  data.receipts.samples.reverse()
  const [a,b]=compareCosts(data).cards
  assert.equal(a.maxRequestBNB,'0.00017851585')
  assert.equal(a.unusedGasBudgetBNB,'0.00000843065')
  assert.equal(b.maxRequestBNB,'0.00017513345')
  assert.equal(b.unusedGasBudgetBNB,'0.00000789325')
  assert.equal(b.totalCostBNB,'0.0000724402')
  assert.equal(b.maxFeePerGasGwei,'0.05')
})
test('waived examples match the retained Keeper amount',()=>{
  assert.equal(settledBudget(card,tx,data.keeperPrepaymentBNB).maxRequestBNB,'0.00017851585')
  assert.throws(()=>settledBudget(card,tx,'0.0001422'),/keeper/)
})
test('exact decimals and a lower actual price',()=>{
  assert.deepEqual(budget('0.000000000000000001','21000','0.000000001'),{
    maxNetworkGasBNB:'0.000000000000021',maxRequestBNB:'0.000000000000021001'})
  const u=settledBudget(card,{...tx,maxFeePerGasWei:'100000000'})
  assert.equal(u.maxRequestBNB,'0.0002148317')
  assert.equal(u.unusedGasBudgetBNB,'0.0000447465')
})
test('reject invalid fields, missing estimates and inconsistent receipts',()=>{
  for(const v of ['',' ','1e4','-1','1,2','0','1.0000000000000000001','0x111',1,undefined]){
    assert.throws(()=>budget(v,'500000','1'))
    assert.throws(()=>budget('1','500000',v))
  }
  for(const gas of ['21000.5','-1','0','123','2e5'])assert.throws(()=>budget('1',gas,'1'))
  assert.throws(()=>budget('1','23000','0.0000000001'))
  for(const override of [{gasLimit:'100000'},{maxFeePerGasWei:'10'},{gasUsed:'1'},{tokenId:'2'}])
    assert.throws(()=>settledBudget(card,{...tx,...override}))
  assert.throws(()=>settledBudget({...card,totalCostBNB:'0'},tx))
})
