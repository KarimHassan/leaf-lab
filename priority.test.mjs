import {test} from 'node:test'
import assert from 'node:assert/strict'
import {score} from './priority.mjs'
import {raceScore} from './pack.mjs'

test('order must name every part once', () => {
  for (const bad of [null, 1234567, '0123456', '01234568', '01234566', '012345670', '01234567\n']) {
    assert.throws(() => score(bad))
  }
})

test('baseline points, pack rotation, fallback and first-round replay', () => {
  const {points, rounds} = score('01234567')
  assert.equal(points, 11)
  assert.equal(rounds.length, 14)
  assert.deepEqual(rounds[0], {firstPack: 1, picks:'ACABAAAABCAAAA', filled: 7, points: 0})
  assert.deepEqual(rounds[7], {firstPack: 8, picks:'BACBAABAAAAAAC', filled: 8, points: 1})
  assert.equal(rounds[13].picks[0], 'B')
  assert.equal(rounds[13].picks[1], 'A')
  assert.equal(score('45670123').rounds[3].picks[0], 'A') // leftmost of two Seeds
})

test('first rotation agrees with the browser and stops immediately at completion', () => {
  for (const order of ['01234567', '76543210', '70123456', '12345670']) {
    const {rounds} = score(order)
    const {picks, filled} = rounds[0]
    assert.deepEqual(raceScore(picks), {filled, done:true})
    for (const r of rounds) assert.equal(r.points, r.filled === 8 ? 15 - r.picks.length : 0)
  }
  assert.equal(score('70123456').rounds[0].picks.length, 11)
})
