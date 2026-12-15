import vm from 'node:vm'
import {readFileSync, writeFileSync} from 'node:fs'

const src = readFileSync(new URL('generate.js', import.meta.url), 'utf8')
const generate = vm.runInNewContext(src + '\ngenerate', {}, {timeout: 250})
const seed = 42
const boards = [1, 2, 3, 4].map(level => {
  let x = seed
  const {prompt} = generate(seed, level, () => (x = (Math.imul(1664525, x) + 1013904223) >>> 0) / 2 ** 32)
  return {level, play: 'https://celery-web.github.io/leaf-lab/logicpot/?seed=42&level=' + level, prompt}
})

const output = new URL('board.json', import.meta.url)
const json = JSON.stringify({
  name: 'Celery Leaf Lab',
  mode: 'Free practice with fictional cards. No login, wallet, prizes or payments.',
  seed, boards,
  challenge: 'Start with level 1. Reply with your quality, eight letters in position order (A, B or C from left to right), total attack, defense and speed. Try the same link with another player. Every choice can be checked locally.',
  logicpot: 'On LogicPot, submit only the maximum attack for your own generated puzzle. Each platform uses its own seeds.',
  replay: 'https://celery-web.github.io/leaf-lab/replay.html#set'
}, null, 2) + '\n'
if (process.argv.includes('--check')) {
  if (json !== readFileSync(output, 'utf8')) throw new Error('Export the current boards before publishing')
} else writeFileSync(output, json)
