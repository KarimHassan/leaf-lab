import {pathToFileURL} from 'node:url'

// Offline practice only. With replacement, each position accounts for
// 6 of 80 equally likely outcomes in Bronze and 1 of 80 in Gold.
// Reduce a hand to two flags: does it contain a new Bronze, a new Gold?
const space = 80 ** 3
function weights(b, g, bronzeOnly) {
  const noB = 80 - 6 * (8 - b)
  const noG = 80 - (bronzeOnly ? 0 : 8 - g)
  const none = (noB + noG - 80) ** 3
  const bronze = noG ** 3 - none
  const gold = noB ** 3 - none
  return {none, bronze, gold, both:space - none - bronze - gold}
}
function table(finish, initial=0) {
  return Array.from({length:9}, (_,b) =>
    Array.from({length:9},(_,g) => b===8 || g===8 ? finish : initial))
}

// A pack with no useful card leaves the state unchanged. Move that term
// to the left so the other two states are ready in descending order.
export function expectedPacks() {
  const E=table(0)
  for(let b=7;b>=0;b--)for(let g=7;g>=0;g--) {
    const w=weights(b,g,false), B=E[b+1][g], G=E[b][g+1]
    E[b][g]=(space + w.bronze*B + w.gold*G + w.both*Math.min(B,G))/(space-w.none)
  }
  return E
}

// Compute the success probability for at most h future packs. The best
// action when both appear depends on how many packs remain after that draw.
export function byDeadline(h, bronzeOnly=false) {
  if(!Number.isInteger(h) || h<0 || h>100)throw new RangeError('Expected 0–100 packs')
  if(typeof bronzeOnly!=='boolean')throw new TypeError('Expected a boolean')
  let last=table(1)
  for(let n=0;n<h;n++) {
    const next=table(1)
    for(let b=0;b<8;b++)for(let g=0;g<8;g++) {
      const w=weights(b,g,bronzeOnly), B=last[b+1][g], G=last[b][g+1]
      next[b][g]=(w.none*last[b][g] + w.bronze*B + w.gold*G + w.both*Math.max(B,G))/space
    }
    last=next
  }
  return last
}

export function options(b, g, h) {
  if(![b,g].every(k=>Number.isInteger(k)&&k>=0&&k<8))
    throw new RangeError('Each collection must have 0–7 different positions')
  const E=expectedPacks(), P=byDeadline(h)
  return {
    bronze:{mean:E[b+1][g], probability:P[b+1][g]},
    gold:{mean:E[b][g+1], probability:P[b][g+1]}
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.table([1,5,6,10,11,12,14].map(h=>{
    const {bronze,gold}=options(4,6,h)
    return {remaining:h, bronzeMean:bronze.mean, goldMean:gold.mean,
      bronzeChance:bronze.probability, goldChance:gold.probability}
  }))
  console.table([10,14].map(n=>({packs:n, bronzeOnlyFromEmpty:byDeadline(n,true)[0][0]})))
}
