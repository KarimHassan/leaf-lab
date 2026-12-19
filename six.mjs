// A free comparison game using two fixed draw snapshots. No power, tier or
// price bonus, speed is a single comparison, and ties score zero.
import {leaf,bloom,parseStats} from './duel.mjs'
export const rivals=[leaf,bloom]
export const letters='ABC'

// Raw T1 examples selected for close calls, not a sample of the live odds.
// The role weights are in Root, Stem, Leaf, Heart, Seed, Bloom, Crown, Core order.
export const roles=[[200,500,300],[250,400,350],[250,250,500],[333,334,333],
  [300,300,400],[500,200,300],[450,350,200],[400,400,200]]
export function normalize([a,d,s]){
  const attack=Math.floor(1000*a/(a+d+s)), defense=Math.floor(1000*d/(a+d+s))
  return [attack,defense,1000-attack-defense]
}
const sample=(position,...raw)=>({position,raw,stats:normalize(raw)})
export const hands=[
  [sample(6,376,269,175),sample(7,354,305,112),sample(2,246,316,405)],
  [sample(5,433,147,366),sample(0,105,419,331),sample(1,232,326,353)],
  [sample(3,238,281,329),sample(4,205,205,410),sample(6,490,462,243)]
]

export function versus(stats){
  const gaps=rivals.map(base=>stats.map((v,i)=>v-base[i]))
  return {gaps,points:gaps.flat().filter(n=>n>0).length}
}
export function play(index,letter){
  const cards=hands[index]
  if(!Number.isInteger(index) || !cards || typeof letter!=='string' || !/^[ABC]$/.test(letter) || letter.length!==1)throw RangeError('pick')
  const scores=cards.map(c=>versus(c.stats).points)
  const winner=scores.indexOf(Math.max(...scores))
  const pick=letters.indexOf(letter)
  return {pick,winner,scores,...versus(cards[pick].stats)}
}

export function readShared(hash){
  if(!hash.startsWith('#stats='))return null
  return parseStats(hash.slice(7).split('-'))
}
export function sharedURL(stats,language='en'){
  if(!Array.isArray(stats)||!stats.every(Number.isInteger)||!parseStats(stats.map(String)))throw RangeError('stats')
  return 'https://celery-web.github.io/leaf-lab/six.html?lang='+(['zh','pt','id'].includes(language)?language:'en')+'#stats='+stats.join('-')
}
