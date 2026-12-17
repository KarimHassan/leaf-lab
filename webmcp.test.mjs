import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gradeBuild, pickCard, compareCosts, registerPuzzleTools, quoteSummary, publicQuote} from './webmcp.mjs'

const data = file => JSON.parse(readFileSync(new URL(file, import.meta.url)))
const spec = data('challenge.json')
const cards = data('replay.json')

test('every legal slider position agrees with the three tasks', () => {
  for (const [stage, left, right, goal] of [
    [1, 'ATK', 'DEF', b => b.DEF >= 200],
    [2, 'DEF', 'SPD', b => b.DEF >= 400 && b.SPD >= 300],
    [3, 'ATK', 'SPD', b => b.ATK-b.SPD >= 10 && b.ATK-b.SPD <= 40]
  ]) {
    const max = spec.start[left]+spec.start[right]
    for (let n=1; n<max; n++) {
      const build = {...spec.start, [left]: n, [right]: max-n}
      assert.equal(gradeBuild(spec, {stage, build}).passed, goal(build))
    }
  }
  assert.equal(gradeBuild(spec).task.stage, 1)
  assert.throws(() => gradeBuild(spec, {stage: 4}))
  assert.throws(() => gradeBuild(spec, {build: {ATK: 206, SPD: 594}}))
  for (const v of ['206', 206.1, 0, -1, 999]) {
    assert.throws(() => gradeBuild(spec, {build:{ATK:v,DEF:200,SPD:594}}))
  }
  assert.equal(gradeBuild(spec,{build:{ATK:205,DEF:200,SPD:594}}).passed, false)
  assert.equal(gradeBuild(spec,{build:{ATK:205,DEF:200,SPD:595}}).passed, false)
})

test('choices are independent and the fee examples match the replay', () => {
  assert.equal(pickCard(cards).held.length, 6)
  assert.equal(pickCard(cards).receipt, undefined)
  for(const [i,choice] of ['A','B'].entries()) {
    const receipt = pickCard(cards,{choice}).receipt
    const card = cards.cards[i]
    assert.equal(receipt.id, card.id)
    assert.equal(receipt.cardPriceBNB, '0')
    assert.equal(receipt.keeperPrepaymentBNB, cards.keeperPrepaymentBNB)
    assert.equal(receipt.requestGasBNB, card.gas)
    assert.equal(receipt.totalCostBNB, card.totalCostBNB)
    assert.equal(receipt.requestURL, 'https://bscscan.com/tx/' + card.request)
    assert.equal(receipt.settlementURL, 'https://bscscan.com/tx/' + card.settlement)
  }
  assert.deepEqual(pickCard(cards,{choice:'B'}).missing,['Bloom'])
  assert.equal(pickCard(cards,{choice:'A'}).occupied,6)
  assert.throws(()=>pickCard(cards,{choice:'C'}))
  assert.equal(compareCosts(cards).cards[1].totalCostBNB,'0.0000724402')
  assert.equal(compareCosts(cards).liveGame.offer, spec.liveGame.offer)
})

function example() {
  const cardPrice = {bnb:'0',bnbWei:'0'}
  const keeperPrepayment = {bnb:'0.0000474',bnbWei:'47400000000000'}
  const transactionValueBeforeGas = {bnb:'0.0001422',bnbWei:'142200000000000'}
  return {
    schema:'celery.draw-quote.v1', chainId:56, round:{tier:'Standard'}, block:{number:'139551070',timestamp:Math.floor(Date.now()/1000)},
    agentIdRequired:false, example:{quantity:1, cardPrice, keeperPrepayment, cardPlusKeeper:{...keeperPrepayment},
      agentDefaultReservation:{transactionValueBeforeGas}}
  }
}

test('public sample keeps reserve and fees separate and rejects inconsistent values', () => {
  const q = example()
  const report = quoteSummary(q)
  assert.equal(report.totalBeforeGasBNB, '0.0000474')
  assert.equal(report.defaultReservationBeforeGasBNB,'0.0001422')
  assert.equal(report.unusedAtQuoteBNB,'0.0000948')
  assert.equal(report.networkGasBNB,null)
  assert.equal(report.agentIdRequired,false)
  assert.throws(() => quoteSummary({...q, chainId:1}))
  assert.throws(() => quoteSummary({...q, round:{tier:'Premium'}}))
  q.example.cardPrice = {bnb:'0.1',bnbWei:'1'}
  assert.throws(() => quoteSummary(q))
  q.example.cardPrice = {bnb:'0.1',bnbWei:'100000000000000000'}
  assert.throws(() => quoteSummary(q))
  const short = example()
  short.example.agentDefaultReservation.transactionValueBeforeGas = short.example.cardPrice
  assert.throws(() => quoteSummary(short))
})

