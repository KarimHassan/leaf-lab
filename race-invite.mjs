import {raceScore} from './pack.mjs?v=4'

// The same validated finish drives the clipboard, the rival banner and WebMCP.
// No claimed score, third-party URL or player identity is accepted.
export function invite(picks, lang='en') {
  const result = raceScore(picks)
  if (!result?.done) throw new Error('A completed Bronze run is required.')
  const {filled} = result
  const n = picks.length
  const locale = ['zh', 'ja'].includes(lang) ? lang : 'en'
  const t = (en, zh, ja) => locale === 'zh' ? zh : locale === 'ja' ? ja : en
  const url = 'https://celery-web.github.io/leaf-lab/pack.html?race=14&lang=' + locale + '#picks=' + picks
  const score = t(filled+'/8 in '+n+' packs', n+' 包 '+filled+'/8', n+'パックで'+filled+'/8')
  // Ten is optimal for this deck. The two packs without Bronze rule out nine.
  const target = filled < 8
    ? t(filled===7?'Can you fill all 8 slots?':'Can you get '+(filled+1)+'/8 or better?', '你能多集齐一个部位吗？', filled===7?'全8種を揃えられる？':(filled+1)+'種以上を集められる？')
    : n === 10
    ? t('Can you match 10 packs with different picks?', '用不同的选法，能在 10 包集齐吗？', '別の選び方で同じ10パックで揃えられる？')
    : t('Can you get 8/8 in '+(n-1)+' packs or fewer?', '你能在 '+(n-1)+' 包内集齐 8/8 吗？', (n-1)+'パック以内に8種を集められる？')
  const rules = t(
    'Same hands. Keep one card per pack to collect eight different Bronze pieces. Free practice, no wallet or prizes.',
    '同样的牌序，每包选一张，集齐八个青铜部位。免费练习，无需钱包，没有奖励。',
    '同じカードで勝負。毎回1枚を選んでブロンズ全8種を集めよう。無料練習。ウォレット不要、賞品なし。')
  return {url, target, text:'Celery Leaf Lab · '+score+'\n'+target+' '+rules+'\n'+url}
}
