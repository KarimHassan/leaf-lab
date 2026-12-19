import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {limits,inspect,kind,units,comparePair,oneCardFunds,oneBronzePositionPercent} from './offer.mjs'

test('one specific Bronze position uses the same Standard round as the quote',()=>{
  const round=[0n,0n,0n,0n,0n,0n,0n,0n,6000n,2500n,1000n,400n,100n,0n]
  assert.equal(oneBronzePositionPercent(round),'7.5')
  assert.equal(oneBronzePositionPercent(round.with(8,1n).with(9,8499n)),'0.00125')
  assert.equal(oneBronzePositionPercent(round.with(8,0n).with(9,8500n)),'0')
  for(const bad of [round.slice(1),round.with(13,1n),round.with(8,6001n),round.with(8,-1n).with(9,8501n)]) {
    assert.throws(()=>oneBronzePositionPercent(bad),/round/)
  }
  const page=readFileSync(new URL('offer.html',import.meta.url),'utf8')
  assert.match(page,/id="upfront"[\s\S]+id="included"[\s\S]+id="targetOdds"[\s\S]+id="breakdown"/)
})

test('reserved cards and holder claims use separate limits',()=>{
  const round=[0n,0n,1000000n,20n,4n,2n]
  const status=[1n,40n,100n,1n,0n,0n,0n]
  assert.deepEqual(limits(round,status),{standardCardsLeft:'999996',standardSupply:'1000000',holderClaimsToday:40,holderDailyLimit:100,holderClaimsLeft:60})
  for(const cap of [40n,15n,0n]){
    status[2]=cap
    assert.equal(limits(round,status).holderClaimsLeft,0)
    assert.equal(kind(status,0n,0n),'automatic')
  }
  assert.throws(()=>limits(round,[1n,65536n,20n]))
  assert.throws(()=>limits([0n,0n,9n,0n,2n,3n],status))
})

test('card and Keeper amounts use exact decimals',()=>{
  assert.equal(units(0n),'0')
  assert.equal(units(1n),'0.000000000000000001')
  assert.equal(units(47400000000000n),'0.0000474')
  assert.equal(units(50000000n,9),'0.05')
  assert.equal(units(10n**19n),'10')
})

test('a claimed reward takes precedence over the lifetime waiver',()=>{
  for(const holder of [0n,1n])for(const streak of [0n,1n])for(const used of [0n,1n])for(const invite of [0n,1n,5n,2n**96n]){
    const eligible=holder||streak||(invite?1n:1n-used)
    const status=[1n,0n,100n,eligible,holder,used,holder]
    assert.equal(kind(status,streak,invite),holder?'holder':streak?'streak':invite?'invite':used?'none':'automatic')
    status[3]=1n-eligible
    assert.throws(()=>kind(status,streak,invite))
  }
  assert.throws(()=>kind([1n,0n,1n,1n,0n,0n,0n],2n,0n))
  for(const bad of [-1n,2n**256n,undefined,'0'])assert.throws(()=>kind([1n,0n,1n,1n,0n,0n,0n],0n,bad))
})

test('invalid input and an unrecognized deployment send no address to a node',async t=>{
  const fake='0x'+'2'.repeat(40)
  const fetch=t.mock.method(globalThis,'fetch', async url=>{
    assert.equal(new URL(url).host,'celery-pub.github.io')
    assert(!url.includes(fake))
    return Response.json({chainId:56,deploymentBlock:1,mint:fake,tasks:fake,settlementQueue:fake})
  })
  for(const value of ['0x'+'0'.repeat(40),'0x'+'a'.repeat(64),'0x12','0x'+'z'.repeat(40)]){
    await assert.rejects(inspect(value),/address/)
  }
  assert.equal(fetch.mock.callCount(),0)
  await assert.rejects(inspect(fake),/deployment/)
  assert.equal(fetch.mock.callCount(),1)
})

