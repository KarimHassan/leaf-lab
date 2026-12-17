import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {leaf,bloom,compare,parseStats,readChallenge,canBeat} from './duel.mjs'
const read=file=>JSON.parse(fs.readFileSync(new URL(file,import.meta.url)))
test('duel snapshots match both settlement records and public challenge',()=>{
  const cards=read('replay.json').cards
  const duel=read('duel.json')
  for(const [i,stats] of [bloom,leaf].entries()){
    assert.deepEqual(stats,duel.snapshots[i].stats)
    assert.deepEqual(stats,['ATK','DEF','SPD'].map(x=>cards[i][x]))
  }
  assert.deepEqual(compare(bloom,leaf),{total:1172,delta:[208,170,-206],ahead:2,behind:1})
  assert.equal(compare(leaf,leaf).ahead,0)
  assert.deepEqual(compare([248,157,595],leaf),{total:1000,delta:[-2,1,1],ahead:2,behind:1})
})
test('shared triples require three positive decimal uint16 values',()=>{
  for(const s of ['1-2','1-2-3-4','1-2-0','1-2-65536','1-2-03','1-2-3+x','1-2-3.1','1--2','1-2-3\n','-4-5-6','%3C%3E']){
    assert.equal(readChallenge('#stats='+s),null)
  }
  assert.equal(parseStats(['1','2',3]),null)
  assert.equal(readChallenge('#picks=101'),null)
  assert.deepEqual(readChallenge('#stats=1-65535-2'),[1,65535,2])
})

test('unbeatable shared targets are labelled for comparison only',()=>{
  assert.equal(canBeat(leaf),true)
  assert.equal(canBeat([2,2,900]),false)
  assert.equal(canBeat([3,1,65534]),true)
  assert.equal(canBeat([3,4,65535]),false)
  assert.equal(canBeat([65535,65535,1]),false)
})
