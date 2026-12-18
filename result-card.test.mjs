import assert from 'node:assert/strict'
import {test} from 'node:test'
import {resultCard} from './result-card.mjs'
import {invite} from './race-invite.mjs'
import {sharedRace} from './pack.mjs'

test('pictures show missing positions and never invent extra progress',()=>{
  const almost=resultCard('AAAAAABBACAAAA')
  assert.equal(almost.filled,7)
  assert.deepEqual(almost.slots.filter(s=>!s.filled),[{label:'Core',filled:false}])
  assert.equal(almost.count,'14 packs')
  assert.equal(resultCard('ACCACACBBC').filled,8)
  assert.equal(resultCard('ACAAAACBACA').count,'11 packs')
  assert.equal(resultCard('AAAAAAAAAAAAAA').filled,5)
})
test('links challenge a friend on the original board in the chosen language',()=>{
  for(const lang of ['en','zh','ja','%23other']){
    for(const picks of ['AAAAAABBACAAAA','AAAAAAAAAAAAAA','ACCACACBBC','ACAAAACBACA']){
      const model=resultCard(picks,lang)
      assert.equal(model.text,invite(picks,lang).text)
      assert.equal(model.url,invite(picks,lang).url)
      const {origin,hash}=new URL(model.url)
      assert.equal(origin,'https://celery-web.github.io')
      assert.deepEqual(sharedRace(hash),{picks,filled:model.filled})
      assert.equal(model.slots.filter(s=>s.filled).length,model.filled)
      assert(model.alt.includes(model.target))
    }
  }
})
test('incomplete, overlong or untrusted input never reaches drawing',()=>{
  for(const picks of ['','AC','ACCACACBBCB','A'.repeat(15),'https://example.com','ABC#bad',null]){
    assert.throws(()=>resultCard(picks))
  }
})
