import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {table,garden,boardFrom,boardHash,shareBoard,validBuild,validBoard,solve,grade} from './hold.mjs'
import {labels} from './hold-words.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
test('hold: published text challenge matches both practice boards and carries no solution',()=>{
  const spec=JSON.parse(read('hold.json'))
  assert.deepEqual(spec.boards.map(x=>x.rivals),[table,garden])
  for(const k of ['answer','best','count','solution'])assert.equal(k in spec,false)
  for(const translations of Object.values(labels)){
    assert.equal(translations.length,4)
    assert(translations.every(v=>v&&v.length))
  }
  for(const file of ['llms.txt','README.md','sitemap.xml'])assert(read(file).includes(spec.game))
})
test('hold: one-point loss and before-move failures have different witnesses',()=>{
  const failure=grade(table,[498,101,401])
  assert.deepEqual(failure.before,[true,true])
  assert.equal(failure.holds,false)
  assert.deepEqual(failure.failed,{from:1,to:0,after:[499,100,401],wins:[false,true]})
  const tie=grade(table,[500,100,400])
  assert.deepEqual(tie.before,[false,false])
  const win=grade(table,[496,102,402])
  assert(win.holds)
  assert.equal(win.moves.length,6)
  assert(win.moves.every(v=>v.wins.every(Boolean)))
  assert(grade(table,[450,135,415]).holds)
  const edge=grade([[1,1,1],[1,1,1]],[1,3,996])
  assert.equal(edge.moves.length,4)
  assert(edge.moves.every(v=>v.after.every(n=>n>0)))
  assert.equal(edge.holds,true)
})
test('hold: all legal positions checked against an independent transfer search',()=>{
  // Try every initial triple and direct transfer. Do not call grade or the solver during enumeration.
  function exhaustive(rivals){
    let count=0,best=null
    const wins=(a,d,s)=>s>rivals[0][2] && s>rivals[1][2] &&
      (a>rivals[0][0] || d>rivals[0][1]) && (a>rivals[1][0] || d>rivals[1][1])
    for(let a=1;a<999;a++)for(let d=1;d<1000-a;d++){
      const s=1000-a-d
      if(!wins(a,d,s))continue
      if(a>1&&(!wins(a-1,d+1,s)||!wins(a-1,d,s+1)))continue
      if(d>1&&(!wins(a+1,d-1,s)||!wins(a,d-1,s+1)))continue
      if(s>1&&(!wins(a+1,d,s-1)||!wins(a,d+1,s-1)))continue
      count++
      if(!best||best[0]<a)best=[a,d,s]
    }
    return {count,best}
  }
  for(const rivals of [table,garden,[[2,2,996],[2,2,996]],[[1,1,994],[2,1,994]],
    [[400,99,122],[170,33,162]], [[700,620,65],[399,333,150]],
    [[65535,1,200],[2,65430,301]],[[1,1,1],[1,1,1]]]){
    const actual=solve(rivals)
    assert.deepEqual(actual,exhaustive(rivals),JSON.stringify(rivals))
    if(actual.best)assert(grade(rivals,actual.best).holds)
  }
  assert.deepEqual(solve(table),{best:[496,102,402],count:82866})
  assert.deepEqual(solve(garden),{best:[76,328,596],count:2926})
  assert.deepEqual(solve([[2,2,996],[2,2,996]]),{best:null,count:0})
  // Both 1-point leads hold together. A transfer cannot wipe out both at once.
  assert(grade([[399,199,396],[399,199,396]],[400,200,400]).holds)
})
test('hold: links carry only opponents and language, and reject extra data',()=>{
  const high=[[65535,65535,65535],[65535,65535,65535]]
  for(const b of [table,garden,high])assert.deepEqual(boardFrom(boardHash(b)),b)
  for(const h of [null,'','#vs=1-2-3','#vs=01-2-3~4-5-6','#vs=1-2-3~4-5-0','#vs=1-2-3~4-5-6&wallet=x',
    '#vs=1-2-3~4-5-65536','#vs=1-2-3~4-5-6~1-1-2','#vs=1-2-3~4-5-6\n','#vs=1-2-3~4-5-6#score=99']){
    assert.equal(boardFrom(h),null,h)
  }
  assert.equal(shareBoard(table,'pt'),'https://celery-web.github.io/leaf-lab/hold.html?lang=pt#vs=600-100-300~100-500-400')
  assert.equal(shareBoard(table,'id&bad=1'),shareBoard(table,'en'))
  assert.equal(validBuild([1,0,999]),false)
  assert.equal(validBoard([[1,,1],[2,1,2]]),false)
  assert.throws(()=>grade(table,[200,700,110]),RangeError)
  assert.throws(()=>solve([[1,2,3]]),RangeError)
  assert.throws(()=>boardHash([[2,3,4],[2,-3,4]]),RangeError)
})
