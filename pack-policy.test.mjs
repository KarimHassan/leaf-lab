import {test} from 'node:test'
import assert from 'node:assert/strict'
import {expectedPacks, byDeadline, options} from './pack-policy.mjs'
const near=(v, target)=>assert.ok(Math.abs(v-target)<1e-9, String(v))
test('empty album, one quality, independent packs only',()=>{
  near(byDeadline(10,true)[0][0],0.125360783714)
  near(byDeadline(14,true)[0][0],0.504495118459)
  assert.equal(byDeadline(7,true)[0][0],0)
  near(byDeadline(1,true)[7][0],1-0.925**3)
  near(byDeadline(2,true)[7][0],1-0.925**6)
})
test('six Gold plus four Bronze changes the preferred pick with the objective',()=>{
  const x=options(4,6,10)
  near(x.bronze.mean,8.883507950)
  near(x.gold.mean,8.660969415)
  near(x.bronze.probability,0.714094277)
  near(x.gold.probability,0.711402880)
  for(const h of [5,6,11,12]) {
    const o=options(4,6,h)
    assert.equal(o.bronze.probability>o.gold.probability,h===6||h===11)
  }
  const y=options(5,6,1)
  near(y.bronze.mean,7.117671871)
  near(y.gold.mean,7.596330034)
  near(y.bronze.probability,0)
  near(y.gold.probability,1-(79/80)**3)
})
test('every starting hand has monotone deadline chances and a finite mean',()=>{
  const E=expectedPacks()
  let last=byDeadline(0)
  for(let h=1;h<=25;h++){
    const a=byDeadline(h)
    for(let b=0;b<=8;b++)for(let g=0;g<=8;g++){
      assert(a[b][g]>=last[b][g] && a[b][g]<=1)
      assert(Number.isFinite(E[b][g]))
      if(b===8||g===8){assert.equal(E[b][g],0);assert.equal(a[b][g],1)}
    }
    last=a
  }
  for(const x of [NaN,Infinity,101,-2,0.1,'7'])assert.throws(()=>byDeadline(x))
  for(const x of [-1,8,'4',0.2])assert.throws(()=>options(x,5,7))
})
