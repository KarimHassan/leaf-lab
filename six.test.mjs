import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roles,rivals,hands,letters,play,normalize,readShared,sharedURL,versus} from './six.mjs'
const puzzle=JSON.parse(readFileSync(new URL('six.json',import.meta.url)))
test('six: fixed T1 practice hands use valid raw weights and match the chat game',()=>{
  assert.deepEqual(Object.values(puzzle.rivals),rivals)
  assert.equal(hands.length,3)
  for(const [r,hand] of hands.entries()){
    for(const [i,card] of hand.entries()){
      const row=puzzle.hands[r][letters[i]]
      assert.deepEqual(card.stats,row.stats)
      assert.equal(row.name,'Root Stem Leaf Heart Seed Bloom Crown Core'.split(' ')[card.position])
      assert.deepEqual(normalize(card.raw),card.stats)
      assert.equal(card.stats.reduce((x,y)=>x+y),1000)
      card.raw.forEach((n,k)=>{
        const diff=n-roles[card.position][k]
        assert(Number.isInteger(diff)&&diff>=-100&&diff<=200)
      })
    }
  }
})
test('six: each hand has one winning choice. Check all three tie cases',()=>{
  const expected=[[3,4,3],[1,2,4],[4,2,3]]
  for(const [i,s] of expected.entries()){
    for(const [j,letter] of [...letters].entries()){
      const result=play(i,letter)
      assert.deepEqual(result.scores,s)
      assert.equal(result.points,s[j])
      assert.equal(result.winner,s.indexOf(4))
    }
  }
  assert.deepEqual(versus([458,326,388]),{gaps:[[208,170,-206],[0,0,0]],points:2})
  assert.equal(versus([250,156,594]).points,1)
  assert.equal(versus([459,327,595]).points,6)
  assert.equal(versus([250,156,388]).points,0)
  for(const bad of [[3,'A'],[-1,'C'],['0','A'],[0,'AB'],[1,'a'],[0,['A']],[0,'C\n']])
    assert.throws(()=>play(...bad),RangeError)
})
test('six: sharing bounds and strips unrelated details',()=>{
  for(const stats of [...rivals,[1,2,65535]]){
    const u=new URL(sharedURL(stats,'zh'))
    assert.equal(u.search,'?lang=zh')
    assert.deepEqual(readShared(u.hash),stats)
  }
  for(const hash of ['#lookup','#stats=2-345','#stats=3-23-33-22','#stats=01-1-1','#stats=8-9-65536','#stats=0-1-9','#stats=99-100-50&id=2'])
    assert.equal(readShared(hash),null)
  for(const invalid of [[0,2,3],[1.2,2,3],['1',2,3],[3,8],null,[1,2,65536]])assert.throws(()=>sharedURL(invalid),RangeError)
})

test('six: challenge links keep supported languages and no extra parameters',()=>{
  for(const lang of ['en','zh','pt','id','id&sid=stowaway','en#tracking','pt-BR']){
    const safe=['en','zh','pt','id'].includes(lang)?lang:'en'
    assert.equal(sharedURL([280,331,389],lang),'https://celery-web.github.io/leaf-lab/six.html?lang='+safe+'#stats=280-331-389')
  }
})
