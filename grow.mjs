// Practice fixture. Public BSC snapshot at finalized block 140121192.
// No wallet, chain client, or transaction data is involved in the practice game.
export const leaf = Object.freeze({
  quality: 'Bronze', tier: 1, stats: Object.freeze([250, 156, 594]),
  power: 164, baseCents: 4393
})
export const materials = Object.freeze([
  { quality: 'Bronze', tier: 1, slot: 0, title: ['Root','根'] },
  { quality: 'Silver', tier: 1, slot: 2, title: ['Leaf','叶子'] },
  { quality: 'Bronze', tier: 2, slot: 2, title: ['Leaf','叶子'] },
  { quality: 'Bronze', tier: 1, slot: 1, title: ['Stem','茎'] }
])
export const target = 700
export const rules = Object.freeze({
  block: 140121192, version: 1, successBps: 9500, feeBps: 500, low: 1500, high: 2000
})
export const feeCents = Math.ceil(leaf.baseCents * (leaf.tier + 1) * rules.feeBps / 10000)

export function issue(pair) {
  if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1] ||
      !pair.every(i => Number.isInteger(i) && i >= 0 && i < materials.length)) return 'two'
  const cards = pair.map(i => materials[i])
  if (cards.some(c => c.quality !== leaf.quality)) return 'quality'
  if (cards.some(c => c.tier !== leaf.tier)) return 'tier'
  return null
}

// T1 starts at the base values and this Leaf has no reforge offsets.
function grow(base, step) {
  return Math.floor(base * (10000 + step) / 10000)
}
export function odds(goal = target) {
  const speed = leaf.stats[2]
  const cutoff = Math.ceil((goal - speed) * 10000 / speed)
  const steps = rules.high - rules.low + 1
  const hits = Math.max(0, rules.high - Math.max(rules.low, cutoff) + 1)
  return { cutoff, steps, hits, min: grow(speed, rules.low), max: grow(speed, rules.high),
    givenSuccess: hits / steps,
    allAttempts: rules.successBps / 10000 * hits / steps + (speed >= goal ? 1 - rules.successBps / 10000 : 0) }
}

// Use independent uniform draws, without implying the browser reproduces a chain seed.
export function pick(n, sample = () => crypto.getRandomValues(new Uint16Array(1))[0]) {
  if (!Number.isInteger(n) || n < 1 || n > 65536) throw new RangeError('range')
  const end = Math.floor(65536 / n) * n
  for (;;) {
    const x = sample()
    if (!Number.isInteger(x) || x < 0 || x > 65535) throw new RangeError('sample')
    if (x < end) return x % n
  }
}
export function practice(pair, sample) {
  if (issue(pair)) throw new TypeError('invalid pair')
  const success = pick(10000, sample) < rules.successBps
  const rolls = success ? leaf.stats.map(() => rules.low + pick(rules.high - rules.low + 1, sample)) : []
  const stats = success ? leaf.stats.map((s,i) => grow(s, rolls[i])) : [...leaf.stats]
  const power = Math.floor(leaf.power * (stats[0] + stats[1] + stats[2]) / 1000)
  return { rolls, stats, power, success, reached: stats[2] >= target }
}

// Only accept scores this practice hand can actually produce. A link sets a
// target, never a roll, outcome, identity, or verified record.
export function readRival(hash) {
  const match = typeof hash === 'string' && /^#beat=([0-9]{3})$/.exec(hash)
  if (!match) return null
  const speed = Number(match[1])
  const { min, max } = odds()
  return speed === leaf.stats[2] || (speed >= min && speed <= max) ? speed : null
}

export function duelGoal(rival) {
  if (!Number.isInteger(rival) || readRival('#beat='+rival) !== rival) throw new RangeError('score')
  // A perfect 712 can only be matched. All other scores must be beaten outright.
  const match = rival === odds().max
  const required = match ? rival : rival + 1
  return { rival, match, required, chance: odds(required) }
}

export function scoreLink(speed, lang = 'en') {
  if (lang !== 'en' && lang !== 'zh') throw new RangeError('language')
  return 'https://celery-web.github.io/leaf-lab/grow.html?lang='+lang+'#beat='+duelGoal(speed).rival
}
