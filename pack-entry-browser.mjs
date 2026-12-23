// The agent page sends just the letter picked on its first hand.
// Serve the released page from disk, with no network or wallet.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = 'https://celery-web.github.io/leaf-lab/'

test('resume a first pick once without affecting shared races or free play', async t => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined})
  t.after(()=>browser.close())
  const page = await browser.newPage({viewport:{width:320,height:740},serviceWorkers:'block'})
  const errors = []
  page.setDefaultTimeout(4000)
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/*', route=>{
    const url = route.request().url(), file = new URL(url).pathname.split('/').pop()
    if (!url.startsWith(base) || !/^[a-z0-9.-]+\.(?:html|js|mjs|svg|css|ttf)$/.test(file)) {
      errors.push(url)
      return route.abort()
    }
    return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))})
  })
  const start = base+'pack.html?race=14&lang=en'
  const selected = page.locator('#hand .picked')
  for (const [locale,rule,notice,noBronze] of [
    ['en', /8 different Bronze/i, /random.+BNB/i, /No Bronze/],
    ['zh', /8 个不同的青铜/, /随机.+BNB/, /没有青铜/],
    ['ja', /ブロンズ.*8種/, /ランダム.+BNB/, /ブロンズなし/],
  ]) {
    await page.goto(base+'pack.html?race=14&lang='+locale)
    const hand=page.locator('#hand button')
    await hand.first().waitFor()
    assert.match(await page.innerText('#rule'),rule)
    assert.match(await page.innerText('#fees'),notice)
    assert.equal(await selected.count(),0)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await hand.nth(2).click()
    assert.equal(await page.innerText('#count'),'0 / 8')
    await page.locator('#open').click()
    await hand.first().click()
    await page.locator('#open').click()
    assert.match(await page.innerText('#tip'),noBronze)
    await hand.nth(1).click()
    assert.equal(await page.innerText('#count'),'1 / 8')
  }
  for(const [i,letter] of Array.from('ABC').entries()){
    await page.goto(start+'#first='+letter)
    await selected.waitFor()
    assert.equal(await selected.count(),1)
    assert.match(await selected.innerText(),[/Leaf/i,/Bloom/i,/Crown/i][i])
    assert.equal(await page.textContent('#moves'),'Your picks · '+letter)
    assert.equal(await page.textContent('#count'),i===0?'1 / 8':'0 / 8')
    assert.equal(page.url(),start)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.locator('#open').click()
    assert.match(await page.innerText('#round'),/2 \/ 14/)
    await page.locator('#hand button').last().click()
    assert.equal(await page.textContent('#moves'),'Your picks · '+letter+'C')
    await page.reload()
    assert.equal(await selected.count(),0)
  }
  await page.goto(start+'#first=A&next=C')
  assert.equal(await selected.count(),0)
  await page.goto(start+'#picks=ACCACACBBC')
  await page.locator('#rival').waitFor()
  assert.equal(await selected.count(),0)
  await page.goto(start+'#first=B')
  await selected.waitFor()
  assert.ok(await page.isHidden('#rival'))
  await page.goto(base+'pack.html?lang=en#first=A')
  assert.ok(await page.isVisible('#open'))
  assert.equal(await selected.count(),0)
  for(const locale of ['en','zh','ja']){
    await page.goto(base+'pack.html?lang='+locale)
    const choice=page.locator('#challenge')
    await choice.waitFor({state:'visible'})
    await page.waitForFunction(lang=>document.documentElement.lang.startsWith(lang),locale)
    const link=new URL(await choice.getAttribute('href'),page.url())
    assert.equal(link.searchParams.get('lang'),locale)
    assert.equal(link.searchParams.get('race'),'14')
    assert.equal(link.hash,'#picks=AAAAAABBACAAAA')
    assert.match(await choice.innerText(),/7.*8/)
    assert.ok(await choice.evaluate(el=>el.getBoundingClientRect().bottom<innerHeight && document.documentElement.scrollWidth<=innerWidth))
    await choice.click()
    await page.locator('#rival').waitFor()
    assert.match(await page.title(),/14/)
    assert.equal(await page.locator('#hand button').count(),3)
    assert.equal(await selected.count(),0)
    assert.ok(await choice.isHidden())
    await page.goto(base+'pack.html?lang='+locale+'#002-485-742')
    await page.locator('#hand button').first().waitFor()
    assert.ok(await choice.isHidden())
    assert.ok(await page.locator('#round').isVisible())
  }
  assert.deepEqual(errors,[])
})

test('an assisted run, an open-deck opponent and a replay are never mistaken for blind wins', async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:375,height:812},serviceWorkers:'block'})
  const errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/*', route=>{
    const url=route.request().url(), file=new URL(url).pathname.split('/').pop()
    if (!url.startsWith(base) || !/^[a-z0-9.-]+\.(?:html|js|mjs|svg|css|ttf)$/.test(file)) {
      errors.push(url)
      return route.abort()
    }
    return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))})
  })
  const start=base+'pack.html?race=14&lang=en'
  const next=async (picks)=>{
    for(const [i,pick] of Array.from(picks).entries()){
      if(i || await page.locator('#hand button').first().isDisabled())await page.locator('#open').click()
      await page.locator('#hand button').nth('ABC'.indexOf(pick)).click()
    }
  }
  const group=page.locator('#group')
  const rival='#picks=AAAAAABBACAAAA'
  await page.goto(start+'&group=blind'+rival)
  await group.waitFor()
  assert.equal(await group.inputValue(),'')
  await group.selectOption('blind')
  await page.locator('#pace-toggle').check()
  assert.equal(await group.inputValue(),'hint')
  await page.locator('#pace-toggle').uncheck()
  assert(await page.locator('#mode-blind').evaluate(o=>o.disabled && o.matches(':disabled')))
  await page.selectOption('#language','ja')
  assert.equal(await group.inputValue(),'hint')
  assert.equal(new URL(page.url()).searchParams.get('group'),'blind')
  await page.selectOption('#language','en')
  await next('ACAAAACBBC')
  assert.equal(await page.innerText('#finish'),'Compare routes only')
  const note = page.locator('#first-look #review')
  assert.equal(await note.count(),1)
  assert.equal(await note.locator('#game').getAttribute('href'),'https://app.celery.trade/draw#lifetime-reward')
  assert.equal(await page.locator('#game').count(),1)
  assert(await page.locator('#first-terms').isVisible())
  assert.match(await page.innerText('#first-terms'),/^18\+ .*BNB/)
  assert.match(await page.innerText('#tip'),/\d\/8/)
  assert(await page.locator('#game').evaluate(el=>el.getAttribute('aria-describedby').includes('first-terms')))
  assert.ok(await note.locator('#watch').isHidden())
  await note.locator('summary').click()
  for(const lang of ['zh','ja','en']){
    await page.selectOption('#language',lang)
    assert.match(await note.locator('summary').innerText(),/Check my quote/)
    const text = await note.locator('#watch').innerText()
    for(const label of ['Watch an address','Watch this address','RPC','Review 1 Standard card'])assert.ok(text.includes(label))
    assert.ok(await note.evaluate(n=>n.scrollWidth<=n.clientWidth+1))
  }
  await note.locator('summary').click()
  await page.locator('#open').click()
  assert.equal(await page.locator('#offer-link #review').count(),1)
  assert.equal(await page.locator('#game').getAttribute('href'),'https://app.celery.trade/draw')
  assert(await page.locator('#first-terms').isHidden())
  assert.equal(await page.locator('#watch').count(),1)
  assert.equal(await group.inputValue(),'replay')
  assert(await page.locator('#mode-blind').evaluate(o=>o.disabled && o.matches(':disabled')))
  await page.goto(start+'&group=blind'+rival)
  await group.selectOption('blind')
  await next('ACAAAACBBC')
  assert.match(await page.innerText('#finish'),/beat the shared run/)
  await page.goto(start+rival)
  await group.selectOption('blind')
  await next('A')
  await page.locator('#open').click()
  await page.locator('#nudge').click()
  await page.waitForFunction(()=>document.querySelector('#group').value==='hint')
  await page.locator('#nudge').click()
  assert(await page.locator('#mode-blind').evaluate(o=>o.disabled && o.matches(':disabled')))
  await page.locator('#duel').click()
  await page.locator('#send-hand').click()
  assert.equal(await group.inputValue(),'open')
  await next('CAAAACBBC')
  assert.equal(await page.innerText('#finish'),'Compare routes only')
  await page.goto(base+'pack.html?lang=en')
  assert(await page.locator('#play-mode').isHidden())
  assert.deepEqual(errors,[])
})

test('finish a shared race on a small phone without placing a new control under the last pick',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
  t.after(()=>browser.close())
  const page=await browser.newPage({
    viewport:{width:360,height:640},hasTouch:true,isMobile:true,
    reducedMotion:'reduce',serviceWorkers:'block'
  })
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/*',route=>{
    const url=route.request().url(),file=new URL(url).pathname.split('/').pop()
    if(!url.startsWith(base)||!/^[a-z0-9.-]+\.(?:html|js|mjs|svg|css|ttf)$/.test(file)){
      errors.push(url)
      return route.abort()
    }
    return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))})
  })
  page.setDefaultTimeout(8000)
  await page.goto(base+'pack.html?race=14&lang=en#picks=AAAAAACBACAAAA')
  const hand=page.locator('#hand button')
  await hand.first().waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const picks='AAAAAACBACAAAA'
  let lastRowBottom
  for(const [i,pick] of [...picks].entries()){
    if(i)await page.tap('#open')
    const card=hand.nth('ABC'.indexOf(pick))
    if(i===picks.length-1){
      await card.scrollIntoViewIfNeeded()
      lastRowBottom=await page.locator('#hand').evaluate(e=>e.getBoundingClientRect().bottom)
    }
    await card.tap()
  }
  assert.match(await page.innerText('#tip'),/7\/8/)
  for(const selector of ['#open','#duel','#share','#game']){
    const box=await page.locator(selector).boundingBox()
    assert(box && box.y>=lastRowBottom,selector)
  }
  for(const selector of ['#first-terms','#game']){
    assert(await page.locator(selector).evaluate(el=>{
      const b=el.getBoundingClientRect()
      return b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&
        el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    }),selector)
  }
  assert.equal(await page.locator('#game').getAttribute('target'),'_blank')
  assert.equal(await page.locator('#game').getAttribute('href'),'https://app.celery.trade/draw#lifetime-reward')
  await page.tap('#open')
  assert(await page.locator('#first-terms').isHidden())
  assert.equal(await page.locator('#offer-link #game').count(),1)
  assert.deepEqual(errors,[])
})