test('one waiver, one two-card batch and two different prepaid fees',()=>{
  const one=[20802n,1n,0n,0n,0n,0n,0n,0n,1n,0n]
  const pair=[20802n,3n,300000000000000000n,689423082491495n,43514644000n,55340232221132331574n,1797374662n,0n,1n,0n]
  const batch=(a,b)=>comparePair(a,b,47400000000000n,70800000000000n)
  assert.deepEqual(batch(one,pair),{
    quantity:2,extraCredits:0,cardBNB:'0.000689423082491495',keeperBNB:'0.0000708',
    additionalCardBNB:'0.000689423082491495',additionalKeeperBNB:'0.0000234',
    subtotalBNB:'0.000760223082491495',additionalBNBBeforeGas:'0.000712823082491495',networkGasBNB:null
  })
  const paid=one.with(2,1n).with(3,150000000000000n).with(9,1n)
  const paidPair=batch(paid,pair.with(9,2n))
  assert.equal(paidPair.additionalBNBBeforeGas,'0.000562823082491495')
  assert.equal(paidPair.extraCredits,2)
  assert.equal(paidPair.additionalCardBNB,'0.000539423082491495')
  assert.equal(paidPair.additionalKeeperBNB,'0.0000234')
  const flat=comparePair(paid,pair.with(9,1n).with(3,paid[3]+1n),5n,5n)
  assert.equal(flat.additionalKeeperBNB,'0')
  assert.equal(flat.additionalCardBNB,'0.000000000000000001')
  assert.equal(flat.additionalBNBBeforeGas,flat.additionalCardBNB)
  for(const col of [0,7,8]) assert.throws(()=>batch(one,pair.with(col,5n)))
  assert.throws(()=>batch(one,pair.with(9,2n)))
  assert.throws(()=>batch(one,pair.with(3,0n)))
  assert.throws(()=>batch(one,pair.with(2,0n)))
  assert.throws(()=>comparePair(one,pair,5n,4n))
})

test('wallet funding includes the quoted cost, excluding separate network gas',()=>{
  assert.deepEqual(oneCardFunds(0n,47400000000000n),{
    defaultReservationBNB:'0.0001422',subtotalBNB:'0.0000474',unusedAtQuoteBNB:'0.0000948',networkGasBNB:null
  })
  assert.deepEqual(oneCardFunds(101n,11n),{
    defaultReservationBNB:'0.000000000000000136',subtotalBNB:'0.000000000000000112',
    unusedAtQuoteBNB:'0.000000000000000024',networkGasBNB:null
  })
  assert.throws(()=>oneCardFunds(-1n,1n))
  assert.throws(()=>oneCardFunds(1n,0n))
})

test('the read-only quote shows request and settlement outcomes beside the amounts',()=>{
  const html=readFileSync(new URL('offer.html',import.meta.url),'utf8')
  const js=readFileSync(new URL('offer-page.mjs',import.meta.url),'utf8')
  assert.match(html,/<dl id="breakdown"><\/dl>\s*<div id="feeOutcomes">/)
  assert.match(html,/id="upfront"[\s\S]+id="change"[\s\S]+id="targetOdds"/)
  assert.match(js,/request succeeds at this quote.*q\.unusedAtQuoteBNB.*same transaction, before the card arrives/)
  assert.match(js,/按当前报价请求成功.*同一笔交易内退回.*q\.unusedAtQuoteBNB/)
  for(const field of ['onRevert','onPaid']){
    const english=html.split('<p id="'+field+'">')[1].split('</p>')[0]
    assert.ok(js.includes("show('"+field+"', t('"+english+"'"))
  }
  assert.match(js,/回滚.*Gas.*Keeper/)
  assert.match(js,/已付费用不退.*重试.*无需再付费.*不保证/)
})

test('Standard schedule matches finalized round 1 at BSC block 139864210',()=>{
  const html=readFileSync(new URL('offer.html',import.meta.url),'utf8')
  const details=html.match(/<section id="round-1"[\s\S]*?<\/section>/)[0]
  const times=[...details.matchAll(/<time .*?datetime="([^"]+)"/g)].map(m=>Date.parse(m[1])/1000)
  assert.deepEqual(times,[1797327846,1828863846])
  for(const phrase of ['Keeper prepayment','nonrefundable','early','Agent ID is optional','network gas','credit','/api/v1/draw-quote']){
    assert.ok(details.includes(phrase))
  }
})

test('the standard link opens Draw and the personal quote names the correct entry and confirmation',()=>{
  for (const path of ['offer.html','offer-page.mjs','index.html','play.js','replay.html']){
    const source=readFileSync(new URL(path,import.meta.url),'utf8')
    assert.match(source,/“Check my quote” opens the “Watch an address” form.*“Watch this address”.*RPC provider.*“Lifetime offer”.*“Review 1 Standard card”/)
    if (!['offer.html','index.html'].includes(path))
      assert.match(source,/点「Check my quote」会打开「Watch an address」表单.*「Watch this address」.*RPC.*「Lifetime offer」.*「Review 1 Standard card」/)
    if (path.startsWith('offer'))assert.match(source,/Sample costs.*Check my quote/)
  }
})
