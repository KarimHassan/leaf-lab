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
