// The letters prove a score, not which information the player saw.
// Keep play groups self-reported, separate from score calculation.
const labels = {
  blind: ['Blind', '盲开', '初見'],
  hint: ['With hints', '有提示', 'ヒントあり'],
  open: ['Open deck', '明牌', '全公開'],
  replay: ['Replay', '重玩', '再挑戦']
}
const groups = Object.keys(labels)
export function runLabel(value, lang='en') {
  const entry = groups.includes(value) ? labels[value] : ['Unclassified','未标明','未申告']
  return entry[lang==='zh' ? 1 : lang==='ja' ? 2 : 0]
}
export function runGroup(value) {
  return groups.includes(value) ? value : null
}
export function includeInfo(current, seen) {
  if (!runGroup(current) || !runGroup(seen)) throw new TypeError('Unknown practice group')
  return groups[Math.max(groups.indexOf(current),groups.indexOf(seen))]
}

export const fixedRules = {
  score: 'Fixed 14-pack Bronze puzzle. More distinct Bronze positions win. Fewer packs break ties. Ten is a stretch goal. Continue until 8/8 or pack 14.',
  play: 'Blind means your first attempt, viewing only past and current hands. A hint or visible rival pick means assisted. Future hands mean open deck. Prior attempts mean replay. Compare only within the same group. Groups are self-reported.',
  scoreZh: '固定 14 包。先比不同青铜部位数，再比包数少。10 包是加码目标，集齐 8 个或选完 14 包才结束。',
  playZh: '首次只看当前和已选的包算盲开。看提示或对手选择算有提示，预读后续包算明牌，玩过后再来算重玩。按实际情况报组别，只在同组比成绩。'
}
