// This practice comparison uses displayed numbers only. Anyone can share a hypothetical build.
export const leaf = Object.freeze([250,156,594])
export const bloom = Object.freeze([458,326,388])

export function parseStats(fields) {
  if (!Array.isArray(fields) || fields.length !== 3) return null
  const out = []
  for (const field of fields) {
    if (typeof field !== 'string' || !/^[1-9][0-9]{0,4}$/.test(field) || Number(field)>65535) return null
    out.push(Number(field))
  }
  return out
}
export function readChallenge(hash) {
  return hash.startsWith('#stats=') ? parseStats(hash.slice(7).split('-')) : null
}
export function compare(stats, rival) {
  const delta = stats.map((value,i) => value-rival[i])
  const ahead = delta.filter(d=>d>0).length
  const behind = delta.filter(d=>d<0).length
  return {delta, ahead, behind, total:stats.reduce((sum,n)=>sum+n,0)}
}

export function canBeat(rival) {
  const [a,d,s]=rival
  return s<65535 && ((a>=3 && d<65535) || (d>=3 && a<65535))
}
