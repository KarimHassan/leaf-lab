import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {picture} from './pack-art.mjs'
import {qualities,positions,weights,card,decode,deal,album,add,race,raceScore,sharedRace,compareRace} from './pack.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const spec=JSON.parse(read('pack.json'))
test('a shared run can reveal only the current rival pick, by consent',async()=>{
  const {runInNewContext}=await import('node:vm')
  const js=read('pack-page.mjs'),markup=read('pack.html')
  const ui=Object.fromEntries(['pace','pace-toggle','pace-pick','pace-label'].map(k=>[k,{}]))
  const ctx={$:k=>ui[k],text:(k,label)=>{ui[k].textContent=label},t:en=>en,round:1,done:()=>false}
  const refresh=()=>ui['pace-toggle'].onchange()
  assert.match(markup,/<div id="pace" hidden>/)
  assert.doesNotMatch(markup.match(/<input[^>]+id="pace-toggle"[^>]*>/)[0],/checked/)
  runInNewContext('let rival=null;'+js.slice(js.indexOf('function setRival('),js.indexOf('function compare(')),ctx)
  refresh()
  assert.equal(ui.pace.hidden,true)
  ctx.setRival(sharedRace('#picks=AAAAAABBACAAAA'))
  refresh()
  assert.equal(ui.pace.hidden,false)
  assert.equal(ui['pace-pick'].textContent,'')
  ui['pace-toggle'].checked=true
  for(const [i,letter] of [...'AAAAAABBACAAAA'].entries()){
    ctx.round=i+1
    refresh()
    assert.equal(ui['pace-pick'].textContent,'Pack '+ctx.round+' · '+letter)
  }
  ctx.setRival(sharedRace('#picks=ACAAAACBBC'))
  assert.equal(ui['pace-toggle'].checked,false)
  refresh()
  assert.equal(ui.pace.hidden,true)
  assert.equal(ui['pace-pick'].textContent,'')
  ctx.round=10
  ctx.done=()=>true
  ui['pace-toggle'].checked=true
  refresh()
  assert.equal(ui.pace.hidden,true)
  assert.equal(ui['pace-pick'].textContent,'')
})
test('pack two preview matches the fixed Bronze deck',()=>{
  const hands=race.map(code=>decode(code).filter(c=>c.quality===0).map(c=>positions[c.position]))
  const packsWith=name=>hands.flatMap((cards,i)=>cards.includes(name)?[i+1]:[])
  assert.deepEqual(hands[1],['Bloom','Seed','Root'])
  assert.deepEqual(hands[6],['Seed','Root','Core'])
  assert.deepEqual(packsWith('Core'),[7])
  assert.deepEqual(packsWith('Root'),[2,7,14])
})
test('the second pack preview stops at seven, including in Chinese and Japanese',()=>{
  const hints=Array.from(read('pack-page.mjs').matchAll(/text\('clue',t\(([^)]+)\)\)/g),m=>m[1])
  assert.equal(hints.length,2)
  for(const part of ['Seed','Root','Core','种子','根','核心','種','コア']){
    assert(hints[0].includes(part))
  }
  assert.equal(hints[0].match(/7/g)?.length,3)
  assert.doesNotMatch(hints[0],/14|fourteen|十四/i)
  assert.equal(hints[1].match(/14/g)?.length,3)
  assert.match(hints[1],/Root.*14/)
})
test('all 800 codes have exact weights at each position',()=>{
  assert.deepEqual([spec.qualities,spec.positions,spec.percent],[qualities,positions,weights])
  const counts=qualities.map(()=>positions.map(()=>0))
  for(let i=0;i<800;i++){
    const c=card(i)
    counts[c.quality][c.position]++
  }
  assert.deepEqual(counts,weights.map(w=>Array(8).fill(w)))
  for(const i of [-1,0.8,800,NaN])assert.throws(()=>card(i))
})
test('shared example matches the agent file and artwork',()=>{
  const hand=decode(new URL(spec.example.play).hash.slice(1))
  assert.deepEqual(hand.map(c=>qualities[c.quality]+' '+positions[c.position]),spec.example.hand)
  for(const c of hand.slice(0,2)){
    const svg=decodeURIComponent(picture(c.quality,c.position).split(',')[1])
    assert.equal(svg,read(positions[c.position].toLowerCase()+'.svg').trim().replace(/<title>.*?<\/title>/,''))
  }
  assert.equal(new Set(qualities.flatMap((_,i)=>positions.map((_,j)=>picture(i,j)))).size,40)
})
test('rejection sampling and invalid pack codes',()=>{
  const samples=[65535,64800,64799,800,0]
  assert.equal(deal(()=>samples.shift()),'799-000-000')
  for(const s of [null,'','%23','800-000-000','1-2-3','003-003-003-001','000-001-002\n','420-500-799?x']){
    assert.equal(decode(s),null)
  }
})
test('a duplicate never advances a set and collections stay separate',()=>{
  let set=new Set()
  for(let i=0;i<7;i++)set=add(set,card(i))
  const alt=add(add(set,card(8)),card(487))
  assert.equal(alt.size,8)
  assert.deepEqual(album(alt,0),[true,true,true,true,true,true,true,false])
  assert.deepEqual(album(alt,1),[false,false,false,false,false,false,false,true])
  assert(album(add(alt,card(7)),0).every(Boolean))
  assert.equal(set.size,7)
})

