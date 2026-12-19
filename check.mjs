import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const spec = JSON.parse(readFileSync(new URL('./challenge.json', import.meta.url)))
const script = readFileSync(new URL('./play.js', import.meta.url), 'utf8')
const rules = script.split('let zh=')[0] + '\n;({base,tags,levels,raceFeedback,relayDefense,isFastest,isStrongest,readLeg})'
const {base,tags,levels,raceFeedback,relayDefense,isFastest,isStrongest,readLeg} = runInNewContext(rules, Object.create(null), {timeout:100})
assert.equal(levels.length, spec.stages.length)
assert.equal(base.reduce((a,b)=>a+b),spec.total)
tags.forEach((tag,i)=>assert.equal(base[i], spec.start[tag]))
for (const [i,stage] of spec.stages.entries()) {
  assert.equal(stage.stage,i+1)
  const level=levels[i]
  assert.equal(stage.lock,tags[level.lock])
  const [left,right]=tags.filter(t=>t!==stage.lock)
  const remaining=spec.total-spec.start[stage.lock]
  let valid=0
  for(let n=1;n<remaining;n++){
    const p={...spec.start,[left]:n,[right]:remaining-n}
    const d=stage.difference
    const diff=d ? p[d.left]-p[d.right] : 0
    const ok=Object.entries(stage.min||{}).every(([key,min])=>p[key]>=min)
      && (!d || (diff>=d.min && diff<=d.max))
    assert.equal(ok,level.ok(tags.map(tag=>p[tag])))
    if(ok) valid++
  }
  assert(valid>0 && valid<remaining-1)
  console.log('Stage', i+1, 'valid splits', valid, 'of', remaining-1)
}

const replay=JSON.parse(readFileSync(new URL('./replay.json',import.meta.url)))
const page=readFileSync(new URL('./replay.html',import.meta.url),'utf8')
assert.deepEqual(JSON.parse(page.match(/^const records=(.*)$/m)[1]), replay.cards)
const prices=JSON.parse(page.match(/^const examplePrices=(.*)$/m)[1])
assert.deepEqual(prices,{cardPriceBNB:replay.cardPriceBNB,keeperPrepaymentBNB:replay.keeperPrepaymentBNB})
const paidSource=page.match(/function paidSummary[\s\S]*?\n}/)[0]
for(const zh of [true,false]){
  const summary=runInNewContext(paidSource+'\n;paidSummary',{t:(en,cn)=>zh?cn:en},{timeout:100})
  for(const card of replay.cards){
    const text=summary(card).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
    assert.equal(text,(zh?'已免卡价 实付含 Gas ':'Card price waived Total incl. gas ')+card.totalCostBNB+' BNB')
  }
}
const leaf=replay.cards.find(c=>c.position==='Leaf')
for(const tag of tags)assert.equal(leaf[tag],spec.start[tag])
for(const card of replay.cards){
  for(const hash of [card.request,card.settlement])assert.match(hash,/^0x[0-9a-f]{64}$/)
  const art=readFileSync(new URL('./'+card.image,import.meta.url),'utf8')
  assert(art.includes('<title>Celery #'+card.id+'</title>'))
}

const offer='https://app.celery.trade/draw'
for(const doc of [spec,replay])assert.equal(doc.liveGame.offer,offer)
for(const file of ['index.html','replay.html','agent-id.html','gacha.html','offer.html','graft.html','grow.html']){
  const markup=readFileSync(new URL('./'+file,import.meta.url),'utf8')
  const links=[...markup.matchAll(/href="(https:\/\/app\.celery\.trade\/draw[^"]*)"/g)]
  assert.equal(links.length,['gacha.html','offer.html'].includes(file)?2:1)
  const target=['agent-id.html','grow.html','gacha.html'].includes(file) ? offer+'#lifetime-reward' : offer
  for(const [,href] of links)assert.equal(href,target)
}

