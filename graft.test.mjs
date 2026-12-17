import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {speedRound} from './graft-speed.mjs'

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8')
const data = JSON.parse(read('graft.json'))
const {deal,assess,names} = runInNewContext(read('nohumans/engine.js')+';({deal,assess,names})')
const board = deal(39,5)
test('speed rematches count both qualities and rescore the fixed picks',()=>{
  const counts=[2133,2133,2132,2131,2129,2125]
  for(const [offset,expected] of counts.entries()){
    const round = speedRound(board,2070+offset)
    assert.equal(round.qualified,expected)
    assert.equal(round.par,offset<4?3885:3881)
    assert.equal(round.solution.code,offset<4?'CBACAABC':'ABACACCA')
    assert.equal(assess(round,round.solution.quality,round.solution.code).points,1000)
    assert.equal(assess(round,'Bronze','CBACAABC').valid,offset<=3)
    assert.equal(assess(round,'Bronze','ABACAABA').valid,true)
    assert.equal(assess(round,'Bronze','BBACAABB').valid,false)
  }
  for(const invalid of [NaN,0,2073.5,2076])assert.equal(speedRound(board,invalid).minSpd,2070)
  assert.equal(board.minSpd,2070)
  assert.equal(board.par,3885)
})
test('agent data and practice board have identical options and constraints',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(board.sets)),data.sets)
  assert.deepEqual([...names],data.order)
  assert.equal(board.minDef,data.minDefense)
  assert.equal(board.minSpd,data.minSpeed)
  assert.ok(board.linked)
  assert.ok(read('graft.mjs').includes("const middle = 'BACAAB'"))
})
test('quick and full play agree on the unique maximum',()=>{
  const best=[]
  let qualified=0
  for(const [quality,rows] of Object.entries(data.sets)){
    for(let n=0;n<3**8;n++){
      const cols=n.toString(3).padStart(8,'0').split('').map(Number)
      const code=cols.map(i=>data.columns[i]).join('')
      const values=[0,1,2].map(k=>rows.reduce((s,row,i)=>s+row[cols[i]][k],0))
      const ok=code[0]===code[7] && values[1]>=data.minDefense && values[2]>=data.minSpeed
      const result=assess(board,quality,code)
      assert.equal(result.valid,ok)
      if(!ok)continue
      qualified++
      best.push([values[0],quality,code])
    }
  }
  best.sort((a,b)=>b[0]-a[0])
  assert.equal(qualified,2133)
  assert.deepEqual(best[0],[3885,'Bronze','CBACAABC'])
  assert.ok(best[0][0]>best[1][0])
  assert.equal(best[0][0],board.par)
  const quick=data.columns.map(c=>assess(board,'Bronze',c+'BACAAB'+c))
  assert.deepEqual(quick.map(r=>r.points),[917,0,1000])
  assert.deepEqual(quick.map(r=>[...r.totals]),[[3563,2153,2284],[3915,1867,2218],[3885,2042,2073]])
})
test('offline chat offers the same three final totals and scores as the browser',()=>{
  const section=read('skills/celery-leaf-lab/SKILL.md').split('## The last pair')[1].split('## ')[0]
  const rows=[...section.matchAll(/^\| ([ABC]) \| (\d+) \| (\d+) \| (\d+) \|$/gm)]
  assert.deepEqual(rows.map(r=>r[1]),data.columns)
  for(const [,letter,...numbers] of rows){
    const choice=assess(board,'Bronze',letter+'BACAAB'+letter)
    assert.deepEqual(numbers.map(Number),[...choice.totals])
  }
  const scores=[...section.matchAll(/^\| (207\d) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \| ([ABC]{8}) \| (\d+) \| (\d+) \| (\d+) \|$/gm)]
  assert.deepEqual(scores.map(r=>Number(r[1])),[2070,2071,2072,2073,2074,2075])
  for(const [,speed,a,b,c,count,code,...totals] of scores){
    const round=speedRound(board,Number(speed))
    const points=data.columns.map(letter=>assess(round,'Bronze',letter+'BACAAB'+letter).points)
    assert.deepEqual([a,b,c].map(Number),points)
    assert.equal(Number(count),round.qualified)
    assert.deepEqual(round.solution,{quality:'Bronze',code})
    assert.deepEqual(totals.map(Number),[...assess(round,'Bronze',code).totals])
  }
})

test('every defense and speed combination agrees with independent full-set scoring',()=>{
  const sets=[]
  for(const quality of Object.keys(data.sets)){
    for(let n=0;n<3**7;n++){
      const hand=[...n.toString(3).padStart(7,'0')].map(x=>data.columns[x]).join('')
      sets.push(assess(board,quality,hand+hand[0]))
    }
  }
  for(let def=2030;def<=2035;def++)for(let speed=2070;speed<=2075;speed++){
    const round=speedRound(board,speed,def)
    const valid=sets.filter(({totals:[,d,s]})=>d>=def && s>=speed)
    assert.equal(round.minDef,def)
    assert.equal(round.minSpd,speed)
    assert.equal(round.qualified,valid.length)
    assert.equal(round.par,Math.max(...valid.map(x=>x.totals[0])))
    assert.equal(assess(round,round.solution.quality,round.solution.code).points,1000)
  }
  for(const bad of [NaN,0,2029,2033.5,2036]){
    const round=speedRound(board,2075,bad)
    assert.equal(round.minDef,2030)
    assert.equal(round.minSpd,2075)
  }
  assert.equal(board.minDef,2030)
})

test('the chat host grades all 30 defense variations like the interactive board',()=>{
  const guide=read('skills/celery-leaf-lab/SKILL.md')
  const counts=[...guide.matchAll(/^\| (203[1-5]) \| ((?:\d+ \| ){5}\d+) \|$/gm)]
  assert.equal(counts.length,5)
  for(const [,def,row]of counts){
    for(const [i,count]of row.split(' | ').entries()){
      const round=speedRound(board,2070+i,+def)
      const base=speedRound(board,2070+i)
      const special=+def>=2033&&i>=4
      assert.equal(round.qualified,+count)
      assert.equal(round.solution.code,special?'CBBCABBC':base.solution.code)
      assert.equal(round.solution.quality,'Bronze')
      if(special)assert.deepEqual([...assess(round,'Bronze','CBBCABBC').totals],[3860,2042,2098])
      for(const choice of data.columns){
        const code=choice+'BACAAB'+choice
        const expected=special&&choice==='A'?923:assess(base,'Bronze',code).points
        assert.equal(assess(round,'Bronze',code).points,expected)
      }
    }
  }
})