test('five read-only tools work without wallet, network or UI state', async () => {
  const tools = new Map()
  await registerPuzzleTools(undefined)
  await registerPuzzleTools({registerTool(t) {tools.set(t.name,t)}}, data, () => quoteSummary(example()))
  assert.equal(tools.size,5)
  for (const tool of tools.values()) {
    assert.equal(tool.annotations.readOnlyHint, true)
    assert.equal(tool.annotations.consequentialHint, false)
    const result = await tool.execute(tool.name==='celery_check_request_budget'
      ? {valueBNB:'0.0001422',gasLimit:'658669',priceGwei:'0.05',budgetBNB:'0.0001'}
      : {})
    assert.equal(result.isError,undefined)
    assert.ok(JSON.parse(result.content[0].text))
  }
  const response = await tools.get('celery_pick_card').execute({choice:'bad'})
  assert.equal(response.isError,true)
})

test('relay seats match browser optima for even and odd defense values', () => {
  for (let DEF=150; DEF<=160; DEF++) {
    for (const goal of ['speed','attack']) {
      const input = {goal, relayDefense:DEF}
      const info = gradeBuild(spec,input)
      assert.equal(info.start.DEF,DEF)
      assert.equal(info.task.stage,3)
      if (DEF===156) assert.equal(info.play,spec.relay.swap[goal])
      assert.equal(info.swap,gradeBuild(spec,{...input,goal:goal==='speed'?'attack':'speed'}).play)
      const winners=[]
      for(let ATK=1; ATK<1000-DEF; ATK++){
        const build={ATK,DEF,SPD:1000-DEF-ATK}
        if(gradeBuild(spec,{...input,build}).passed) winners.push(ATK)
      }
      assert.deepEqual(winners,[goal==='speed'?Math.ceil((1000-DEF+10)/2):Math.floor((1000-DEF+40)/2)])
    }
  }
  for(const input of [{relayDefense:161},{goal:'attack'},{relayDefense:156,stage:1},{relayDefense:155,goal:'invalid'}]) {
    assert.throws(()=>gradeBuild(spec,input))
  }
})

test('both card builds agree with the replay slider and only perfect moves get a handoff', async () => {
  const tools = new Map()
  await registerPuzzleTools({registerTool(t){tools.set(t.name,t)}}, file => data(file))
  const play=tools.get('celery_pick_card')
  assert.equal(play.annotations.readOnlyHint,true)
  assert.deepEqual(play.inputSchema.properties.build.required,['ATK','DEF','SPD'])
  for(const [choice,index,lock,other,min,link] of [
    ['A',0,'ATK','SPD',380,'#leaf'],['B',1,'SPD','ATK',200,'#bloom']
  ]) {
    const card=cards.cards[index]
    const total=card.ATK+card.DEF+card.SPD
    const first=pickCard(cards,{choice})
    assert.equal(first.puzzle.total,total)
    assert.equal(total,index===0?1172:1000)
    assert.equal(first.puzzle.lock,lock)
    assert.equal(first.puzzle.minDEF,min)
    assert.equal(first.puzzle.maximize,other)
    assert.equal(first.puzzle.next,undefined)
    for (let d=1;d<total-card[lock];d++) {
      const build={[lock]:card[lock],DEF:d,[other]:total-card[lock]-d}
      const {puzzle}=pickCard(cards,{choice,build})
      assert.equal(puzzle.valid,d>=min)
      assert.equal(puzzle.perfect,d===min)
      if(d===min) {
        const response=await play.execute({choice,build})
        const result=JSON.parse(response.content[0].text)
        assert.equal(result.puzzle.next.play,'https://celery-web.github.io/leaf-lab/replay.html'+link)
        assert.equal(result.puzzle.next.choice,index?'A':'B')
      } else {
        assert(puzzle.feedback.length)
        assert.equal(puzzle.next,undefined)
      }
    }
  }
  for(const build of [{ATK:457,DEF:380,SPD:335},{ATK:458,DEF:380,SPD:330}]) {
    assert.equal(pickCard(cards,{choice:'A',build}).puzzle.valid,false)
  }
  for(const build of [{ATK:459.5,DEF:380,SPD:160.5}, {ATK:459}, null, {ATK:458,DEF:380,SPD:334,extra:1}]) {
    assert.equal((await play.execute({choice:'A',build})).isError,true)
  }
  assert.throws(()=>pickCard(cards,{build:{ATK:458,DEF:380,SPD:162}}))
})

const rpcExample = () => ({
  example:true, chainId:56, round:1, quantity:1, pack:'Standard', block:139595466,
  at:new Date(Math.floor(Date.now()/1000)*1000).toISOString(), cardBNB:'0', keeperBNB:'0.0000474',
  subtotalBNB:'0.0000474', defaultReservationBNB:'0.0001422'
})