function wei(decimal) {
  assert.match(decimal,/^\d+(?:\.\d{1,18})?$/)
  const [whole,fraction='']=decimal.split('.')
  return BigInt(whole+fraction.padEnd(18,'0'))
}
for(const card of replay.cards){
  assert.equal(card.attachedBNB,replay.cards[0].attachedBNB)
  assert.equal(card.returnedBNB,replay.cards[0].returnedBNB)
  const retained=wei(card.attachedBNB)-wei(card.returnedBNB)
  assert.equal(retained,wei(replay.keeperPrepaymentBNB)+wei(replay.cardPriceBNB))
  assert.equal(retained+wei(card.gas),wei(card.totalCostBNB))
  assert(BigInt(card.requestBlock)<BigInt(card.settlementBlock))
}

const home = readFileSync(new URL('./index.html',import.meta.url),'utf8')
const panel = home.match(/<aside id="next"[^>]*>[\s\S]*?<\/aside>/)?.[0]
assert(panel && panel.includes('id="cost"') && panel.includes('aria-describedby="cost"'))
assert(!panel.includes('hidden') && !script.includes("$('next').hidden"))
assert(panel.includes('href="'+offer+'"'))
for (const file of ['index.html','llms.txt','README.md']) {
  const doc = readFileSync(new URL('./'+file,import.meta.url),'utf8')
  assert(doc.includes('https://matrix-agent-world.web.app/?walk=1#0,1'))
  if (file !== 'index.html') assert(doc.includes('made:celery_leaf_lab'))
}

const sitemap=readFileSync(new URL('./sitemap.xml',import.meta.url),'utf8')
const urls=Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1])
assert.deepEqual([...urls].sort(),['','album.html','collection.html','replay.html','agent-id.html','gacha.html','offer.html','graft.html','agent-games.html','logicpot/','duel.html','rematch.html','grow.html','hold.html','six.html','media/','pack.html','zh/']
  .map(path=>'https://celery-web.github.io/leaf-lab/'+path).sort())