test('offline draft agrees with all quality bands and has one winning pair',()=>{
  const skill=read('skills/celery-leaf-lab/SKILL.md')
  const bands=[...skill.matchAll(/(\d{3})–(\d{3}) ([A-Za-z]+)/g)]
  assert.equal(bands.length,5)
  for(let n=0;n<800;n++){
    assert.deepEqual(bands.filter(([,l,h])=>n>=Number(l)&&n<=Number(h)).map(x=>x[3]),[qualities[card(n).quality]])
  }
  const rows=skill.split('\n').filter(s=>s.match(/^\| [12] \| \d{3}-/))
  assert.equal(rows.length,2)
  const hands=rows.map((line,i)=>{
    const [,turn,code,...rest]=line.split('|').map(s=>s.trim())
    const hand=decode(code)
    assert.equal(Number(turn),i+1)
    assert.deepEqual(hand.map(c=>qualities[c.quality]+' '+positions[c.position]),rest.slice(0,3))
    return hand
  })
  const start=new Set([0,1,3,5,6,7])
  const wins=[]
  for(const [i,c] of hands[0].entries())for(const [j,d] of hands[1].entries()){
    if(album(add(add(start,c),d),0).every(Boolean))wins.push('ABC'[i]+'ABC'[j])
  }
  assert.deepEqual(wins,['AB'])
})

test('fixed race is solvable in ten hands, with replayable late and losing routes',()=>{
  assert.equal(race.length,14)
  assert.deepEqual(race,spec.bronzeChallenge.packs)
  let states=new Map([[0,'']])
  const winning=[]
  for(const [i,code] of race.entries()){
    const next=new Map()
    for(const [mask,path] of states)for(const [j,c] of decode(code).entries()){
      const m=mask|(c.quality===0?1<<c.position:0)
      const seq=path+'ABC'[j]
      const result=raceScore(seq)
      assert.equal(result.filled,m.toString(2).replace(/0/g,'').length)
      assert.equal(result.done,m===255||i===13)
      if(m===255)winning.push(seq)
      else next.set(m,seq)
    }
    states=next
  }
  assert.equal(winning[0].length,10)
  assert(winning.some(seq=>seq.length===14))
  assert.deepEqual(raceScore('A'.repeat(14)),{filled:5,done:true})
  for(const s of ['AA0',null,'C'.repeat(15),winning[0]+'A'])assert.equal(raceScore(s),null)
})

