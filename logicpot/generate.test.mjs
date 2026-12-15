import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('generate.js', import.meta.url), 'utf8')
const positions = JSON.parse(readFileSync(new URL('../replay.json', import.meta.url))).setChallenge.positions
const generate = vm.runInNewContext(source + '\ngenerate', {}, {timeout: 250})
function game(seed, level) {
  let n = seed
  return generate(seed, level, () => ((n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 2 ** 32))
}

// Parse the visible problem and independently solve by enumerating integer indices.
function solve(prompt, level) {
  const groups = prompt.split(/\n(?:Bronze|Silver)\n/)
  const intro = groups.shift()
  const minimum = +intro.match(/(\d+) total speed/)[1]
  const required = +(intro.match(/(\d+) total defense/)?.[1] ?? 0)
  assert.equal(required > 0, level > 1)
  assert.equal(groups.length, level > 2 ? 2 : 1)
  const radix = level === 4 ? 3 : 2
  let max = -1
  for (const text of groups) {
    const rows = text.split('\n').map((line, i) => {
      const [position, cards] = line.split('  ')
      assert.equal(position, positions[i])
      const options = cards.split(' or ').map(x => x.split('/').map(Number))
      assert.equal(options.length, radix)
      return options
    })
    assert.equal(rows.length, 8)
    for (let k = 0; k < radix ** rows.length; k++) {
      let a = 0, d = 0, s = 0, m = k
      for (const row of rows) {
        const card = row[m % radix]
        m = Math.floor(m / radix)
        a += card[0]
        d += card[1]
        s += card[2]
      }
      if (s >= minimum && d >= required && a > max) max = a
    }
  }
  assert.ok(max > 0)
  return String(max)
}

for (let level = 1; level <= 4; level++) test('valid eight-card sets at level ' + level, () => {
  const prompts = new Set(), answers = new Set()
  for (let seed = 0; seed < 100; seed++) {
    const {prompt, answer} = game(seed, level)
    assert.equal(prompt, game(seed, level).prompt)
    assert.equal(solve(prompt, level), answer)
    assert.equal(prompt.includes(answer), false)
    prompts.add(prompt)
    answers.add(answer)
  }
  assert.equal(prompts.size, 100)
  assert.ok(answers.size > 75)
})
