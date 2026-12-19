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

test('blind play stays within practice, including optional links and scoring', () => {
  for (let n = 1; n <= 14; n++) {
    const page = get(n)
    assert.doesNotMatch(JSON.stringify(page), /celery\.trade|draw-quote|costExample|on-chain|payment|gas fee|BNB/i)
    if (!page.finish) continue
    assert.deepEqual(Object.keys(page.finish).sort(), ['compare','score','scoreZh','share','shareZh'])
    assert.equal(page.finish.compare, 'https://celery-web.github.io/leaf-lab/pack.html?race=14&lang=en#picks={letters}')
    assert.match(page.finish.score, /missing parts/)
    assert.match(page.finish.scoreZh, /还缺的部位/)
  }
})

test('two edits can rescue a 7/8 blind run on pack 11 or pack 14', () => {
  const original = 'AAAAAABBACAAAA'
  const wins = []
  function replay(picks, edits) {
    const score = raceScore(picks)
    if (score.done) {
      if (score.filled === 8) wins.push({picks, edits})
      return
    }
    for (const {pick} of get(picks.length+1).cards) {
      const next = edits + Number(original[picks.length] !== pick)
      if (next <= 2) replay(picks + pick, next)
    }
  }
  replay('', 0)
  assert.deepEqual(wins, [
    {picks:'AAAAAACBACAAAB', edits:2},
    {picks:'ACAAAACBACA', edits:2}
  ])
})

test('practice handoffs distinguish a one-card waiver from a free batch', () => {
  const entries = ['README.md', 'llms.txt', 'agent-id.html', 'budget-page.mjs',
    'pack.html', 'pack-page.mjs', 'duel.json', 'rematch.json', 'grow.json',
    'media/index.html', 'nohumans/celery-leaf-lab.html', 'skills/celery-leaf-lab/SKILL.md',
    ...['duel', 'rematch', 'grow'].flatMap(game => [game+'.html', game+'-page.mjs'])]
  for (const page of entries) {
    const body = read(page)
    assert.match(body, /In a batch, pay for the rest\./, page)
    for (const term of [/Keeper/i, /gas/i, /BNB/, /slot or (extra )?credit/i]) assert.match(body, term, page)
    assert.doesNotMatch(body, /first single Standard|首次单抽|首次标准单抽|標準單抽|Standard単発/i, page)
  }
  const ja = read('media/ja.html')
  const subtitle = read('media/celery-v1-ja.srt').split('\n')[2]
  assert.match(subtitle, /カード1枚分が無料/)
  assert.ok(ja.includes(subtitle))
  assert.match(ja, /残りのカードは有料/)
})
