import {fixedRules} from './race-group.mjs'
import {mkdirSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {race, decode, positions, qualities, matchingPicks} from './pack.mjs'

const base = 'https://celery-web.github.io/leaf-lab/deal/'
const zh = ['根','茎','叶子','心','种子','花朵','冠','核心']
const qualityZh = ['青铜','白银','黄金','铂金','钻石']

export function packForChat(n) {
  if (!Number.isInteger(n) || n < 1 || n > race.length) throw new RangeError('Invalid pack')
  const hand = decode(race[n - 1])
  const same = matchingPicks(hand)
  const cards = hand.map(({quality,position}, i) => ({
    pick: 'ABC'[i],
    en: qualities[quality] + ' ' + positions[position],
    zh: qualityZh[quality] + zh[position],
    bronze: quality === 0 ? positions[position] : null
  }))
  return {
    game: 'Celery Leaf Lab',
    pack: n, total: race.length,
    ...(n === 1 && {
      scoring: fixedRules,
      rules: 'Free practice. Explain the goal and information rules first. No wallet, rewards or sign-in. Keep one card per pack. Add only new Bronze positions. Show the three cards and wait for a choice before opening the next pack. Stop at 8/8 or after pack 14. Record your letters in chat.',
      rulesZh: '选牌前先说明计分和组别。免费练习，无需登录或钱包，无奖励。每包留一张，只有新青铜部位加分。展示三张卡，等玩家选择后再读下一包。集齐八个部位或开完第十四包就结束。字母记录留在聊天里。',
      goal: positions, goalZh: zh
    }),
    cards,
    ...(same.length > 0 && {sameAlbumSlot: same}),
    ...(n === 7 && {optionalHint: base + 'hint.txt'}),
    nextAfterPick: n < race.length ? base + (n + 1) + '.json' : null,
    ...(n >= 10 && {finish: {
      score: 'At 8/8 or after pack 14, stop. Report letters, packs used, unique Bronze parts out of 8 and any missing parts. More parts wins, then fewer packs.',
      scoreZh: '集齐或开完第 14 包时结束。报告字母串、开包数、集齐的青铜部位数和还缺的部位。先比部位数，再比谁用的包少。',
      share: 'Report your group with your letters. Compare blind, assisted, open-deck and replay results separately. The browser replay link is optional.',
      shareZh: '分享字母串时注明盲开、有提示、明牌或重玩。分组比较成绩。也可以自愿分享浏览器挑战链接。',
      compare: 'https://celery-web.github.io/leaf-lab/pack.html?race=14&lang=en#picks={letters}'
    }})
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(new URL('./deal/', import.meta.url), {recursive:true})
  for (let n = 1; n <= race.length; n++) {
    writeFileSync(new URL('./deal/' + n + '.json', import.meta.url), JSON.stringify(packForChat(n), null, 2) + '\n')
  }
}
