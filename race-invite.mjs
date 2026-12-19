import {runLabel,runGroup} from './race-group.mjs'
import {raceScore} from './pack.mjs?v=4'

// The same validated finish drives the clipboard, the rival banner and WebMCP.
// No claimed score, third-party URL or player identity is accepted.
export function invite(picks, lang='en', group) {
  const result = raceScore(picks)
  if (!result?.done) throw new Error('A completed Bronze run is required.')
  const {filled} = result
  const n = picks.length
  const locale = ['zh', 'ja'].includes(lang) ? lang : 'en'
  const t = (en, zh, ja) => locale === 'zh' ? zh : locale === 'ja' ? ja : en
  const mode=runGroup(group)
  const label=runLabel(mode,locale)
  const url = 'https://celery-web.github.io/leaf-lab/pack.html?race=14&lang=' + locale + (mode?'&group='+mode:'') + '#picks=' + picks
  const score = t(filled+'/8 in '+n+' packs', n+' 包 '+filled+'/8', n+'パックで'+filled+'/8')
  // Ten is optimal for this deck. The two packs without Bronze rule out nine.
  const target = filled < 8
    ? t(filled===7?'Can you fill all 8 slots?':'Can you get '+(filled+1)+'/8 or better?', '你能多集齐一个部位吗？', filled===7?'全8種を揃えられる？':(filled+1)+'種以上を集められる？')
    : n === 10
    ? t('Can you match 10 packs with different picks?', '用不同的选法，能在 10 包集齐吗？', '別の選び方で同じ10パックで揃えられる？')
    : t('Can you get 8/8 in '+(n-1)+' packs or fewer?', '你能在 '+(n-1)+' 包内集齐 8/8 吗？', (n-1)+'パック以内に8種を集められる？')
  const rules = t(
    'Same 14 packs. Keep one per pack. Collect more Bronze pieces. Fewer packs break ties. Compare within the same group. Free practice, no wallet or prizes.',
    '固定 14 包，每包选一张。同组先比青铜部位数，再比开包少。免费练习，无需钱包，没有奖励。',
    '固定の14パックで毎回1枚選びます。同じ区分でブロンズの種類数、次にパックの少なさで比較。無料練習。ウォレット不要、賞品なし。')
  return {url, target, group:mode, label, text:'Celery Leaf Lab · '+score+' · '+label+'\n'+target+' '+rules+'\n'+url}
}