assert(urls.includes('https://celery-web.github.io/leaf-lab/pack.html'))
for (const file of ['hold.html', 'six.html', 'album.html', 'collection.html']) {
  const page=readFileSync(new URL(file,import.meta.url),'utf8')
  assert(page.includes('rel="canonical" href="https://celery-web.github.io/leaf-lab/'+file+'"'))
}
assert(home.includes('href="pack.html"'))
assert(readFileSync(new URL('./pack.html',import.meta.url),'utf8').includes('href="pack.json"'))
const rematch=readFileSync(new URL('./rematch.html',import.meta.url),'utf8')
const duel=readFileSync(new URL('./duel.html',import.meta.url),'utf8')
assert(duel.includes('id="new-puzzle" href="rematch.html#lookup"'))
assert(rematch.includes('id="lookup"') && rematch.includes('href="rematch.json"'))
assert(rematch.includes('rel="canonical" href="https://celery-web.github.io/leaf-lab/rematch.html"'))
const graft=readFileSync(new URL('./graft.html',import.meta.url),'utf8')
assert(graft.includes('href="graft.json"') && graft.includes('rel="canonical" href="https://celery-web.github.io/leaf-lab/graft.html"'))
const eight = readFileSync(new URL('./logicpot/index.html',import.meta.url),'utf8')
assert(urls.includes('https://celery-web.github.io/leaf-lab/logicpot/'))
assert(eight.includes('rel="canonical" href="https://celery-web.github.io/leaf-lab/logicpot/"'))
assert(eight.includes('href="board.json"'))
assert(page.includes('href="logicpot/"') && home.includes('href="logicpot/"'))
for(const file of ['index.html','replay.html','gacha.html','offer.html']){
  const doc=readFileSync(new URL('./'+file,import.meta.url),'utf8')
  const url='https://celery-web.github.io/leaf-lab/'+(file==='index.html'?'':file)
  const meta=JSON.parse(doc.match(/<script type="application\/ld\+json">(.*)<\/script>/)[1])
  if(file!=='offer.html')assert(doc.includes('href="offer.html'))
  else {
    assert(doc.includes("form-action 'none'") && !/<form|<script[^>]*src="https:/i.test(doc))
    for(const item of [spec,replay])assert.equal(item.liveGame.readOnlyOffer,url)
  }
  assert.equal(meta.url,url)
  assert.equal(meta.isAccessibleForFree,true)
  assert(urls.includes(url) && doc.includes('rel="canonical" href="'+url+'"'))
  assert(doc.includes('rel="alternate" type="text/plain" href="llms.txt"'))
  assert(doc.includes('property="og:image" content="'+meta.image+'"'))
  if(file==='index.html'){
    for(const tag of ['name="description"','property="og:description"']){
      assert(doc.includes(tag+' content="'+meta.description+'"'))
    }
    assert(meta.description.includes('1,000') && meta.description.includes('swap goals'))
    const image=readFileSync(new URL('./'+new URL(meta.image).pathname.split('/').pop(),import.meta.url))
    for(const [field,offset] of [['width',16],['height',20]]){
      assert(doc.includes('property="og:image:'+field+'" content="'+image.readUInt32BE(offset)+'"'))
    }
  }
}
const fallback=page.match(/<noscript>([\s\S]*?)<\/noscript>/)[1]
for(const card of replay.cards){
  for(const key of ['ATK','DEF','SPD','totalCostBNB','attachedBNB','returnedBNB']){
    assert(fallback.includes(String(card[key])))
  }
}
assert(fallback.includes(replay.keeperPrepaymentBNB))
assert(page.includes(replay.liveGame.quoteExample) && page.includes('id="copyPrompt"'))

const {discovery,receipts}=replay
assert.equal(discovery.zeroValueMint,false)
assert.equal(discovery.readOnly.example,replay.liveGame.quoteExample)
assert.equal(discovery.readOnly.card,'quoteMint(address,uint32,uint32)')
assert.equal(discovery.readOnly.keeper,'quoteSettlementFee(bytes4,uint32,uint256)')
assert.equal(discovery.requestMethodInReceipts,'requestMint(uint32,uint32,uint64,uint32,uint256,uint256,uint256)')
assert.equal(discovery.agentIdRequired,false)
assert.equal(discovery.requiresBNB,true)
assert.equal(receipts.samples.length,replay.cards.length)
assert.equal(receipts.archiveReads.samples.length,replay.cards.length)
for(const [i,read] of receipts.archiveReads.samples.entries()){
  const card=replay.cards[i]
  assert.equal(read.tokenId,String(card.id))
  assert.equal(BigInt(read.beforeBlock)+1n,BigInt(card.requestBlock))
  assert.equal(read.settlementBlock,card.settlementBlock)
  assert.equal(BigInt(read.bnbFeeWei),wei(replay.cardPriceBNB))
  assert.deepEqual([read.completedBefore,read.completedAfter],['0','1'])
  assert.equal(read.report,'https://celery-web.github.io/leaf-lab/replay.html?card='+card.position.toLowerCase()+'#ticket')
}
assert.equal(new Set(receipts.samples.map(c=>c.tokenId)).size,receipts.samples.length)
for(const tx of receipts.samples) {
  assert.match(tx.requestId,/^[1-9][0-9]*$/)
  const card=replay.cards.find(c=>String(c.id)===tx.tokenId)
  assert(card)
  assert.equal(BigInt(tx.gasUsed)*BigInt(tx.effectiveGasPriceWei),wei(card.gas))
}
assert.deepEqual(receipts.requestEvents,['MintRequested','FreeStandardMintUsed','GasFeePaid'])
assert.deepEqual(receipts.settlementEvents,['Minted','MintClaimed'])
for(const name of [...receipts.requestEvents,...receipts.settlementEvents]) {
  const e=receipts.events[name]
  assert.equal(e.emitter,name==='GasFeePaid'?'settlementQueue':'mint')
  assert(e.signature.startsWith(name+'('))
  assert.match(e.topic0,/^0x[0-9a-f]{64}$/)
}
assert.equal(receipts.events.Minted.signature,'Minted(uint256,uint256,address)')

// With DEF fixed, one transfer changes the ATK lead by two.
for(let a=1;a<=843;a++){
  const stats=[a,156,844-a]
  for(const zh of [false,true]){
    const report=raceFeedback(stats,zh)
    assert(report.includes('= '+(2*a-844)))
    if(levels[2].ok(stats)){
      assert(!/Move|分给/.test(report))
      assert.equal(/Maximum speed|速度已达最高值/.test(report),a===427)
    } else {
      const amount=Math.abs(a-(a<427?427:442))
      const source=a<427?['SPD','速度']:['ATK','攻击']
      const target=a<427?['ATK','攻击']:['SPD','速度']
      const expected=zh?'把'+source[1]+'的 '+amount+' 点分给'+target[1]:
        'Move '+amount+(amount===1?' point':' points')+' from '+source[0]+' to '+target[0]
      assert(report.includes(expected))
    }
  }
}

let combinations=0
for(let d=150;d<=160;d++){
  assert.equal(relayDefense(String(d)),d)
  const answers=[],highAttack=[]
  for(let a=1;a<1000-d;a++){
    combinations++
    const stats=[a,d,1000-d-a]
    for(const attack of [true,false]){
      const prior=readLeg('#from='+stats.join('-'),d,attack)
      const wanted=attack?isFastest(stats):isStrongest(stats)
      assert.equal(Boolean(prior),wanted)
      if(wanted)assert.deepEqual([...prior],stats)
    }
    if(isFastest(stats))answers.push(stats)
    if(isStrongest(stats))highAttack.push(stats)
    for(const zh of [false,true]){
      assert.equal(/Maximum speed|速度已达最高值/.test(raceFeedback(stats,zh)),isFastest(stats))
      assert.equal(/Maximum attack|攻击已达最高值/.test(raceFeedback(stats,zh,true)),isStrongest(stats))
    }
  }
  const s=Math.floor((1000-d-10)/2)
  assert.deepEqual(answers,[[1000-d-s,d,s]])
  const a=Math.floor((1000-d+40)/2)
  assert.deepEqual(highAttack,[[a,d,1000-d-a]])
}
for(const invalid of [null,'','149','161','156.5','154asd','0156','0x9c'])assert.equal(relayDefense(invalid),null)
for(const hash of ['','#from=428-155-417abc','#from=428-155-0417','#from=428-155-417&extra=foo','#from=428-155-416']){
  assert.equal(readLeg(hash,155,true),null)
}
assert.equal(readLeg('#from=428-155-417',154,true),null)
assert.equal(readLeg('#from=428-155-417',155,false),null)
assert.equal(spec.relay.play,spec.play+'?relay=155')
console.log('Relay',combinations,'splits for 11 defense values')

const setRules=page.match(/const practice=.*\nfunction missingPositions[\s\S]*?\n}/)[0]
const {practice,missingPositions}=runInNewContext(setRules+'\n;({practice,missingPositions})',{}, {timeout:100})
assert.deepEqual(JSON.parse(JSON.stringify(practice)), replay.setChallenge)
assert.equal(new Set(practice.positions).size,8)
assert.equal(new Set(practice.held).size,6)
assert.deepEqual([...missingPositions(practice)],['Leaf','Bloom'])
for(const c of replay.cards){
  const gaps=[...missingPositions(practice,c)]
  assert.deepEqual(gaps,c.position==='Leaf'?['Bloom']:['Leaf','Bloom'])
}
for (const quality of ['Bronze','Silver'])for (const position of practice.positions) {
  const changed=quality==='Bronze' && !practice.held.includes(position)
  assert.equal(missingPositions(practice,{quality,position}).length,changed?1:2)
}
console.log('Set puzzle tested across both qualities and all eight positions')
const quoteMarkup=readFileSync(new URL('./offer.html',import.meta.url),'utf8')
for(const hash of ['set','fees'])assert(quoteMarkup.includes('href="replay.html#'+hash+'"'))

