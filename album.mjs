// A free cover vote and a separate public record of settled draws.
export const opens='2026-12-19T11:00:00Z'
export const closes='2026-12-20T01:30:00Z'
export const start=Date.parse(opens)/1000
export const end=Date.parse(closes)/1000
export const positions=['Root','Stem','Leaf','Heart','Seed','Bloom','Crown','Core']
export const zh=['根','茎','叶子','心','种子','花朵','冠','核心']
export const grades=['Bronze','Silver','Gold','Platinum','Diamond']
export const page='https://celery-web.github.io/leaf-lab/album.html'
export const issueNumber=1
export const issue='https://github.com/celery-web/leaf-lab/issues/'+issueNumber
export function slot(text){
  if(typeof text!=='string') return -1
  const value=text.trim().toLowerCase()
  return positions.findIndex((name,i)=>value===name.toLowerCase() || value===zh[i])
}
export const phase=t=>t<start?'before':t<end?'open':'closed'
export function pickUrl(i,locale){
  if(!positions[i] || !Number.isInteger(i))throw Error('invalid pick')
  return page+'?lang='+(locale==='zh'?'zh':'en')+'#pick='+positions[i].toLowerCase()
}
export function leaders(counts){
  if(!Array.isArray(counts)||counts.length!==8||counts.some(n=>!Number.isSafeInteger(n)||n<0))throw Error('invalid count')
  const high=Math.max(...counts)
  return counts.flatMap((n,i)=>n && n===high?[i]:[])
}
export function validate(board){
  if(!board || board.opens!==opens || board.closes!==closes ||
    !Number.isSafeInteger(board.through)||board.through<=0||
    !Number.isSafeInteger(board.observed)||board.observed<=0||
    !Number.isSafeInteger(board.settled)||board.settled<0||
    !Array.isArray(board.first)||board.first.length>8||board.first.length>board.settled||
    Boolean(board.first.length)!==Boolean(board.settled)||
    (board.observed<start && board.settled)||
    typeof board.complete!=='boolean'||board.complete!==(board.observed>=end))
    throw Error('invalid board')
  let last=0n
  const seen=new Set()
  for(const item of board.first){
    const {id,quality,position}=item
    if(typeof id!=='string'||!/^[1-9][0-9]{0,19}$/.test(id)||BigInt(id)<=last||
      !Number.isInteger(quality)||!grades[quality]||!Number.isInteger(position)||!positions[position]||
      seen.has(position)||Object.keys(item).sort().join()!=='id,position,quality') throw Error('invalid card')
    last=BigInt(id)
    seen.add(position)
  }
  if(!Number.isSafeInteger(board.ballotsThrough)||board.ballotsThrough<=0||
    (board.ballotsThrough<start && board.votes?.some(n=>n))) throw Error('invalid ballot timestamp')
  if(board.bolt!==null && (typeof board.bolt!=='string'||!/^[A-Za-z0-9_-]{12}$/.test(board.bolt))) throw Error('invalid thread')
  leaders(board.votes)
  return board
}
