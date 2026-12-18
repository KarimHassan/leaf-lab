import {bloom,leaf,pairScore} from './duel.mjs'

export const sum = values => values.reduce((a,b)=>a+b,0)
const max = 65535

export function readStart(hash) {
  if(!hash.startsWith('#start=')) return null
  const parts=hash.slice(7).split('-')
  if(parts.length!==3 || !parts.every(x=>/^(0|[1-9][0-9]{0,4})$/.test(x) && Number(x)<=max)) return null
  const start=parts.map(Number)
  return sum(start)>0 ? start : null
}

// Bloom dominates the Leaf on both non-speed stats. To beat them both,
// clear the faster speed and either of Bloom's other two stats.
const speed=Math.max(bloom[2],leaf[2])+1
const targets=[[bloom[0]+1,1,speed],[1,bloom[1]+1,speed]]

// For any feasible target, the deficits can be borrowed from the surplus.
// A point transferred once counts once, not twice (one plus and one minus).
const cost=(start,end)=>sum(end.map((v,i)=>Math.max(0,v-start[i])))
export const minimum=start=>Math.min(...targets.filter(t=>sum(t)<=sum(start)).map(t=>cost(start,t)))
export const shortfall=start=>Math.max(0,Math.min(...targets.map(sum))-sum(start))

export function score(start,trial) {
  if(!Array.isArray(trial) || trial.length!==3 ||
    !trial.every(n=>Number.isInteger(n) && n>=1 && n<=max) || sum(trial)!==sum(start)) return null
  const {wins}=pairScore(trial)
  const moved=cost(start,trial)
  return {wins,moved,optimal:wins.every(Boolean) && moved===minimum(start)}
}

// Assign a new value while keeping the total fixed. Borrow from the chosen
// donor first and leave the third stat alone until a limit is reached.
export function adjust(stats,index,value,donor){
  if(!Number.isInteger(value)||![0,1,2].includes(index)||![0,1,2].includes(donor)||donor===index) return null
  const other=3-index-donor
  const out=stats.slice()
  const clamp=(v,min,limit)=>Math.min(Math.max(min,v),limit)
  const total=sum(stats)
  if(total<3) return null
  out[index]=clamp(value,Math.max(1,total-2*max),Math.min(max,total-2))
  const left=total-out[index]
  out[other]=clamp(stats[other],Math.max(1,left-max),Math.min(max,left-1))
  out[donor]=left-out[other]
  return out
}
