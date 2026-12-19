// The practice build has 1,000 points. The two opponents need not have the same
// budget. A public card or copied stat line can be stronger than the practice cap.
import {bloom, leaf, movePoint, parseStats} from './duel.mjs'

export const budget = 1000
export const garden = [leaf, bloom]
export const table = [[600,100,300], [100,500,400]]
export const validStatLine = t => Array.isArray(t) && t.length===3 && [0,1,2].every(i =>
  Number.isInteger(t[i]) && t[i] >= 1 && t[i] <= 65535)
export const validBoard = rivals => Array.isArray(rivals) && rivals.length===2 &&
  validStatLine(rivals[0]) && validStatLine(rivals[1])
export const validBuild = v => validStatLine(v) && v[0]+v[1]+v[2]===budget

// Fragments are not sent to a server. Whitelist the six numbers only.
export function boardFrom(hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#vs=') || hash.length>39) return null
  const sides = hash.slice(4).split('~')
  if (sides.length !== 2) return null
  const board = sides.map(s=>parseStats(s.split('-')))
  return validBoard(board) ? board : null
}
export function boardHash(rivals) {
  if (!validBoard(rivals)) throw RangeError('rivals')
  return '#vs='+rivals.map(v=>v.join('-')).join('~')
}
export function shareBoard(rivals, language) {
  const lang = ['zh','pt','id'].includes(language) ? language : 'en'
  return 'https://celery-web.github.io/leaf-lab/hold.html?lang='+lang+boardHash(rivals)
}

// Count a win only if the player is faster and leads on attack or defense.
export function duel([a,d,s], [ra,rd,rs]) {
  return s>rs && (a>ra || d>rd)
}
export function grade(rivals,build) {
  if (!validBoard(rivals) || !validBuild(build)) throw RangeError('invalid position')
  const against = v=>rivals.map(other=>duel(v,other))
  const before = against(build), moves = []
  for (const from of [0,1,2]) for (const to of [0,1,2]) {
    const after = movePoint(build,from,to)
    if (after) moves.push({from,to,after,wins:against(after)})
  }
  const failed = moves.find(m=>m.wins.includes(false))
  return {before,moves,failed,holds:before.every(Boolean) && !failed}
}

// With speed protected, each rival needs one other lead. Two one-point
// leads also suffice because a single move can reduce only one of them.
// For a fixed attack, every defense from dMin through dMax works.
export function solve(rivals) {
  if (!validBoard(rivals)) throw RangeError('rivals')
  const speed = Math.max(rivals[0][2],rivals[1][2])+2
  let count=0, best=null
  for (let a=1;a<budget-speed;a++) {
    let dMin=1
    for (const [ra,rd] of rivals) {
      if (a<=ra) dMin=Math.max(dMin,rd+2)
      else if (a===ra+1) dMin=Math.max(dMin,rd+1)
    }
    const dMax=budget-speed-a
    if (dMin<=dMax) {
      count+=dMax-dMin+1
      best=[a,dMin,budget-a-dMin]
    }
  }
  return {count,best}
}
