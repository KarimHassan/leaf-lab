import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {raceScore, race, decode, positions} from './pack.mjs'
import {packForChat} from './deal.mjs'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const get = n => JSON.parse(read('./deal/' + n + '.json'))

test('one public hand per GET, in the same order as the browser', () => {
  const first = get(1)
  assert.deepEqual(first.goal, positions)
  for (let n = 1; n <= 14; n++) {
    const page = get(n)
    assert.deepEqual(page, packForChat(n))
    assert.deepEqual(page.cards.map(c => c.pick), ['A','B','C'])
    assert.deepEqual(page.cards.map(c => c.bronze), decode(race[n-1]).map(c => c.quality ? null : positions[c.position]))
    for (const card of page.cards) {
      assert.ok(card.en && card.zh && ![card.en,card.zh].some(x=>x.includes('undefined')))
      if (card.bronze) assert.equal(card.zh, '青铜'+first.goalZh[positions.indexOf(card.bronze)])
    }
    assert.equal(page.nextAfterPick, n < 14 ? 'https://celery-web.github.io/leaf-lab/deal/'+(n+1)+'.json' : null)
    assert.equal(!!page.finish, n >= 10)
    assert.equal(!!page.optionalHint, n === 7)
  }
  assert.throws(()=>packForChat(0),RangeError)
  assert.throws(()=>packForChat(15),RangeError)
  const turns = pos => race.flatMap((_,i) => get(i+1).cards.some(c => c.bronze===pos) ? [i+1] : [])
  assert.deepEqual(turns('Core'), [7])
  assert.deepEqual(turns('Root'), [2,7,14])
  assert.match(read('./deal/hint.txt'), /Core.*Root.*14/)
})

test('blind play is offered before links that disclose the entire deck', () => {
  for (const file of ['pack.html','fourth.html']) {
    const page = read(file)
    assert.match(page, /<a [^>]*href="deal\/1.json">First pack.*?<a [^>]*href="pack.json">Spoiler/)
    for (const link of page.matchAll(/<(?:a|link) [^>]*href="pack.json"[^>]*>[^<]*/g)) {
      assert.match(link[0], /Spoiler/)
    }
  }
  for (const file of ['README.md','llms.txt']) {
    const guide = read(file)
    assert.match(guide, /Blind play[\s\S]*deal\/1.json[\s\S]*Open-deck play/)
    for (const link of guide.matchAll(/\[([^\]]*)\]\([^)]*\/pack.json\)/g)) {
      assert.match(link[1], /Spoiler/)
    }
  }
})

test('agent runs stop on the same pack and score as the browser',()=>{
  for (const picks of ['ACAAAACBBC','ABABAACBBCBAAB','AAAAAABBACAAAA','AAAAAACBACAAAB']) {
    const held = new Set()
    for (const [turn,pick] of Array.from(picks).entries()) {
      assert.ok(held.size < 8)
      const c = get(turn+1).cards.find(x => x.pick === pick)
      if (c.bronze) held.add(c.bronze)
    }
    assert.deepEqual(raceScore(picks), {filled: held.size, done: true})
  }
})
