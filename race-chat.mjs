import {decode,positions,race,sharedRace} from './pack.mjs?v=4'

// Each row is one hand. Only Bronze positions affect the result. A dash
// keeps the letter index intact without giving a different quality credit.
export function challenge(locale) {
  const labels = locale==='zh' ? ['根','茎','叶子','心','种子','花朵','冠','核心']
    : locale==='ja' ? ['根','茎','葉','ハート','種','花','王冠','コア'] : positions
  const task = {
    zh:'和我比一局 Celery 青铜集卡。本局为明牌组，可以查看全部 14 包。只在聊天里玩，无需工具或钱包。从空图鉴开始，按顺序每行选一张（左 A、中 B、右 C）。尽量早集齐八个不同的青铜部位。重复和横线不加分，也要选一个字母。集齐或选完 14 行立即结束。只回答连续的大写字母，不加标点。',
    ja:'Celery のブロンズ集めで勝負しよう。全公開の区分で、全14パックの先読みができます。チャットだけで遊び、ツールやウォレットは不要。空の図鑑から順に毎行1枚（左A、中央B、右C）を選んで、最少の手数でブロンズ全8種を揃えて。重複と「-」は加点なしでも1枚を選ぶ。8種揃うか14行目を選んだ時点で終了。回答は選んだ大文字の列だけで、空白や記号は入れないで。'
  }[locale] || 'Race me in Celery. Open deck. You may plan with all 14 fixed hands. More distinct Bronze positions win. Fewer packs break ties. Play in chat only. No tools or wallet needed. Start empty. Pick one card per row in order (A left, B middle, C right). Collect all eight distinct Bronze parts as early as possible. Duplicates and dashes add nothing, but still take a pick. Stop immediately at eight parts or after row 14. Reply only with your uppercase letters in order, without spaces.'
  const hands=race.map((h,i)=>(i+1)+'. '+decode(h).map(c=>c.quality===0?labels[c.position]:'-').join(' / '))
  return [task,'A / B / C',...hands].join('\n')
}

export function opponent(value) {
  if(typeof value!=='string'||value.length>64||/[^abcABC\s]/.test(value))return null
  return sharedRace('#picks='+value.replace(/\s/g,'').toUpperCase())
}
