import {test} from 'node:test'
import assert from 'node:assert/strict'
import {raceScore} from './pack.mjs'
import {run,compare} from './coach.mjs'

test('all 42 calls start fresh and force one pick on the requested turn',()=>{
  const wins=[]
  for(let n=1;n<=14;n++)for(const l of 'ABC'){
    const pick=n+l, a=compare(pick)
    assert.equal(a.picks[n-1],l)
    assert.equal(a.picks.slice(0,n-1),run().picks.slice(0,n-1))
    assert.deepEqual(raceScore(a.picks),{filled:8-a.missing.length,done:true})
    if(a.finish)wins.push(pick)
  }
  assert.deepEqual(wins,['2C','7C'])
  assert.equal(compare('2C').firstChange,7)
  assert.equal(compare('7C').firstChange,14)
  assert.equal(compare('2C').finish,10)
  assert.equal(compare('7C').finish,14)
  assert.equal(run('7C').picks,'AAAAAACBACAAAB')
  assert.equal(run('2C').picks,'ACAAAACBBC')
  assert.deepEqual(run(),{picks:'AAAAAABBACAAAA',missing:[7],finish:null})
  assert.equal(compare('14A').firstChange,null)
})
test('an instruction must be one legal choice',()=>{
  for(const x of ['2C7C',' 2C','-1B','01A','15A','0A','2D',2,{},false,'2C\n'])assert.throws(()=>run(x))
})

test('the two winning runs take Core together but pick Root at opposite ends',()=>{
  const core={pack:7,position:7,pick:'C'}
  assert.deepEqual(compare('2C').pickups,[{pack:2,position:0,pick:'C'},core])
  assert.deepEqual(compare('7C').pickups,[core,{pack:14,position:0,pick:'B'}])
  assert.deepEqual(compare('7B').pickups,[{pack:7,position:0,pick:'B'}])
})