test('the fee shortcut preserves the shared hand and review links open separately',()=>{
  const page=read('pack.html')
  const ids=Array.from(page.matchAll(/\bid="([^"]+)"/g),m=>m[1])
  assert.equal(new Set(ids).size,ids.length)
  assert.match(page,/<div id="first-look" hidden>/)
  assert.match(page,/<div id="offer-link">\s*<div id="review">\s*<div class="actions"><a id="game"/)
  assert.match(page,/<button id="fees" type="button" aria-controls="live-offer" hidden>/)
  assert.match(page,/<aside id="live-offer" aria-labelledby="live" tabindex="-1">/)
  for(const html of [page,read('zh/index.html')]){
    const links=html.match(/<a [^>]*href="(?:https:\/\/app\.celery\.trade\/(?:draw|agents)|(?:\.\.\/)?offer\.html)[^>]*>/g)
    const expected = 3
    assert.equal(links.length,expected)
    assert.equal(links.filter(l=>l.includes('href="https://app.celery.trade/draw"')).length,1)
    assert.equal(new Set(links.map(link=>link.match(/href="([^"]+)"/)[1])).size,expected)
    assert(links.some(link=>link.includes('href="'+spec.liveGame.offer+'"')))
    for(const link of links){
      assert.match(link,/target="_blank"/)
      assert.match(link,/rel="noopener noreferrer"/)
    }
  }
})

test('players can start with an example before sharing a public address',()=>{
  const offer=read('offer.html')
  const panel=offer.match(/<details id="personal">([\s\S]*?)<\/details>/)
  assert(panel)
  assert.match(panel[1],/<input id="account"[^>]*aria-describedby="privacy"/)
  assert(panel[1].includes('id="check"'))
  assert.match(offer.slice(0,panel.index),/<button[^>]+id="example" aria-describedby="without"/)
  for(const page of ['pack.html','offer.html']){
    assert.match(read(page),/<p id="watch">[^<]*Watch an address[^<]*RPC/)
    assert.match(read(page),/<a [^>]*aria-describedby="[^"]*watch[^"]*"[^>]*href="https:\/\/app\.celery\.trade\/draw"/)
  }
})
test('first draw examples match both receipts, open separately and keep the current hand',()=>{
  const html=read('pack.html')
  const replay=JSON.parse(read('replay.json'))
  assert.equal(replay.cardPriceBNB,'0')
  const list=html.match(/<section id="paid"[\s\S]*?<\/section>/)[0]
  const rows=[...list.matchAll(/<dt><img src="([^"]+)"[^>]*><span[^>]*>([^<]+)<\/span><\/dt><dd>([\d.]+) BNB<\/dd>/g)]
  assert.equal(rows.length,2)
  const units=amount=>BigInt(amount.replace(/^0\./,'').padEnd(18,'0'))
  for(const [i,{quality,position,image,gas,totalCostBNB}] of replay.cards.entries()){
    assert.deepEqual(rows[i].slice(1),[image,quality+' '+position,totalCostBNB])
    assert.equal(units(totalCostBNB),units(gas)+units(replay.keeperPrepaymentBNB))
  }
  assert.match(list,/<a id="cases" target="_blank" rel="noopener noreferrer" href="replay.html#fees">/)
})

test('a shared result is a complete legal run and never a supplied score',()=>{
  const hash='#picks=ACAAAACBBC'
  assert.deepEqual(sharedRace(hash),{picks:'ACAAAACBBC',filled:8})
  assert.deepEqual(sharedRace('#picks=AAAAAABBACAAAA'),{picks:'AAAAAABBACAAAA',filled:7})
  for(const bad of [null,'','#picks=',hash+'A',hash+'&n=8',hash+'%00','#picks=abcd','#picks=ABA','#picks=002-485-742','#picks='+'C'.repeat(15)]){
    assert.equal(sharedRace(bad),null)
  }
})
test('a race compares the first different pick, unique slots and finish time',()=>{
  const fast='ACAAAACBBC',late='AAAAAACBACAAAB',partial='AAAAAABBACAAAA'
  assert.deepEqual(compareRace(fast,late),{first:2,splits:[2,9],lead:1})
  assert.deepEqual(compareRace(late,partial),{first:7,splits:[7,14],lead:1})
  assert.deepEqual(compareRace(partial,fast),{first:2,splits:[2,7,9],lead:-1})
  assert.deepEqual(compareRace(fast,fast),{first:null,splits:[],lead:0})
  assert.deepEqual(compareRace(fast,'ACBAAACBBC'),{first:3,splits:[3],lead:0})
  assert.equal(compareRace(fast,'AA'),null)
  assert.equal(compareRace('AA',partial),null)
  assert.equal(sharedRace(new URL(spec.bronzeChallenge.challenge).hash).filled,7)
})

test('ten-pack partners can split three times including the same Seed in two columns',()=>{
  const sets=new Map([['',0]])
  for(const [i,hand] of race.slice(0,10).entries()){
    const cards=decode(hand)
    for(const [path,mask] of [...sets]){
      sets.delete(path)
      for(const [j,c] of cards.entries()){
        const next=mask|(c.quality===0?1<<c.position:0)
        if(next.toString(2).replaceAll('0','').length+9-i>=8)sets.set(path+'ABC'[j],next)
      }
    }
  }
  const winners=[...sets.keys()]
  assert.equal(winners.length,18)
  for(const mine of winners){
    const choices=winners.map(other=>compareRace(mine,other))
    assert.equal(Math.max(...choices.map(t=>t.splits.length)),3)
    assert.equal(choices.filter(t=>t.splits.length===3).length,4)
  }
  assert.deepEqual(compareRace('ACBCBACBBC','ACAAAACBBC'),{first:3,splits:[3,4,5],lead:0})
})

test('the last slot uses the one-card example and links to the read-only tools',()=>{
  const {readOnlyQuote,oddsCalculator,quoteSteps}=spec.liveGame
  assert.equal(readOnlyQuote,'https://app.celery.trade/draw')
  assert.equal(oddsCalculator,'https://app.celery.trade/guides/draw-odds')
  const html=read('pack.html')
  for(const [id,url] of [['game',readOnlyQuote],['last-calc',oddsCalculator]]){
    const anchor=html.match(new RegExp('<a id="'+id+'"[^>]+>'))[0]
    assert.ok(anchor.includes('href="'+url+'"'))
    assert.match(anchor,/target="_blank" rel="noopener noreferrer"/)
  }
  assert.match(html,/<details id="last-slot" hidden>/)
  assert.deepEqual(quoteSteps,['Check my quote'])
  assert.equal(spec.liveGame.formTitle,'Watch an address')
  assert.equal(spec.liveGame.confirmation,'Watch this address')
  const note=html.split('<div id="review">')[1].split('<section id="paid"')[0]
  for(const step of [spec.liveGame.confirmation,...spec.liveGame.whenActive.split(' → ')])assert.ok(note.includes(step),step)
  assert.ok(html.includes('opens the “'+spec.liveGame.formTitle+'” form'))
  assert.ok(read('pack-page.mjs').includes('opens the “'+spec.liveGame.formTitle+'” form'))
  for(const step of quoteSteps)assert.ok(html.includes('“'+step+'”'))
  assert.deepEqual(weights.map(w=>w/positions.length),[7.5,3.125,1.25,0.5,0.125])
})

test('preview comes before wallet-specific checks and Guild uses the settled draw quest',()=>{
  const html=read('pack.html')
  const {guildQuest}=JSON.parse(read('agent-id.json')).games.find(game=>game.name==='Celery')
  const {liveGame}=spec
  const preview=html.match(/<a id="game"[^>]+>/)[0]
  assert.ok(html.indexOf(preview)<html.indexOf('<p id="watch"'))
  assert.equal(liveGame.offer,'https://app.celery.trade/draw')
  assert.ok(preview.includes('href="'+liveGame.offer+'"'))
  for(const s of [liveGame.previewWithoutAddress,html,read('pack-page.mjs')])assert.ok(s.includes('Sample costs'))
  assert.equal(liveGame.guildQuest,guildQuest.url)
  const link=html.match(/<a id="guild-link"[^>]+>/)[0]
  assert.ok(link.includes('href="'+guildQuest.url+'"'))
  assert.match(link,/target="_blank" rel="noopener noreferrer"/)
  for(const s of [liveGame.guildCondition,html]) {
    assert.ok(s.includes(guildQuest.communityPoints+' '+guildQuest.pointsName))
    assert.match(s,/Practice and pending draws do not/)
    assert.ok(s.includes('no cash value'))
  }
})

test('all six priority orders finish on the right pack and replay with the same score',()=>{
  const skill=read('skills/celery-leaf-lab/SKILL.md')
  const rows=[...skill.matchAll(/^\| ([ABC]{3}) \| ([ABC]+) \| (\d)\/8 \| (\d+) \|$/gm)]
  assert.deepEqual(rows.map(r=>r[1]).sort(),['ABC','ACB','BAC','BCA','CAB','CBA'])
  for(const [,order,expected,parts,packs] of rows){
    const seen=new Set()
    let picks=''
    for(const code of race){
      const hand=decode(code)
      const cardAt=letter=>hand['ABC'.indexOf(letter)]
      const take=[...order].find(letter=>{
        const c=cardAt(letter)
        return c.quality===0 && !seen.has(c.position)
      }) || 'A'
      const chosen=cardAt(take)
      if(chosen.quality===0)seen.add(chosen.position)
      picks+=take
      if(seen.size===positions.length)break
    }
    assert.equal(picks,expected,order)
    assert.equal(picks.length,Number(packs))
    assert.deepEqual(raceScore(picks),{filled:Number(parts),done:true})
    assert.deepEqual(positions.filter((_,i)=>!seen.has(i)),parts==='7'?['Core']:[])
  }
  const hasCore=c=>c.quality===0 && positions[c.position]==='Core'
  assert.ok(hasCore(decode(race[6])[2]))
  assert.ok(!race.slice(7).some(code=>decode(code).some(hasCore)))
})

test('the public pack page offers the same playable 7/8 challenge as the guide',()=>{
  const page=read('pack.html')
  assert.match(page,/<title>Celery Leaf Lab .*14-pack pixel card challenge/i)
  const target=page.match(/<a id="challenge" href="([^"]+)"/)?.[1].replaceAll('&amp;','&')
  const u=new URL(target,'https://celery-web.github.io/leaf-lab/')
  assert.equal(u.pathname,'/leaf-lab/pack.html')
  assert.equal(u.searchParams.get('race'),'14')
  assert.equal(sharedRace(u.hash)?.filled,7)
  for(const name of ['README.md','llms.txt']){
    const doc=read(name)
    assert.ok(doc.indexOf(u.href)>0 && doc.indexOf(u.href)<300)
    assert.doesNotMatch(doc,/first cover vote runs/)
    assert.match(doc,/Keeper.*gas.*BNB/)
  }
})
