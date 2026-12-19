import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { feeCents, issue, leaf, materials, odds, pick, practice, rules, readRival, duelGoal, scoreLink } from './grow.mjs'
const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const data = JSON.parse(read('grow.json'))
const cards = JSON.parse(read('replay.json')).cards
const sample = (...values) => () => values.shift()
const pair = [0,3]

test('chat and browser use the same snapshot and the same four practice materials',()=>{
  const card = cards.find(c=>c.id===data.card.id)
  assert.equal(card.settlementBlock < data.snapshot.block,true)
  assert.deepEqual([card.ATK,card.DEF,card.SPD], leaf.stats)
  assert.equal(card.position,data.card.position)
  assert.equal(card.quality,data.card.quality)
  assert.equal(card.totalCostBNB,'0.0000724402')
  assert.equal(leaf.baseCents,Math.round(Number(data.card.baseCELERY)*100))
  assert.equal(leaf.power,data.card.power)
  assert.equal(leaf.tier,data.card.tier)
  assert.deepEqual(leaf.stats,[data.card.attack,data.card.defense,data.card.speed])
  for (const [key,n] of Object.entries(rules)) assert.equal(data.snapshot[key],n)
  assert.deepEqual(Object.values(data.cards),materials.map(c=>[c.quality,'T'+c.tier,c.title[0]].join(' ')))
  assert.equal(feeCents,440)
  assert.match(data.snapshot.liveUpgrade,/4\.40 CELERY/)
  assert.equal(data.snapshot.successBps,9500)
})

test('exactly one pair fits the T1 Leaf, regardless of ordering',()=>{
  const allowed = []
  for (let a=0;a<4;a++) for(let b=0;b<4;b++) {
    if (!issue([a,b])) allowed.push([a,b])
  }
  assert.deepEqual(allowed,[[0,3],[3,0]])
  for(const pair of [null,[],[1],[-1,2],[0,0],[0,1.5],[3,4],[1,2,3],['0',3]]) {
    assert.throws(()=>practice(pair,sample(0)),TypeError)
  }
  assert.equal(issue([1,0]),'quality')
  assert.equal(issue([2,3]),'tier')
})

test('reject out-of-range entropy and skip biased tails before taking the remainder',()=>{
  assert.throws(()=>pick(0),RangeError)
  assert.throws(()=>pick(2,sample(65536)),RangeError)
  assert.equal(pick(10000,sample(60000,65535,59999)),9999)
  assert.equal(pick(501,sample(65130,65535,65129)),500)
})

test('success boundary, independent ATK/DEF/SPD growth, rounding, and failed rolls',()=>{
  const failed=practice(pair,sample(9500))
  assert.deepEqual(failed,{stats:[250,156,594],power:164,success:false,reached:false,rolls:[]})
  const perfect=practice(pair,sample(9499,500,500,500))
  assert.deepEqual(perfect,{stats:[300,187,712],power:196,success:true,reached:true,rolls:[2000,2000,2000]})
  const mixed=practice(pair,sample(0,0,500,284))
  assert.deepEqual(mixed.stats,[287,187,699])
  assert.equal(mixed.reached,false)
  const hit=practice(pair,sample(0,500,0,285))
  assert.deepEqual(hit.stats,[300,179,700])
  assert.equal(hit.reached,true)
  assert.deepEqual(leaf.stats,[250,156,594])
})

test('enumerate all 501 speed values and all 10,000 success bins',()=>{
  const outcomes = Array.from({length:501},(_,i)=>practice(pair,sample(0,0,0,i)).stats[2])
  assert.equal(outcomes[0],683)
  assert.equal(outcomes[500],712)
  assert.equal(outcomes.filter(v=>v>=700).length,216)
  const onGoal = outcomes.filter(v=>v>=700), rival = 709
  assert.deepEqual([onGoal.filter(v=>v<rival).length,onGoal.filter(v=>v===rival).length,
    onGoal.filter(v=>v>=duelGoal(rival).required).length],[152,16,48])
  const successes = Array.from({length:10000},(_,i)=>practice(pair,sample(i,0,0,0)).success).filter(Boolean).length
  assert.equal(successes,9500)
  for (let goal=590;goal<=715;goal++) {
    const {hits,steps,allAttempts}=odds(goal)
    assert.equal(steps,outcomes.length)
    assert.equal(hits,outcomes.filter(x=>x>=goal).length)
    const wins=hits*successes+(goal<=594?(10000-successes)*steps:0)
    assert.ok(Math.abs(allAttempts-wins/(10000*steps))<1e-12)
  }
  assert.equal(odds().cutoff,1785)
  assert.equal((odds().allAttempts*100).toFixed(2),'40.96')
})

