import {raceScore,compareRace} from './pack.mjs?v=4'

// Three complete runs submitted in the public ten-pack challenge.
export const seats = Object.freeze(['ACAAAACBBC','ACBCBACBBC','ACCACACBBC'])
export function fourth(code) {
  if (typeof code !== 'string' || !/^[ABC]{3}$/.test(code)) return null
  const picks = 'AC' + code + 'ACBBC'
  const {filled} = raceScore(picks)
  const splits = seats.map(s=>Array.from(s).filter((c,i)=>c!==picks[i]).length)
  // Compare only complete albums. A miss can otherwise appear to beat 14.
  const total = filled===8 ? [ ...seats, picks ].reduce((sum,a,i,all)=>
    sum + all.slice(0,i).reduce((n,b)=>n+compareRace(a,b).splits.length,0),0) : null
  return {picks,filled,splits,total}
}
