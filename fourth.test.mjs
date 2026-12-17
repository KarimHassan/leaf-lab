import test from 'node:test'
import assert from 'node:assert/strict'
import {raceScore} from './pack.mjs'
import {fourth,seats} from './fourth.mjs'

test('all fourth-seat choices match the ten-pack challenge and six pair scores',()=>{
  for(const route of seats)assert.deepEqual(raceScore(route),{filled:8,done:true})
  const counts={}
  for(let n=0;n<27;n++){
    const code=n.toString(3).padStart(3,'0').replace(/\d/g,d=>'ABC'[Number(d)])
    const {total,picks,splits,filled}=fourth(code)
    assert.equal(picks,'AC'+code+'ACBBC')
    if(code[1]==='B'){
      assert.equal(filled,7)
      assert.equal(total,null)
      continue
    }
    assert.equal(filled,8)
    assert.equal(total,8+splits.reduce((a,b)=>a+b))
    let expected=0
    const all=[...seats,picks]
    for(let a=0;a<4;a++)for(let b=0;b<a;b++)for(let i=0;i<10;i++)
      if(all[a][i]!==all[b][i])expected++
    assert.equal(total,expected)
    counts[total]=(counts[total]||0)+1
  }
  assert.deepEqual(counts,{13:9,14:9})
  for(const code of [null,'ABCX','12C','??A','AA',''])assert.equal(fourth(code),null)
})
