// A standalone player-made LogicPot family for the Celery Leaf Lab team.
function generate(seed, level, rand) {
  const positions = ['Root', 'Stem', 'Leaf', 'Heart', 'Seed', 'Bloom', 'Crown', 'Core']
  const tiers = level >= 3 ? ['Bronze', 'Silver'] : ['Bronze']
  const count = level === 4 ? 3 : 2
  const dice = n => Math.floor(rand() * n)
  const trees = tiers.map(() => positions.map(() =>
    Array.from({length: count}, () => [310 + dice(351), 100 + dice(351), 100 + dice(351)])))
  const required = level === 1 ? 0 : 1930 + dice(310)
  const minimum = 2030 + dice(300)
  // Each tier has a feasible lineup. Randomize where the defensive card sits.
  for (const tier of trees) for (const row of tier) {
    row[dice(count)] = [310 + dice(136), 300 + dice(121), 300 + dice(121)]
  }
  let best = -1
  function pick(tier, i, attack, defense, speed) {
    if (i === positions.length) {
      if (defense >= required && speed >= minimum) best = Math.max(best, attack)
      return
    }
    for (const [a, d, s] of tier[i]) pick(tier, i + 1, attack + a, defense + d, speed + s)
  }
  for (const tier of trees) pick(tier, 0, 0, 0, 0)
  const prompt = [
    'Celery Leaf Lab — Build one eight-card set.',
    'Choose exactly one card at each named position. All eight must have the same quality.',
    'Each option is attack/defense/speed. The stats are fixed. Add each stat across the eight cards.',
    'Get at least ' + minimum + ' total speed' + (required ? ' and at least ' + required + ' total defense.' : '. There is no defense requirement.'),
    'What is the greatest total attack you can achieve? Answer with a single integer.',
    ...trees.map((tier, k) => tiers[k] + '\n' + tier.map((row, i) =>
      positions[i] + '  ' + row.map(card => card.join('/')).join(' or ')).join('\n'))
  ].join('\n')
  return {prompt, answer: String(best)}
}