// Recreate the two stat choices with all legal slider positions.
const mini=page.match(/function practiceBuild[\s\S]*?\n}/)[0]
const practiceBuild=runInNewContext(mini+'\n;practiceBuild',Object.create(null),{timeout:100})
for(const c of replay.cards){
  const lock=c.position==='Leaf'?'SPD':'ATK'
  const total=c.ATK+c.DEF+c.SPD
  const {pool,goal}=practiceBuild(c,c.DEF)
  assert.equal(pool,total-c[lock])
  const solutions=[]
  for(let d=1;d<pool;d++){
    const {attack,speed}=practiceBuild(c,d)
    assert.equal(attack+speed+d,total)
    assert.equal(lock==='SPD'?speed:attack,c[lock])
    assert.ok(speed>=1 && attack>=1)
    if(d>=goal)solutions.push([attack,d,speed])
  }
  solutions.sort((a,b)=>b[lock==='SPD'?0:2]-a[lock==='SPD'?0:2])
  assert.deepEqual(solutions[0],lock==='SPD'?[206,200,594]:[458,380,334])
}
console.log('Both card choices preserve their stats and have a unique best build')

const limitsSource=page.match(/function limits[\s\S]*?\n}/)[0]
const limits=runInNewContext(limitsSource+'\n;limits',{practiceBuild},{timeout:100})
const targetRules=JSON.parse(page.match(/^const targets=(.*)$/m)[1])
assert.equal(replay.twoTargets.play,'https://celery-web.github.io/leaf-lab/replay.html#targets')
for(const [i,key] of ['A','B'].entries()){
  assert.deepEqual(targetRules[key],replay.twoTargets[key])
  const card=replay.cards[i]
  const {low,high}=limits(card,targetRules[key])
  const {pool}=practiceBuild(card,card.DEF)
  let n=0
  for(let d=1;d<pool;d++){
    const {attack,speed}=practiceBuild(card,d)
    const fits=i===0 ? attack===458&&d>=370&&speed>=340 : speed===594&&d>=170&&attack>=230
    assert.equal(d>=low&&d<=high,fits)
    if(fits)n++
  }
  assert.equal(n,i===0?5:7)
}
const revealSource=page.match(/function duelResult[\s\S]*?\n}/)[0]
for(const order of [[0,1],[1,0]]){
  const revealed=new Set()
  const results=runInNewContext(revealSource+'\n;duelResult',{revealed,records:replay.cards,limits,targets:targetRules},{timeout:100})
  assert.deepEqual([...results()],[null,null])
  revealed.add(order[0])
  assert.equal(results()[order[1]],null)
  revealed.add(order[1])
  assert.deepEqual(JSON.parse(JSON.stringify(results())),[
    {low:370,high:374,count:5},{low:170,high:176,count:7}
  ])
}
console.log('Two-target puzzle checked for all whole-number splits')
const events=receipts.events
assert.equal(Object.keys(events).length,14)
assert.equal(new Set(Object.values(events).map(x=>x.topic0)).size,14)
for(const [name,event] of Object.entries(events)){
  assert.ok(['mint','nft','settlementQueue'].includes(event.emitter))
  assert.ok(['request','settlement'].includes(event.phase))
  assert.equal(event.signature.split('(')[0],name)
  assert.match(event.topic0,/^0x[0-9a-f]{64}$/)
  assert.equal(event.indexed.length+event.data.length,event.signature.split(',').length)
  if(event.indexed.includes('requestId'))assert.equal(event.indexed[0],'requestId')
}
assert.deepEqual(events.Minted.indexed,['requestId','tokenId','buyer'])
assert.deepEqual(events.MintRequested.indexed,['requestId','buyer','roundId'])
assert.deepEqual(events.EntropyBlockSelected.data,['blockHash'])
assert.equal(events.EntropyBlockSelected.emitter,'settlementQueue')
assert.equal(events.TraitsMinted.emitter,'nft')
console.log('Receipt fields and contract roles checked for 14 event types')

