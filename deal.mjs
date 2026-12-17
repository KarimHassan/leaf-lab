import {mkdirSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {race, decode, positions, qualities} from './pack.mjs'

const base = 'https://celery-web.github.io/leaf-lab/deal/'
const zh = ['根','茎','叶子','心','种子','花朵','冠','核心']
const qualityZh = ['青铜','白银','黄金','铂金','钻石']

export function packForChat(n) {
  if (!Number.isInteger(n) || n < 1 || n > race.length) throw new RangeError('Invalid pack')
  const cards = decode(race[n - 1]).map(({quality,position}, i) => ({
    pick: 'ABC'[i],
    en: qualities[quality] + ' ' + positions[position],
    zh: qualityZh[quality] + zh[position],
    bronze: quality === 0 ? positions[position] : null
  }))
  return {
    game: 'Celery Leaf Lab',
    pack: n, total: race.length,
    ...(n === 1 && {
      rules: 'Free practice. No wallet, rewards or sign-in. Keep one card per pack. Add only new Bronze positions. Show the three cards and wait for a choice before opening the next pack. Stop at 8/8 or after pack 14. Record your letters in chat.',
      rulesZh: '免费练习，无需登录或钱包，无奖励。每包留一张，只有新青铜部位加分。展示三张卡，等玩家选择后再读下一包。集齐八个部位或开完第十四包就结束。字母记录留在聊天里。',
      goal: positions, goalZh: zh
    }),
    cards,
    ...(n === 7 && {optionalHint: base + 'hint.txt'}),
    nextAfterPick: n < race.length ? base + (n + 1) + '.json' : null,
    ...(n >= 10 && {finish: {
      score: 'Count unique Bronze positions. For a tie, fewer packs wins.',
      compare: 'https://celery-web.github.io/leaf-lab/pack.html?race=14&lang=en#picks={letters}',
      costExampleOnRequest: 'https://app.celery.trade/api/v1/draw-quote',
      scope: 'Separate on-chain game. Random, nonrefundable once accepted. Eligible wallets may waive the price of their first single Standard card once. Uses a slot or credit. Keeper prepayment and network gas cost BNB. The public example cannot determine personal eligibility.'
    }})
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(new URL('./deal/', import.meta.url), {recursive:true})
  for (let n = 1; n <= race.length; n++) {
    writeFileSync(new URL('./deal/' + n + '.json', import.meta.url), JSON.stringify(packForChat(n), null, 2) + '\n')
  }
}
