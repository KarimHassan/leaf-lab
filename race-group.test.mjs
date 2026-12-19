import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runGroup,runLabel,includeInfo,fixedRules} from './race-group.mjs'
import {invite} from './race-invite.mjs'
import {resultCard} from './result-card.mjs'
import {bronzeRun} from './bronze-tool.mjs'
import {challenge} from './race-chat.mjs'
import {packForChat} from './deal.mjs'

test('the first hand identifies timing, objective and available information',()=>{
  assert.deepEqual(packForChat(1).scoring,fixedRules)
  assert.equal(bronzeRun().information,fixedRules.play)
  assert.equal(bronzeRun().scoring,fixedRules.score)
  const deck=JSON.parse(readFileSync(new URL('pack.json',import.meta.url)))
  assert.match(deck.bronzeChallenge.group,/Open deck/)
  assert.match(deck.bronzeChallenge.scoring,/Ten packs is a stretch goal/)
  assert.match(deck.model,/Random practice only/)
  for(const [lang,marker] of [['en','Open deck'],['zh','明牌'],['ja','全公開']]){
    assert(challenge(lang).split('\n')[0].includes(marker))
  }
})
test('labels are voluntary and untrusted, score always computed from legal picks',()=>{
  const picks='AAAAAABBACAAAA'
  const bare=invite(picks)
  for(const bad of [undefined,'?x=1','blind#picks=ABC','toString',[],null,false,1]){
    assert.equal(runGroup(bad),null)
    assert.equal(invite(picks,'en',bad).url,bare.url)
  }
  assert.equal(new URL(bare.url).searchParams.has('group'),false)
  for(const group of ['blind','hint','open','replay'])for(const lang of ['en','zh','ja']){
    const share=resultCard(picks,lang,group)
    assert.equal(new URL(share.url).searchParams.get('group'),group)
    assert.equal(new URL(share.url).hash,'#picks='+picks)
    assert(share.text.includes(runLabel(group,lang)))
    assert(share.alt.includes(runLabel(group,lang)))
    assert.equal(share.filled,7)
  }
})
test('known help raises the minimum group, and repeated runs stay replays',()=>{
  assert.equal(includeInfo('blind','hint'),'hint')
  assert.equal(includeInfo('open','hint'),'open')
  assert.equal(includeInfo('hint','open'),'open')
  for(const group of ['blind','hint','open','replay']){
    assert.equal(includeInfo('replay',group),'replay')
  }
  assert.throws(()=>includeInfo('blind','robot'))
})
