import {race,decode,positions} from './pack.mjs?v=4'
const letters='ABC'
export const hands=race.map(decode)
// Each call deals from an empty album. An override changes just one decision.
export function run(override=null){
  if(override!==null && (typeof override!=='string' || !/^(?:[1-9]|1[0-4])[ABC]$/.test(override)))throw new TypeError('Expected a pack number and A, B or C')
  const at=override?Number(override.slice(0,-1)):0
  const kept=new Set()
  let picks=''
  for(const [i,hand] of hands.entries()){
    const next=hand.findIndex(c=>c.quality===0&&!kept.has(c.position))
    const pick=i+1===at?letters.indexOf(override.at(-1)):Math.max(0,next)
    const card=hand[pick]
    picks+=letters[pick]
    if(!card.quality)kept.add(card.position)
    if(kept.size===8)break
  }
  const missing=positions.flatMap((_,i)=>kept.has(i)?[]:[i])
  return {picks,missing,finish:missing.length?null:picks.length}
}

export function compare(override){
  const changed=run(override)
  const base=run()
  const turn=Number(override.slice(0,-1))
  const later=[...changed.picks].findIndex((pick,i)=>i>=turn&&pick!==base.picks[i])
  return {...changed,turn,firstChange:later<0?null:later+1}
}
