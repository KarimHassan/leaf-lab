import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inspect,kind,units} from './offer.mjs'

test('card and Keeper amounts use exact decimals',()=>{
  assert.equal(units(0n),'0')
  assert.equal(units(1n),'0.000000000000000001')
  assert.equal(units(47400000000000n),'0.0000474')
  assert.equal(units(50000000n,9),'0.05')
  assert.equal(units(10n**19n),'10')
})

test('a claimed reward takes precedence over the lifetime waiver',()=>{
  for(const holder of [0n,1n])for(const streak of [0n,1n])for(const used of [0n,1n]){
    const eligible=holder||streak||1n-used
    const status=[1n,0n,100n,eligible,holder,used,holder]
    assert.equal(kind(status,streak),holder?'holder':streak?'streak':used?'none':'automatic')
    status[3]=1n-eligible
    assert.throws(()=>kind(status,streak))
  }
  assert.throws(()=>kind([1n,0n,1n,1n,0n,0n,0n],2n))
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