test('paths for agents and people expose the same optional, fee-disclosed next step',()=>{
  const markup=read('grow.html')
  assert.equal(data.liveGame.draw,'https://app.celery.trade/draw#lifetime-reward')
  assert.ok(markup.includes('href="'+data.liveGame.draw+'"'))
  assert.ok(markup.includes('href="grow.json"'))
  assert.ok(markup.includes('rel="canonical" href="'+data.example+'"'))
  for(const file of ['llms.txt','README.md','sitemap.xml'])assert.ok(read(file).includes(data.example))
  for(const file of ['rematch.html','gacha.html'])assert.ok(read(file).includes('href="grow.html'))
  assert.match(data.liveGame.terms,/Keeper prepayment and gas/i)
  assert.match(data.liveGame.terms,/random.*refund/i)
  assert.doesNotMatch(read('grow-page.mjs')+read('grow.mjs'),/fetch\(|XMLHttpRequest|sendBeacon|window\.ethereum|localStorage|sessionStorage|\.request\(/)
})

test('a shared score sets a reachable goal but never an outcome',()=>{
  const possible = new Set([594,...Array.from({length:501},(_,step)=>practice(pair,sample(0,0,0,step)).stats[2])])
  for (let n=0; n<=999; n++){
    assert.equal(readRival('#beat='+n),possible.has(n)?n:null)
    if (!possible.has(n)) continue
    const goal = duelGoal(n)
    assert.equal(goal.match,n===712)
    assert.equal(goal.required,Math.min(712,n+1))
    assert.ok(goal.chance.hits>0)
    assert.equal(goal.chance.hits,Array.from({length:501},(_,step)=>practice(pair,sample(0,0,0,step)).stats[2]).filter(x=>x>=goal.required).length)
    for (const lang of ['en','zh']){
      const url = new URL(scoreLink(n,lang))
      assert.equal(url.href,data.example+'?lang='+lang+'#beat='+n)
      assert.equal(readRival(url.hash),n)
    }
  }
  for (const bad of [null,[],undefined,'#beat=-700','#beat=0709','#beat=709.0','#beat=710x','#beat=709&key=x','#beat=699%20','#beat=712\n','#official']){
    assert.equal(readRival(bad),null)
  }
  for (const bad of [null,'709',712.5,Infinity,NaN,595,682,713]) assert.throws(()=>scoreLink(bad),RangeError)
  assert.throws(()=>scoreLink(710,'en#beat=711'),RangeError)
  assert.equal(duelGoal(594).chance.allAttempts,.95)
  assert.equal(duelGoal(709).chance.hits,48)
  assert.equal(duelGoal(709).chance.cutoff,1953)
  assert.equal((100*duelGoal(709).chance.allAttempts).toFixed(2),'9.10')
  assert.equal(odds(709).hits,64)
  assert.equal(data.challenge.example,scoreLink(709))
  assert.equal(data.challenge.exampleZh,scoreLink(709,'zh'))
  for (const name of ['README.md','llms.txt']) {
    for (const url of [data.challenge.example,data.challenge.exampleZh]) assert.ok(read(name).includes(url))
  }
})

test('offline host teaches the same pair, thresholds and tie rule as the practice game',()=>{
  const skill=read('skills/celery-leaf-lab/SKILL.md').split('## Beat 709')[1].split('\n## ')[0]
  for (const [letter,name] of Object.entries(data.cards)) assert.ok(skill.includes(letter+' · '+name))
  assert.equal(issue(pair),null)
  assert.match(skill,/Only A \+ D fits/)
  assert.match(skill,/709 ties 709 and misses the 710 target/)
  assert.match(skill,/The first value 19 fails/)
  for (const goal of [700,710,712]){
    const {hits,steps,allAttempts}=odds(goal)
    assert.ok(skill.includes(hits+' of '+steps))
    assert.ok(skill.includes((100*allAttempts).toFixed(2)+'%'))
  }
  for (let k=0;k<=500;k++){
    assert.equal(practice(pair,sample(0,0,0,k)).stats[2],Math.floor(594*(11500+k)/10000))
  }
})
