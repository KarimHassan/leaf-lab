import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sharedRace, raceScore} from './pack.mjs'
import {bronzeRun} from './bronze-tool.mjs'
import {invite} from './race-invite.mjs'

test('Japanese invites respect the eight-card album limit',()=>{
  const rival=invite('AABABABBBCBBBB','ja')
  assert.equal(rival.target,'全8種を揃えられる？')
  assert.equal(invite('AAAAAAAAAAAAAA','ja').target,'6種以上を集められる？')
  assert.equal(raceScore('AABABACBBCBBBB').filled,8)
  assert.equal(invite('AABABACBBCBBBB','ja').target,'13パック以内に8種を集められる？')
})

const eleven = 'ACAAAACBACA'
test('the challenge matches the actual deck result, including a ten-pack tie',()=>{
  for (const [picks,target] of [
    ['AAAAAABBACAAAA','Can you fill all 8 slots?'],
    ['AAAAAAAAAAAAAA','Can you get 6/8 or better?'],
    ['AAAAAACBACAAAB','Can you get 8/8 in 13 packs or fewer?'],
    [eleven,'Can you get 8/8 in 10 packs or fewer?'],
    ['ACAAAACBBC','Can you match 10 packs with different picks?']
  ]){
    const result = invite(picks)
    assert.equal(result.target,target)
    assert.equal(bronzeRun({picks}).playerInvite,result.text)
    assert.equal(result.text.split('https://').length,2)
    assert.match(result.text,/Free practice, no wallet or prizes/)
    assert.ok(result.text.includes(target))
    for (const lang of ['en','zh','ja']){
      const local=invite(picks,lang)
      const u = new URL(local.url)
      assert.equal(u.origin,'https://celery-web.github.io')
      assert.equal(u.pathname,'/leaf-lab/pack.html')
      assert.equal(u.searchParams.get('lang'),lang)
      assert.equal(u.searchParams.get('race'),'14')
      assert.deepEqual(sharedRace(u.hash),{picks,filled:raceScore(picks).filled})
      assert.ok(local.text.endsWith(local.url))
    }
  }
})
test('an invitation cannot contain an unfinished run, arbitrary score or injected URL',()=>{
  assert.ok(!('playerInvite' in bronzeRun({picks:'AC'})))
  for (const picks of [undefined, null, 'AC', 'ACAAAACBBCA', eleven+'?score=8', 'A'.repeat(15), eleven+'\n']){
    assert.throws(()=>invite(picks))
  }
  assert.deepEqual(invite(eleven,'zh&next=bad'),invite(eleven))
})