test('use only the public API on success and refuse invalid or restricted responses', async t => {
  let response, calls = 0
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url,'https://app.celery.trade/api/v1/draw-quote')
    assert.equal(options.credentials,'omit')
    assert.equal(options.redirect,'error')
    return response
  })
  const run = () => publicQuote(() => {calls++; return rpcExample()})
  response = Response.json(example())
  assert.equal((await run()).source, 'https://app.celery.trade/api/v1/draw-quote')
  for(const status of [400,401,403,404,429,500]) {
    response = new Response(null,{status})
    await assert.rejects(run(),/unavailable/)
  }
  for(const block of [0,-1,Date.now(),Math.floor(Date.now()/1000)-121]) {
    const invalid = example()
    invalid.block.timestamp = block
    response = Response.json(invalid)
    await assert.rejects(run(),/timestamp/)
  }
  const inconsistent = example()
  inconsistent.example.keeperPrepayment.bnbWei = '1'
  response = Response.json(inconsistent)
  await assert.rejects(run(),/wei/)
  response = new Response('<html></html>')
  await assert.rejects(run())
  assert.equal(calls,0)
})

test('only a timeout or transient gateway error triggers a fresh synthetic read', async t => {
  let status, calls = 0
  t.mock.method(globalThis,'fetch',async () => {
    if(status==='timeout') throw new DOMException('expired','TimeoutError')
    return new Response(null,{status})
  })
  for(status of [502,503,504,'timeout']) {
    const report = await publicQuote((...args) => {
      assert.deepEqual(args,[])
      calls++
      return rpcExample()
    })
    assert.equal(report.source,'https://bsc-dataseed.bnbchain.org/')
    assert.equal(report.totalBeforeGasBNB,'0.0000474')
    assert.equal(report.block,'139595466')
    assert.match(report.example,/No personal/)
    assert.equal(report.unusedAtQuoteBNB,'0.0000948')
    assert.equal(report.networkGasBNB,null)
    assert.match(report.fees,/gas costs extra/)
    assert.ok(!JSON.stringify(report).includes('0x'))
  }
  assert.equal(calls,4)
})

test('failed or suspect reads do not return amounts to an agent', async t => {
  t.mock.method(globalThis,'fetch',async () => new Response(null,{status:503}))
  for(const invalid of [{example:false},{round:2},{chainId:1},{quantity:2},{at:'invalid'},
    {at:'2020-01-01T00:00:00Z'},{subtotalBNB:'0'},{defaultReservationBNB:'0.05'},{keeperBNB:'0'}]) {
    await assert.rejects(publicQuote(()=>({...rpcExample(), ...invalid})), /No verified Standard/)
  }
  const tools = new Map()
  await registerPuzzleTools({registerTool(tool){tools.set(tool.name,tool)}})
  const result = await tools.get('celery_standard_quote').execute({publicAddress:'ignored'})
  assert.equal(result.isError,true)
  assert.match(result.content[0].text,/Retry later/)
  assert.doesNotMatch(result.content[0].text,/\d|ignored/)
})

test('browser budget tool rejects incomplete previews and never makes a request', async()=>{
  const tools=new Map()
  const fail=()=>{throw new Error('Network access')}
  await registerPuzzleTools({registerTool(t){tools.set(t.name,t)}},fail,fail)
  const tool=tools.get('celery_check_request_budget')
  const sample={valueBNB:'0.0001422',gasLimit:'658669',priceGwei:'0.05',budgetBNB:'0.0001'}
  assert.deepEqual(tool.inputSchema.required,Object.keys(sample))
  for(const invalid of [{},{...sample,priceGwei:0.05},{...sample,budgetBNB:''},{...sample,unexpected:'1'}]){
    assert.equal((await tool.execute(invalid)).isError,true)
  }
  const compare=async limit=>JSON.parse((await tool.execute({...sample,budgetBNB:limit})).content[0].text)
  const actual=await compare(sample.budgetBNB)
  assert.equal(actual.maxRequestBNB,'0.00017513345')
  assert.equal(actual.differenceBNB,'0.00007513345')
  assert.equal(actual.withinBudget,false)
  assert.equal(actual.authorization,false)
  assert.equal((await compare('0')).withinBudget,false)
  assert.equal((await compare('0.000175133449999999')).withinBudget,false)
  assert.equal((await compare('0.000175133450000001')).differenceBNB,'0.000000000000000001')
  const exact=await compare(actual.maxRequestBNB)
  assert.equal(exact.withinBudget,true)
  assert.equal(exact.differenceBNB,'0')
  assert.equal(exact.authorization,false)
})
