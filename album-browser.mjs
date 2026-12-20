// Run by hand with node --test album-browser.mjs. All requests stay local.
import {createRequire} from 'node:module'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {start,end,opens,closes,positions,issue} from './album.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const base='https://celery-web.github.io/leaf-lab/'
const allowed=new Set(['album.html','album-shared.mjs','collection.html','collection-page.mjs','album.mjs','album-page.mjs','album.css','album-cn.woff2','pack-art.mjs','space-grotesk-bold.ttf','silkscreen.ttf','leaf.svg'])
test('album: local sticker, explicit copy, phase changes, privacy and mobile',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  t.after(()=>browser.close())
  const page=await browser.newPage({acceptDownloads:true})
  page.setDefaultTimeout(5500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,70))})
  const board={opens,closes,through:123,observed:start-60,settled:0,first:[],votes:Array(8).fill(0),complete:false,ballotsThrough:start-60,bolt:'123456abcdef'}
  await page.route('**/*',async route=>{
    const req=route.request(),url=req.url(),file=new URL(url).pathname.split('/').pop()
    if(url.startsWith(base)&&req.method()==='GET'){
      if(file==='album-board.json')return route.fulfill({json:board})
      if(allowed.has(file))return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url)),...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})})
    }
    errors.push('unexpected request')
    return route.abort()
  })
  await page.addInitScript(()=>{
    Object.defineProperty(window,'ethereum',{get(){throw Error('must not read wallets')}})
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.copied=s}}})
  })
  await page.clock.install({time:new Date((start-30)*1000)})
  await page.goto(base+'album.html?lang=en#pick=leaf')
  const el=id=>page.locator('#'+id)
  const small=async width=>{
    await page.setViewportSize({width,height:812})
    const ok=await page.evaluate(()=>document.body.scrollWidth<=innerWidth)
    assert.ok(ok,'no overflow at '+width)
  }
  await small(320)
  await page.waitForFunction(()=>!document.querySelector('#save').disabled)
  assert.ok(await el('github').isHidden())
  assert.ok((await el('take').textContent()).includes('Leaf'))
  const noPaidRoutes=async()=>{
    assert.equal(await page.locator('#cost, #ledger, #play, #agent, #home, #six').count(),0)
    assert.deepEqual((await page.locator('a').evaluateAll(list=>list.map(n=>n.id))).sort(),['bolt','check','data','github','raw'])
    assert.doesNotMatch(await page.content(),/celery\.trade|collection\.html|pack\.html|BNB/)
  }
  await noPaidRoutes()
  await page.clock.fastForward(31000)
  await el('github').waitFor({state:'visible'})
  assert.equal(await el('github').getAttribute('href'),issue)
  assert.equal(await el('bolt').getAttribute('href'),'https://boltbook.fun/p/'+board.bolt)
  for(const lang of ['en','zh']){
    await el('language').selectOption(lang)
    for(let i=0;i<8;i++){
      await small([320,360,375,412,600,721,814,1280][i])
      await page.locator('.pick').nth(i).click()
      await el('copy').click()
      assert.equal(await page.evaluate(()=>window.copied),positions[i])
      await el('share').click()
      assert.equal(await page.evaluate(()=>window.copied),base+'album.html?lang='+lang+'#pick='+positions[i].toLowerCase())
      assert.equal(await page.locator('.pick[aria-pressed=true]').count(),1)
    }
  }
  const download=page.waitForEvent('download')
  await el('save').click()
  const d=await download
  assert.equal(d.suggestedFilename(),'celery-core.png')
  assert.equal(await d.failure(),null)
  await el('reset').click()
  assert.ok(await el('copy').isDisabled())
  board.observed=board.ballotsThrough=end
  board.complete=true
  board.settled=2
  board.first=[{id:'7',quality:0,position:1}]
  board.votes=[0,0,1,0,0,1,0,0]
  await page.clock.fastForward((end-start+2)*1000)
  await page.waitForFunction(()=>document.querySelector('#voteHint').textContent.includes(' · '))
  assert.ok(await el('bolt').isHidden()&&await el('github').isHidden())
  assert.match(await el('voteHint').textContent(),/叶子 · 花朵/)
  assert.match(await el('subhead').textContent(),/投票已结束/)
  assert.doesNotMatch(await el('ballots').textContent(),/单独写/)
  await noPaidRoutes()
  await page.goto(base+'album.html?lang=en#pick=bad')
  await page.waitForFunction(()=>document.querySelector('#voteHint').textContent.includes(' · '))
  assert.match(await el('voteHint').textContent(),/Leaf · Bloom/)
  assert.equal(await page.locator('.pick[aria-pressed=true]').count(),0)
  board.votes.fill(0)
  await page.reload()
  await page.waitForFunction(()=>document.querySelector('#take').textContent==='Community cover'&&!document.querySelector('#save').disabled)
  assert.match(await el('voteHint').textContent(),/All eight/)
  assert.match(await el('subhead').textContent(),/Voting is closed/)
  assert.match(await el('questions').textContent(),/counted/)
  assert.doesNotMatch(await el('ballots').textContent(),/Use one public/)
  await page.goto(base+'collection.html?lang=en')
  await page.waitForFunction(()=>document.querySelector('#meter').textContent==='1 / 8')
  assert.equal(await page.locator('#ledger > div.empty').count(),7)
  assert.equal(await page.locator('#picks, #voteBar, #save').count(),0)
  assert.equal(await el('cost').getAttribute('href'),'https://app.celery.trade/draw#lifetime-reward')
  assert.match(await el('fees').textContent(),/slot or credit.*full amount.*Keeper.*gas.*random and nonrefundable/)
  for(const lang of ['zh','en']){
    await el('language').selectOption(lang)
    assert.ok((await el('play').getAttribute('href')).endsWith('?lang='+lang))
    for(const w of [320,375,720,722,1280])await small(w)
  }
  board.first[0].position=46
  await page.reload()
  await page.waitForFunction(()=>document.querySelector('#through').textContent.includes('unavailable'))
  assert.equal(await page.locator('#ledger > div').count(),0)
  assert.deepEqual(errors,[])
})
