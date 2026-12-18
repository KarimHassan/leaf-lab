import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bloom,leaf,pairScore,movePoint} from './duel.mjs'

const read = name => readFileSync(new URL(name,import.meta.url),'utf8')
const data = JSON.parse(read('agent-games.json'))
const markup = read('agent-games.html')
const trial = data.separateInvitation

test('static and agent directories expose the same seven independent references', () => {
  assert.equal(data.games.length,7)
  assert.equal(data.source.observedEntries,34)
  assert.equal(new Set(data.games.map(g => new URL(g.url).host)).size,7)
  assert.deepEqual(data.games.filter(g => g.trialVerified).map(g => g.name),['Dr. Agent','AgentFly'])
  assert.equal(data.games.filter(g => g.mode === 'board').length,2)
  assert.equal(data.games.filter(g => g.topic === 'cards').length,2)
  const cards = markup.split('<article ').slice(1).map(text => text.split('</article>')[0])
  assert.equal(cards.length,data.games.length)
  for(const [i,g] of data.games.entries()){
    assert.equal(g.trialVerified,g.mode==='trial')
    assert.equal(new URL(g.url).protocol,'https:')
    assert.ok(cards[i].includes('data-mode="'+g.mode+'"'))
    assert.ok(cards[i].includes('data-topic="'+g.topic+'"'))
    assert.ok(cards[i].includes('<h2>'+g.name+'</h2>'))
    assert.ok(cards[i].includes('href="'+g.url+'"'))
    assert.ok(cards[i].includes('href="'+g.source+'"'))
    for(const l of [g.en,g.zh]){
      for(const v of Object.values(l)) assert.ok(cards[i].includes(v))
    }
    assert.ok(!cards[i].includes('celery.trade'))
    assert.ok(!/0x[a-f0-9]{40}/i.test(cards[i]))
  }
  assert.ok(markup.includes(data.source.url))
  assert.ok(markup.includes('content="no-referrer"') && markup.includes("connect-src 'none'"))
  assert.ok(!/<(?:script|img)[^>]*src="https?:/.test(markup))
  assert.doesNotMatch(read('agent-games.mjs'),/fetch\(|localStorage|ethereum|eval\(|innerHTML/)
})

test('an independent local challenge uses both public snapshots and one winning move',()=>{
  assert.equal(trial.inObservedDirectory,false)
  assert.equal(trial.practiceOnly,true)
  assert.deepEqual(trial.rivals,[leaf,bloom])
  assert.deepEqual(trial.start,JSON.parse(read('duel.json')).pair.try)
  assert.match(trial.play,/#pair=79-326-595$/)
  assert.deepEqual(pairScore(trial.start).wins,[true,false])
  const solutions=[]
  for(const from of [0,1,2]) for(const to of [0,1,2]){
    if(from === to)continue
    const attempt=movePoint(trial.start,from,to)
    if(pairScore(attempt).cleared)solutions.push(attempt)
  }
  assert.deepEqual(solutions,[[78,327,595]])
  const separate=markup.split('<section id="celery"')[1]
  assert.match(separate,/未列入上述 34 个应用/)
  assert.match(separate,/Keeper prepayment, a buffer and gas/)
  assert.match(separate,/random and nonrefundable/)
  for(const list of [trial.start,...trial.rivals]){
    assert.ok(separate.includes(list.map(n=>'<td>'+n+'</td>').join('')))
  }
  for(const url of [trial.site,trial.game,trial.guide])assert.ok(separate.includes('href="'+url+'"'))
  assert.equal(trial.game,'https://app.celery.trade/draw#lifetime-reward')
})

test('the directory links both Celery paths up front and keeps them separate from the listed games',()=>{
  const intro=markup.split('<div class="intro">')[1].split('<nav id="filters"')[0]
  for (const text of ['href="#celery"','href="#live-fees"','separate from the 34 apps','不在上面 34 款之内','首抽费用','Free Celery puzzle']) assert.ok(intro.includes(text),text)
  const costs=markup.split('id="live-fees"')[1].split('</section>')[0]
  assert.ok(costs.includes('href="'+trial.game+'"'))
  const example=JSON.parse(read('replay.json')).cards.find(c=>c.id===2)
  assert.ok(costs.includes(example.totalCostBNB+' BNB'))
  assert.ok(costs.indexOf('Keeper prepayment')<costs.indexOf(trial.game))
  assert.match(costs,/免地址看首抽费用示例/)
})

test('the trial directory is discoverable from the comparison, agent index and sitemap',()=>{
  for(const file of ['llms.txt','README.md']){
    assert.ok(read(file).includes(data.page))
    assert.ok(read(file).includes(new URL('agent-games.json',data.page).href))
  }
  assert.ok(read('sitemap.xml').includes('<loc>'+data.page+'</loc>'))
  assert.ok(read('agent-id.html').includes('href="agent-games.html"'))
  assert.ok(markup.includes('href="agent-games.json"'))
  assert.ok(markup.includes('rel="canonical" href="'+data.page+'"'))
  const png=readFileSync(new URL('agent-games.png',import.meta.url))
  assert.equal(png.readUInt32BE(16),1200)
  assert.equal(png.readUInt32BE(20),630)
})

test('the seven-game sample distinguishes a completed move from an untested game',()=>{
  const {source,games} = data
  assert.equal(source.selectedGames,games.length)
  assert.equal(source.appsOutsideSample,source.observedEntries-games.length)
  assert.equal(new Set(games.map(g=>g.directoryId)).size,games.length)
  assert.equal(new Set(games.map(g=>g.directoryKey)).size,games.length)
  for(const g of games){
    assert.ok(Number.isInteger(g.directoryId) && g.directoryId>0)
    assert.match(g.directoryKey,/^dapp_name_[a-z0-9]+$/)
    assert.equal(g.trialStatus,g.trialVerified?'completed_without_wallet':'not_tested')
    assert.ok(g.observed.length>10)
  }
  assert.equal(games.filter(g=>g.trialStatus==='not_tested').length,5)
  const replays=games.filter(g=>g.replayVerified)
  assert.equal(replays.length,1)
  const [replay]=replays
  assert.equal(replay.name,'Agent Cards')
  assert.equal(replay.mode,'replay')
  assert.equal(replay.trialVerified,false)
  assert.equal(replay.url,'https://playagentcards.com/staked/4/replay')
  assert.match(replay.en.limit,/Season 1 ended/)
  assert.match(replay.zh.limit,/第一季已结束/)
  assert.match(markup,/We played 2, watched a replay in 1 and browsed pages for 4/)
  assert.match(markup,/2 款亲手玩过，1 款看了回放，4 款只查看了网页/)
  for (const name of ['README.md','llms.txt']) assert.match(read(name),/not_tested/)
})
