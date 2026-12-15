import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gradeBuild, pickCard, compareCosts, registerPuzzleTools} from './webmcp.mjs'

const data = file => JSON.parse(readFileSync(new URL(file, import.meta.url)))
const spec = data('challenge.json')
const cards = data('replay.json')

test('every legal slider position agrees with the three tasks', () => {
  for (const [stage, left, right, goal] of [
    [1, 'ATK', 'DEF', b => b.DEF >= 200],
    [2, 'DEF', 'SPD', b => b.DEF >= 400 && b.SPD >= 300],
    [3, 'ATK', 'SPD', b => b.ATK-b.SPD >= 10 && b.ATK-b.SPD <= 40]
  ]) {
    const max = spec.start[left]+spec.start[right]
    for (let n=1; n<max; n++) {
      const build = {...spec.start, [left]: n, [right]: max-n}
      assert.equal(gradeBuild(spec, {stage, build}).passed, goal(build))
    }
  }
  assert.equal(gradeBuild(spec).task.stage, 1)
  assert.throws(() => gradeBuild(spec, {stage: 4}))
  assert.throws(() => gradeBuild(spec, {build: {ATK: 206, SPD: 594}}))
  for (const v of ['206', 206.1, 0, -1, 999]) {
    assert.throws(() => gradeBuild(spec, {build:{ATK:v,DEF:200,SPD:594}}))
  }
  assert.equal(gradeBuild(spec,{build:{ATK:205,DEF:200,SPD:594}}).passed, false)
  assert.equal(gradeBuild(spec,{build:{ATK:205,DEF:200,SPD:595}}).passed, false)
})

test('choices are independent and the fee examples match the replay', () => {
  assert.equal(pickCard(cards).held.length, 6)
  assert.deepEqual(pickCard(cards,{choice:'B'}).missing,['Bloom'])
  assert.equal(pickCard(cards,{choice:'A'}).occupied,6)
  assert.throws(()=>pickCard(cards,{choice:'C'}))
  assert.equal(compareCosts(cards).cards[1].totalCostBNB,'0.0000724402')
  assert.equal(compareCosts(cards).liveGame.offer, spec.liveGame.offer)
})

test('three read-only tools work without wallet, network or UI state', async () => {
  const tools = new Map()
  await registerPuzzleTools(undefined)
  await registerPuzzleTools({registerTool(t) {tools.set(t.name,t)}}, data)
  assert.equal(tools.size,3)
  for (const tool of tools.values()) {
    assert.equal(tool.annotations.readOnlyHint, true)
    assert.equal(tool.annotations.consequentialHint, false)
    const result = await tool.execute({})
    assert.equal(result.isError,undefined)
    assert.ok(JSON.parse(result.content[0].text))
  }
  const response = await tools.get('celery_pick_card').execute({choice:'bad'})
  assert.equal(response.isError,true)
})
