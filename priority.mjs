import {decode, positions, race} from './pack.mjs'
import {pathToFileURL} from 'node:url'

// Each digit names a position in pack.json. Only Bronze cards advance the album.
const hands = race.map(code => decode(code).map(c => c.quality === 0 ? c.position : -1))

export function score(order) {
  if (typeof order !== 'string' || !/^[0-7]{8}$/.test(order) || new Set(order).size !== 8) {
    throw new Error('Use all digits 0 to 7 exactly once, e.g. 01234567')
  }
  const rank = positions.map((_, i) => order.indexOf(String(i)))
  const rounds = hands.map((_, start) => {
    const kept = new Set()
    let picks = ''
    for (let i = 0; i < hands.length; i++) {
      const hand = hands[(start + i) % hands.length]
      let choice = 0
      let best = Infinity
      hand.forEach((part, j) => {
        if (part >= 0 && !kept.has(part) && rank[part] < best) {
          choice = j
          best = rank[part]
        }
      })
      picks += 'ABC'[choice]
      if (best !== Infinity) kept.add(hand[choice])
      if (kept.size === positions.length) break
    }
    const points = kept.size === positions.length ? 1 + hands.length - picks.length : 0
    return {firstPack: start + 1, picks, filled: kept.size, points}
  })
  return {order, points: rounds.reduce((sum, r) => sum + r.points, 0), rounds}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node priority.mjs 01234567')
    const result = score(process.argv[2])
    console.table(result.rounds)
    console.log('Total points', result.points)
    console.log('Replay the first round', 'https://celery-web.github.io/leaf-lab/pack.html?race=14&lang=en#picks=' + result.rounds[0].picks)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
