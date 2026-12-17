// Standard round 1 v1, BSC block 139608474. Only quality and position are modeled.
export const qualities=['Bronze','Silver','Gold','Platinum','Diamond']
export const positions=['Root','Stem','Leaf','Heart','Seed','Bloom','Crown','Core']
export const weights=[60,25,10,4,1]
export function card(n){
  if(!Number.isInteger(n)||n<0||n>799)throw new Error('Expected a code from 000 to 799')
  let r=Math.floor(n/8),quality=0
  while(r>=weights[quality])r-=weights[quality++]
  return {quality,position:n%8}
}
export function decode(code){
  if(typeof code!=='string'||!/^([0-7]\d\d-){2}[0-7]\d\d$/.test(code))return null
  return code.split('-').map(x=>card(Number(x)))
}
export function deal(sample=()=>crypto.getRandomValues(new Uint16Array(1))[0]){
  return Array.from({length:3},()=>{
    let n
    do { n=sample() } while(n>=64800)
    return String(n%800).padStart(3,'0')
  }).join('-')
}
export function add(collection,c){
  const key=c.quality*8+c.position
  return new Set([...collection,key])
}
export function album(collection,q){
  return positions.map((_,i)=>collection.has(q*8+i))
}

// Replays compare letters, but equal cards fill the very same album slot.
export function matchingPicks(cards){
  return cards.flatMap((c,i)=>cards.some((other,j)=>
    i!==j && c.quality===other.quality && c.position===other.position
  )?['ABC'[i]]:[])
}

// A curated sequence so friends can compare strategies on identical hands.
export const race=Object.freeze([
  '002-485-742','317-148-360','756-772-559','300-163-036','728-612-588',
  '289-689-348','468-048-463','565-187-769','441-389-018','251-657-414',
  '197-132-051','747-757-276','724-612-542','033-232-707'
])
export function raceScore(picks){
  if(typeof picks!=='string'||picks.length>race.length||/[^ABC]/.test(picks))return null
  let set=new Set()
  for(const [i,c] of Array.from(picks).entries()){
    if(album(set,0).every(Boolean))return null
    set=add(set,decode(race[i])['ABC'.indexOf(c)])
  }
  const filled=album(set,0).filter(Boolean).length
  return {filled,done:filled===8||picks.length===race.length}
}

// Only a finished sequence can be a target. Never accept a claimed score.
export function sharedRace(hash){
  if(typeof hash!=='string'||!hash.startsWith('#picks='))return null
  const picks=hash.slice(7)
  const score=raceScore(picks)
  return score?.done?{picks,filled:score.filled}:null
}

export function compareRace(mine,other){
  const a=raceScore(mine),b=raceScore(other)
  if(!a?.done||!b?.done)return null
  const splits=[]
  for(let i=0;i<Math.min(mine.length,other.length);i++){
    if(mine[i]!==other[i])splits.push(i+1)
  }
  return {first:splits[0]??null,splits,lead:Math.sign((a.filled-b.filled)||(other.length-mine.length))}
}