// A solved card hands the other puzzle to a friend without sharing any player data.
const handoff=page.match(/function passText\(index\)[\s\S]*?\n}/)[0]
for (const lang of ['zh','en']) {
  const t=(en,zh)=>lang==='zh'?zh:en
  const titles=()=>[t('Silver Bloom','白银花朵'), t('Bronze Leaf','青铜叶子')]
  const context={records:replay.cards,practiceBuild,t,titles,limits,targets:targetRules}
  const share=runInNewContext(handoff+'\n;passText',{...context,doubleGoal:false},{timeout:100})
  const challenge=runInNewContext(handoff+'\n;passText',{...context,doubleGoal:true},{timeout:100})
  for(const current of [0,1]){
    const other=replay.cards[1-current]
    const {goal}=practiceBuild(other,other.DEF)
    const msg=challenge(current)
    const rule=current===0?targetRules.B:targetRules.A
    assert(msg.includes(titles()[1-current]))
    assert(msg.includes(String(rule.minDEF))&&msg.includes(String(rule.minATK??rule.minSPD)))
    assert.deepEqual(msg.match(/https:\/\/\S+/g),[
      'https://celery-web.github.io/leaf-lab/replay.html?lang='+lang+'&card='+other.position.toLowerCase()+'#targets'
    ])
    assert(!/0x|0\.000/.test(msg))
    const text=share(current)
    assert(text.includes(titles()[1-current]))
    assert(text.includes('ATK '+other.ATK+' / DEF '+other.DEF+' / SPD '+other.SPD))
    assert(text.includes(String(goal)))
    assert(!/0x|0\.000/.test(text))
    const target='https://celery-web.github.io/leaf-lab/replay.html?lang='+lang+'#'+other.position.toLowerCase()
    assert.deepEqual(text.match(/https:\/\/\S+/g),[target])
    assert(page.includes("location.hash==='#"+other.position.toLowerCase()+"')choice="+(1-current)))
  }
}
assert(page.includes('<div class="pair" id="targets"><button id="a"'))
assert(page.includes('aria-describedby="bottom"'))
assert(page.indexOf('<aside id="nextStep"')<page.indexOf('<nav>'))
console.log('Both puzzle handoffs and links checked in English and Chinese')


