import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {leaf,bloom,compare,parseStats,readChallenge,canBeat,readPair,pairScore,movePoint} from './duel.mjs'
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

test('one budget must beat both snapshots with strict speed and a second stat',()=>{
  const {pair,liveGame}=read('duel.json')
  assert.equal(liveGame.preview,read('replay.json').liveGame.offer+'#lifetime-reward')
  assert.equal(liveGame.preview,read('rematch.json').liveGame.preview)
  assert.equal(liveGame.publicExample,'https://app.celery.trade/api/v1/draw-quote')
  assert.deepEqual(pairScore(pair.try),{remaining:0,wins:[true,false],cleared:false})
  assert.equal(pairScore([79,327,594]).cleared,false)
  assert.equal(pairScore([79,327,595]).cleared,false)
  assert.equal(pairScore([77,327,595]).cleared,false)
  assert.equal(pairScore([78,327,595]).cleared,true)
  assert.equal(pairScore([1,328,671]).cleared,true)
  assert.deepEqual(readPair('#pair=78-327-595'),[78,327,595])
  for(const hash of ['#pair=0-327-595','#pair=1-2-3-4','#pair=1-002-3','#stats=78-327-595','#pair=12-34-65536']){
    assert.equal(readPair(hash),null)
  }
  assert.equal(readChallenge('#pair=78-327-595'),null)
})

test('Indonesian practice link opens the one-point challenge from the README',()=>{
  const {challenge,pair}=read('duel.json')
  assert.equal(pair.id,challenge+'?lang=id&mode=pair#pair=79-326-595')
  assert.ok(fs.readFileSync(new URL('README.md',import.meta.url),'utf8').includes(']('+pair.id+')'))
  const start=readPair(new URL(pair.id).hash)
  assert.deepEqual(start,pair.try)
  assert.deepEqual(pairScore(start).wins,[true,false])
  assert.equal(pairScore(movePoint(start,0,1)).cleared,true)
})

test('one tap pair wins once in six choices and leaves the original split intact',()=>{
  const {pair}=read('duel.json')
  const start=Object.freeze(readPair(new URL(pair.ptBR).hash))
  assert.deepEqual(start,pair.try)
  const winners=[]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const moved=movePoint(start,i,j)
    if(i===j)assert.equal(moved,null)
    else{
      assert.equal(pairScore(moved).remaining,0)
      if(pairScore(moved).cleared)winners.push(moved)
    }
  }
  assert.deepEqual(winners,[[78,327,595]])
  assert.deepEqual(start,pair.try)
  for(const [a,i,j]of [[[1,327,672],0,1],[[4,65535,2],2,1],[start,-1,1],[start,2,3],[start,1.5,0],[null,1,2]]){
    assert.equal(movePoint(a,i,j),null)
  }
})
test('check all 498501 positive splits for the two-card puzzle',()=>{
  let count=0,best=0,unique=0
  for(let a=1;a<=998;a++)for(let d=1;d<1000-a;d++){
    if(!pairScore([a,d,1000-a-d]).cleared)continue
    count++
    if(a>best){best=a;unique=0}
    if(a===best)unique++
  }
  assert.deepEqual([count,best,unique],[3081,78,1])
})
