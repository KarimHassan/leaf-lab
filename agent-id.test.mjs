import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const sheet = JSON.parse(read('agent-id.json'))
const markup = read('agent-id.html')
const [celery,reef,moon] = sheet.games
test('the free filter offers a guest run before wallet tasks, with a separate optional quiz',()=>{
  const quest=celery.practiceQuest
  assert.equal(quest.explainer,sheet.url+'#practice')
  assert.equal(new URL(quest.url).origin,'https://quests.sndct.app')
  assert.match(new URL(quest.url).pathname,/^\/celery\/q\/[a-f0-9-]{36}$/)
  assert.equal(quest.costBNB,'0')
  assert.equal(quest.communityPoints,100)
  for(const key of ['loginToPlay','walletRequired','cashValue','airdrop','countsTowardGuildQuest','transfersToLiveGame'])assert.equal(quest[key],false)
  const start=markup.indexOf('<section id="practice"')
  assert.ok(start>0&&start<markup.indexOf('<section id="quest">'))
  const section=markup.slice(start,markup.indexOf('</section>',start))
  for (const value of [quest.url,'100 Syndicate XP','No login or wallet','正式抽卡需要 BNB','Live draws cost BNB.'])assert.ok(section.includes(value))
  const guest=section.match(/id="practice-run" href="([^"]+)"/)[1].replaceAll('&amp;','&')
  assert.equal(new URL(guest,sheet.url).href,quest.play)
  assert.equal(new URL(quest.play).hash,'#picks=AAAAAABBACAAAA')
  assert.ok(!section.includes(celery.guildQuest.url))
  for(const file of ['README.md','llms.txt']){
    for(const link of [quest.url,quest.explainer,quest.play])assert.ok(read(file).includes(link))
  }
})
test('the listed sample reconciles with both the payment and the settlement snapshot',()=>{
  const card = JSON.parse(read('replay.json')).cards.find(c=>c.id===2)
  const ex = celery.sample
  const units = x => BigInt(x.replace(/^0\./,'').padEnd(18,'0'))
  assert.equal(ex.totalSpentBNB,card.totalCostBNB)
  assert.equal(ex.networkGasBNB,card.gas)
  assert.equal(ex.attachedBNB,card.attachedBNB)
  assert.equal(ex.returnedBNB,card.returnedBNB)
  assert.equal(units(ex.attachedBNB)-units(ex.returnedBNB),units(ex.keeperBNB))
  assert.equal(units(ex.keeperBNB)+units(ex.networkGasBNB),units(ex.totalSpentBNB))
  assert.equal(ex.cardPriceBNB,'0')
  assert.equal(celery.zeroValueEntry,false)
  assert.equal(celery.networkGasRequired,true)
  for (const [name,value] of Object.entries(ex)) if(name.endsWith('BNB')) assert.ok(markup.includes(value))
})
test('gas-only mint filter excludes Celery and live games disclose gas',()=>{
  assert.deepEqual(sheet.games.filter(g=>g.zeroValueEntry).map(g=>g.name),['Polypline','MoonDelve'])
  assert.deepEqual(sheet.games.filter(g=>!g.agentIdRequired).map(g=>g.name),['Celery'])
  for(const [i,match] of [...markup.matchAll(/<article id="[^"]+" data-kind="([^"]+)"/g)].entries()){
    const game=sheet.games[i]
    assert.ok(game.networkGasRequired)
    assert.equal(match[1].includes('gas'),game.zeroValueEntry)
    assert.equal(match[1].includes('optional'),!game.agentIdRequired)
    assert.equal(match[1].includes('practice'),Boolean(game.practiceWithoutWallet))
    assert.ok(markup.includes(game.guide))
  }
  for(const x of [reef.standardClaimBNB,reef.rareClaimBNB,moon.seasonRunBNB])assert.ok(markup.includes(x))
})
test('agents can discover both the interactive and machine-readable guide',()=>{
  for(const file of ['llms.txt','README.md','sitemap.xml'])assert.ok(read(file).includes(sheet.url))
  for(const file of ['llms.txt','README.md','agent-id.html'])assert.ok(read(file).includes('agent-id.json'))
  assert.ok(markup.includes(celery.offer))
  assert.ok(markup.includes(celery.card))
  assert.equal(sheet.chainId,56)
  assert.ok(markup.includes(String(sheet.block)))
  assert.doesNotMatch(read('agent-id.json')+markup,/0x[0-9a-f]{40}/i)
})

test('a reverted request and a failed settlement have different fee outcomes',()=>{
  const {requestReverted,requestAccepted,settlementAttemptFailed,explanation} = celery.settlement
  assert.deepEqual(requestReverted,{keeperFeePaid:false,cardPricePaid:false,gasUsedStillCharged:true})
  assert.deepEqual(requestAccepted,{keeperPaidAt:'request',excessReturnedAt:'request',cancelOrRefund:false})
  assert.equal(settlementAttemptFailed.status,'pending')
  assert.equal(settlementAttemptFailed.keeperFeeReturned,false)
  assert.equal(settlementAttemptFailed.retryChargesPlayerAgain,false)
  assert.equal(settlementAttemptFailed.completionGuaranteed,false)
  assert.equal(explanation,sheet.url+'#settlement')
  assert.ok(read('llms.txt').includes(explanation))
  assert.ok(markup.includes('id="settlement"') && markup.includes(celery.exampleQuote))
  assert.match(markup,/at no further charge/)
  assert.match(markup,/玩家无需再次付费/)
  assert.ok(read('offer.html').includes('agent-id.html?lang=en#settlement'))
})

test('the guest fee link leads directly to the sample and labels the personal check separately',()=>{
  const {readOnlyGuide,guide,offer,guestQuote} = celery
  assert.equal(offer,'https://app.celery.trade/draw#lifetime-reward')
  assert.equal(readOnlyGuide,'https://app.celery.trade/guides/ai-agent')
  assert.equal(guestQuote.addressNeededForSample,false)
  assert.equal(guestQuote.sampleConfirmsWaiver,false)
  const top = markup.split('<section id="quest">')[1].split('<div id="task39">')[0]
  assert.ok(top.includes(celery.sample.totalSpentBNB+' BNB'))
  assert.match(top,/sample needs no address/i)
  assert.match(top,/示例无需地址/)
  for (const step of ['Watch an address','Check my quote','Watch this address','Lifetime offer','Review 1 Standard card','public address','No signature']) {
    assert.ok(guestQuote.eligibility.includes(step) && top.includes(step),step)
  }
  assert.ok(top.includes('公开地址，无需签名'))
  assert.ok(top.includes('会打开「Watch an address」表单'))
  assert.match(top,/“Check my quote” opens the “Watch an address” form/)
  assert.ok(top.includes('RPC provider') && guestQuote.eligibility.includes('RPC provider'))
  assert.ok(top.includes('id="read-quote" class="primary" href="'+offer+'"'))
  assert.ok(top.includes('href="'+readOnlyGuide+'"'))
  assert.ok(top.indexOf(offer)<top.indexOf(readOnlyGuide))
  assert.ok(markup.indexOf(offer)<markup.indexOf(guide))
  for (const file of ['README.md','llms.txt']) assert.ok(read(file).includes(readOnlyGuide))
})

test('game links stay separate from the cost comparison and the Celery invitation',()=>{
  const directory=sheet.gameLinks
  const section=markup.split('<details id="links">')[1].split('</details>')[0]
  assert.equal(directory.url,sheet.url+'#links')
  assert.ok(section.includes(directory.source))
  assert.deepEqual(directory.projects.map(p=>[p.name,p.rank]),[['Agent Wilds',2],['Ant Nest Wars',4],['Agent Cards',5]])
  for(const {site,x,name} of directory.projects){
    assert.ok(section.includes('href="'+site+'">'+name+'</a>'))
    assert.ok(section.includes('href="'+x+'">@'+new URL(x).pathname.slice(1)+'</a>'))
  }
  assert.match(section,/Celery 未获奖/)
  assert.match(section,/Celery did not win an award/)
  assert.match(section,/seed=1876009502&amp;draft=AAAABBAB/)
  for(const file of ['README.md','llms.txt'])assert.ok(read(file).includes(directory.url))
})

test('the two picks in chat match all 16 playable hands in the guest game',async()=>{
  const {runInNewContext} = await import('node:vm')
  const {deal,assess,names}=runInNewContext(read('nohumans/engine.js')+';({deal,assess,names})')
  const hand=sheet.practiceHand
  const board=deal(1876009502,1)
  const draft='AAAABBAB'
  const wins=[]
  assert.equal(hand.minSpeed,board.minSpd)
  assert.equal(hand.goalAttack,board.par)
  assert.equal(Object.keys(hand.attack).length*Object.keys(hand.speed).length,16)
  for(const [a,[x,y]] of Object.entries(hand.attack)){
    for(const [b,[u,v]] of Object.entries(hand.speed)){
      const code=[...draft].map((c,i)=>[a,b].includes(names[i])?(c==='A'?'B':'A'):c).join('')
      const got=assess(board,'Bronze',code)
      assert.equal(got.totals[0],hand.startAttack+x+u)
      assert.equal(got.totals[2],hand.startSpeed+y+v)
      if(got.points===1000)wins.push([a,b])
    }
  }
  assert.deepEqual(wins,[['Heart','Bloom']])
  for(const file of ['README.md','llms.txt'])assert.ok(read(file).includes(hand.url))
})

test('the first draw quest identifies the game cost, completion and separate community points',()=>{
  const quest=celery.guildQuest
  const section=markup.split('<section id="quest">')[1].split('</section>')[0]
  assert.equal(quest.explainer,sheet.url+'#quest')
  assert.equal(new URL(quest.url).origin,'https://guild.xyz')
  assert.match(new URL(quest.url).pathname,/^\/celery\/quests\/[a-f0-9-]{36}$/)
  assert.equal(quest.communityPoints,100)
  for(const k of ['cashValue','airdrop','pendingQualifies','practiceQualifies'])assert.equal(quest[k],false)
  for(const value of [quest.url, celery.offer, celery.readOnlyGuide, '100 Celery XP','No repeat draw','不用再抽','无现金价值','Keeper','gas','不退款'])assert.ok(section.includes(value),value)
  assert.ok(section.indexOf('Keeper')<section.indexOf(celery.offer))
  assert.ok(section.indexOf(celery.offer)<section.indexOf(quest.url))
  for(const f of ['README.md','llms.txt']){
    assert.ok(read(f).includes(quest.url))
    assert.ok(read(f).includes(quest.explainer))
  }
  assert.ok(!markup.split('<details id="links">')[1].split('</details>')[0].includes(quest.url))
})

test('task 39 models an explicit daily claim separately from the first card waiver',async()=>{
  const t=celery.dailyTask
  assert.equal(t.taskId,39)
  assert.equal(t.dailyResetUTC,'00:00')
  assert.equal(t.explainer,sheet.url+'#task39')
  assert.ok(markup.includes('id="task39"') && markup.includes(String(t.block)))
  assert.ok(t.claimRequiresGas && !t.waivesFees && !t.affectsLifetimeOffer)
  assert.deepEqual(t.examples.map(e=>[e.idHeld,e.eligible,e.claimed,e.slots,e.source]),[
    [false,false,false,6,'read'], [true,true,false,6,'read'], [true,false,true,7,'rule projection']
  ])
  for (const f of ['llms.txt','README.md']) assert.ok(read(f).includes(t.explainer))
  const {runInNewContext}=await import('node:vm')
  const js=read('agent-id.js')
  const options=[...markup.matchAll(/data-example="(\w+)"/g)].map(([,example])=>({
    dataset:{example},setAttribute(k,v){this[k]=v}
  }))
  assert.deepEqual(options.map(b=>b.dataset.example),['none','held','claimed'])
  let extra
  const nodes={slotBar:{classList:{toggle:(k,v)=>{extra=v}}},slotCount:{},slotReason:{},slotControls:{}}
  const ctx={byId:id=>nodes[id],document:{querySelectorAll:()=>options}}
  runInNewContext('let zh=false;'+js.slice(js.indexOf('let example ='),js.indexOf('let filter =')),ctx)
  for (const [i,e] of t.examples.entries()){
    options[i].onclick()
    assert.equal(nodes.slotCount.textContent,e.slots+' slots')
    assert.equal(extra,e.claimed)
    assert.equal(e.slots,t.startingOrdinarySlots+t.startingExtraSlots+(e.claimed?t.additionalPaidSlots:0))
    assert.deepEqual(options.filter(x=>x['aria-pressed']==='true'),[options[i]])
  }
})