// Compare the offline host's starting cards and goals with the public replay.
const chat=readFileSync(new URL('./skills/celery-leaf-lab/SKILL.md',import.meta.url),'utf8')
for (const [i,key] of ['A','B'].entries()) {
  const row=chat.split('\n').find(line=>line.startsWith('| '+key+' · '))
  const [,title,start,total,lock,goal,objective]=row.split('|').map(v=>v.trim())
  const card=replay.cards[i]
  const task=replay.buildChallenges[key]
  assert(title.includes(card.quality+' '+card.position))
  assert.deepEqual(start.split(' / ').map(Number),[card.ATK,card.DEF,card.SPD])
  assert.equal(Number(total),card.ATK+card.DEF+card.SPD)
  assert.equal(lock,task.lock+' '+card[task.lock])
  assert.equal(Number(goal),task.minDEF)
  assert.equal(objective,task.maximize)
  assert(chat.includes(task.play))
  assert.equal(Number(total)-card[task.lock]-Number(goal),i===0?334:206)
  const second=chat.split('\n').find(line=>line.startsWith('| '+key+' '+card.quality+' '))
  const [,,base,sum,fixed,minDEF,other]=second.split('|').map(v=>v.trim())
  const target=replay.twoTargets[key]
  assert.equal(base,start)
  assert.equal(sum,total)
  assert.equal(fixed,target.lock+' '+card[target.lock])
  const [field,floor]=other.split(' ')
  assert.equal(field,i===0?'SPD':'ATK')
  assert.equal(Number(floor),target['min'+field])
  assert.equal(Number(minDEF),target.minDEF)
  const acceptable=[]
  for(let d=1;d<Number(sum)-card[target.lock];d++){
    const remaining=Number(sum)-card[target.lock]-d
    if(d>=Number(minDEF)&&remaining>=Number(floor))acceptable.push(d)
  }
  const {low,high}=limits(card,target)
  assert.deepEqual(acceptable,Array.from({length:high-low+1},(_,index)=>index+low))
}
console.log('Chat card goals checked against both settlement records and the browser challenges')

