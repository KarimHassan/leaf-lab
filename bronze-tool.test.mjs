import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bronzeRun, registerBronzeTool} from './bronze-tool.mjs'
import {sharedRace} from './pack.mjs'

const fast = 'ACAAAACBBC', target = 'AAAAAABBACAAAA'
const rules = JSON.parse(readFileSync(new URL('pack.json', import.meta.url)))

test('WebMCP sees one independent choice at a time and a verifiable link on completion', () => {
  for (const picks of [fast, target, 'AAAAAACBACAAAB']) {
    for (let i=0; i<picks.length; i++) {
      const state = bronzeRun({picks: picks.slice(0,i), rival: target})
      assert.equal(state.pack,i+1)
      assert.deepEqual(state.options.map(c=>c.pick),['A','B','C'])
      assert.equal(state.missing.length,8-state.filled)
      assert.equal(state.done,false)
      assert.ok(!state.challenge && !state.comparison && !state.liveGame)
    }
    const result = bronzeRun({picks, rival:target})
    assert.equal(result.done,true)
    assert.deepEqual(sharedRace(new URL(result.challenge).hash), {picks,filled:result.filled})
    assert.equal(result.liveGame.review,rules.liveGame.offer)
    assert.equal(result.liveGame.publicExample,rules.liveGame.publicExample)
    assert.equal(result.liveGame.previewWithoutAddress,rules.liveGame.previewWithoutAddress)
    assert.equal(result.liveGame.guide,rules.liveGame.guide)
  }
  assert.deepEqual(bronzeRun({picks:target}).missing, ['Core'])
  assert.deepEqual(bronzeRun({picks:fast,rival:target}).comparison,{firstDifferentPack:2,differentPacks:[2,7,9],outcome:'win'})
  assert.equal(bronzeRun({picks:target,rival:fast}).comparison.outcome,'loss')
  assert.equal(bronzeRun({picks:fast,rival:fast}).comparison.outcome,'tie')
  assert.equal(bronzeRun().options[0].position,'Leaf')
})

test('only legal picks and complete rival runs are accepted', () => {
  for (const value of [null,[],3,'AAA',{picks:null},{picks:'ab'},{picks:'A\n'},
       {picks:fast+'A'}, {picks:'A'.repeat(15)}, {rival:'A'}, {rival:3}, {score:8}]) {
    assert.throws(() => bronzeRun(value))
  }
})

test('the pack page stays offline with or without WebMCP', async () => {
  const html = readFileSync(new URL('pack.html',import.meta.url),'utf8')
  assert.match(html,/connect-src 'none'/)
  assert.match(html,/src="bronze-tool.mjs/)
  await registerBronzeTool(undefined)
  let tool
  await registerBronzeTool({async registerTool(t) { tool=t }})
  assert.equal(tool.name, rules.bronzeChallenge.browserTool)
  assert.equal(tool.annotations.readOnlyHint,true)
  assert.equal(tool.annotations.consequentialHint,false)
  assert.equal((await tool.execute({picks:'X'})).isError,true)
  assert.equal(JSON.parse((await tool.execute({picks:fast})).content[0].text).filled,8)
})

test('the agent sees exactly the common packs where picks differ',()=>{
  assert.deepEqual(bronzeRun({picks:'ACBCBACBBC',rival:fast}).comparison,
    {firstDifferentPack:3,differentPacks:[3,4,5],outcome:'tie'})
  assert.deepEqual(bronzeRun({picks:fast,rival:fast}).comparison.differentPacks,[])
})

test('a different replay letter can fill the same album slot',()=>{
  const samePicks = []
  for(let n=1;n<=14;n++){
    const result=bronzeRun({picks:target.slice(0,n-1)})
    const json=JSON.parse(readFileSync(new URL('./deal/'+n+'.json', import.meta.url)))
    assert.deepEqual(result.sameAlbumSlot,json.sameAlbumSlot)
    if(result.sameAlbumSlot)samePicks.push([n,result.sameAlbumSlot])
  }
  assert.deepEqual(samePicks,[[4,['A','C']],[5,['B','C']]])
  const other='ACACAACBBC'
  assert.deepEqual(bronzeRun({picks:other,rival:fast}).comparison,
    {firstDifferentPack:4,differentPacks:[4],outcome:'tie'})
  assert.equal(bronzeRun({picks:other}).filled,8)
})