// Keep chat and browser play on the same deck, including the single-hint replay.
import {race, decode, raceScore, sharedRace, compareRace} from './pack.mjs'
const coach = chat.split('## One-hint team challenge')[1].split('## Shared pack')[0]
const chatDeck = coach.match(/\d{3}-\d{3}-\d{3}/g)
assert.deepEqual(chatDeck, race)
function coachRun(turn, hint) {
  const bronze = new Set()
  let moves = ''
  for (const code of chatDeck) {
    const cards = decode(code)
    const first = cards.findIndex(c => c.quality === 0 && !bronze.has(c.position))
    const index = moves.length + 1 === turn ? 'ABC'.indexOf(hint) : Math.max(first, 0)
    const picked = cards[index]
    moves += 'ABC'[index]
    if (picked.quality === 0) bronze.add(picked.position)
    if (bronze.size === 8) break
  }
  assert.deepEqual(raceScore(moves), {filled: bronze.size, done: true})
  return moves
}
const baseline = coachRun()
assert.equal(baseline, 'AAAAAABBACAAAA')
assert(coach.includes(baseline))
assert.deepEqual(sharedRace('#picks=' + baseline), {picks: baseline, filled: 7})
const early = coachRun(2, 'C')
const late = coachRun(7, 'C')
assert.equal(early, 'ACAAAACBBC')
assert.equal(late, 'AAAAAACBACAAAB')
assert.deepEqual(compareRace(early, baseline), {first: 2, splits: [2,7,9], lead: 1})
assert.deepEqual(compareRace(late, baseline), {first: 7, splits: [7,14], lead: 1})
assert.equal(sharedRace('#picks=' + early + 'A'), null)
console.log('Chat and browser agree on the 14-pack deck and both one-hint wins')

const evidence = receipts.randomness
assert.deepEqual(JSON.parse(page.match(/^const drawEvidence=(.*)$/m)[1]), evidence.samples)
assert.equal(evidence.samples.length, replay.cards.length)
assert.equal(evidence.qualityWeights.reduce((sum, w)=>sum+w,0), 10000)
for (const [index, sample] of evidence.samples.entries()) {
  const card = replay.cards[index]
  assert.equal(sample.requestId, receipts.samples[index].requestId)
  assert.equal(sample.earliestBlock, Number(card.requestBlock)+1)
  assert(sample.selectedBlock>=sample.earliestBlock)
  assert.equal(sample.selectedBlock+1, Number(card.settlementBlock))
  assert(sample.qualityRoll>=0 && sample.qualityRoll<10000)
  let upper=0
  const band=evidence.qualityWeights.findIndex(w=>(upper+=w)>sample.qualityRoll)
  assert.equal(['Bronze','Silver','Gold','Platinum','Diamond'][band],card.quality)
  assert.equal(evidence.positionOrder[sample.positionIndex],card.position)
}
assert.match(evidence.limit, /cannot rule out timing bias/)
console.log('Both recorded block selections and card outcomes match the replay data')

const media=readFileSync(new URL('./media/index.html',import.meta.url),'utf8')
assert(media.includes('rel="canonical" href="https://celery-web.github.io/leaf-lab/media/"'))
for (const file of ['celery.png','celery-media.zip','home.png','draw.png','fusion.png','../leaf.svg','../bloom.svg','../deal/1.json']) {
  assert(media.includes('href="'+file+'"'))
  assert(readFileSync(new URL('./media/'+file,import.meta.url)).length)
}
assert(media.includes('href="'+offer+'"'))
assert(media.includes('BNB for Keeper prepayment and network gas'))
const filmedRace = media.match(/race=14#picks=([ABC]+)"/)[1]
assert.deepEqual(raceScore(filmedRace), {filled:8, done:true})
assert.equal(filmedRace.length, 10)
assert(media.includes('poster="bronze-race.png"'))
assert(media.includes('src="bronze-race.mp4"'))
assert(media.includes('href="bronze-race.mp4" download'))
assert.equal(readFileSync(new URL('./media/bronze-race.mp4',import.meta.url)).toString('ascii',4,8),'ftyp')
assert.equal(readFileSync(new URL('./media/bronze-race.png',import.meta.url)).toString('ascii',1,4),'PNG')
