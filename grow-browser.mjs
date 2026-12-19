// Execute the shipped practice page in Chromium. Serve every request in memory.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = 'https://celery-web.github.io/leaf-lab/'
const local = new Set(['grow.html','grow.css','grow.mjs','grow-page.mjs','pack-art.mjs',
  'embedded.css','embedded.js','grow-cn.woff2','silkscreen.ttf','space-grotesk-bold.ttf','leaf.svg','bloom.svg'])

async function practicePage(t, viewport = {width:320,height:820}) {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined})
  t.after(()=>browser.close())
  const errors = []
  const page = await browser.newPage({viewport,serviceWorkers:'block'})
  page.setDefaultTimeout(5000)
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/*', route=>{
    const url = route.request().url(), file = new URL(url).pathname.split('/').pop()
    if (!url.startsWith(base) || !local.has(file)) {
      errors.push(url)
      return route.abort()
    }
    return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))})
  })
  return {page,errors}
}

test('a second challenge in the same tab gets a fresh hand', async t => {
  const {page,errors} = await practicePage(t)
  await page.addInitScript(()=>{
    const samples = [0,0,0,453] // Successful upgrade to 710.
    Object.defineProperty(crypto,'getRandomValues',{value:a=>{
      if (!samples.length) throw new Error('Unexpected random draw')
      a[0] = samples.shift()
      return a
    }})
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.shared = text}}})
  })
  await page.goto(base+'grow.html?lang=en&unused=drop#beat=709')
  await page.locator('#cards button').first().click()
  await page.locator('#cards button').last().click()
  await page.locator('#try').click()
  assert.match(await page.textContent('#match'),/710 vs 709 .*9.10%/)
  await page.locator('#lang').click()
  assert.match(await page.textContent('#match'),/赢了/)
  await page.locator('#sendScore').click()
  const url = (await page.evaluate(()=>window.shared)).split('。').at(-1)
  assert.equal(url,base+'grow.html?lang=zh#beat=710')
  await page.goto(url)
  await page.locator('#title').filter({hasText:'710'}).waitFor()
  assert.equal(await page.textContent('#count'),'0 / 2')
  assert.equal(await page.locator('.line strong').last().textContent(),'594')
  assert.ok(await page.isDisabled('#try'))
  assert.ok(await page.isHidden('#match'))
  assert.ok(await page.isHidden('#sendScore'))
  assert.equal(await page.textContent('#scoreMessage'),'')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.locator('#jump').click()
  assert.equal(page.url(),url)
  assert.deepEqual(errors,[])
})

test('put the duel verdict first, even on a tie, failed upgrade or personal best',async t=>{
  const {page,errors}=await practicePage(t,{width:320,height:530})
  await page.addInitScript(()=>{
    const step=Number(new URL(location.href).searchParams.get('sample'))
    const samples=step===-1?[9500]:[0,0,0,step]
    Object.defineProperty(crypto,'getRandomValues',{value:a=>{
      if(!samples.length)throw new Error('Unexpected random draw')
      a[0]=samples.shift()
      return a
    }})
  })
  for(const [rival,step,en,zh,won,secondary] of [
    [709,437,'Tie · 709','打平',false,'700 reached'],
    [709,285,'You lost · 700','没赢',false,'700 reached'],
    [709,453,'You win! · 710','赢了',true,'700 reached'],
    [594,0,'You win! · 683','赢了',true,'17 short'],
    [594,-1,'Tie · 594','打平',false,'Failed'],
    [712,500,'Matched the max! · 712','追平上限',true,'700 reached'],
    [712,437,'You lost · 709','没赢',false,'700 reached'],
    [null,285,'','',false,'Hit 700!']
  ]){
    await page.goto(base+'grow.html?lang=en&sample='+step+(rival?'#beat='+rival:''))
    await page.locator('#cards button').first().click()
    await page.locator('#cards button').last().click()
    await page.locator('#try').click()
    await page.evaluate(()=>document.fonts.ready)
    assert.ok((await page.innerText('#status')).includes(secondary))
    if(rival===null){
      assert.ok(await page.isHidden('#match'))
      continue
    }
    assert.ok(await page.evaluate(()=>document.querySelector('#match').getBoundingClientRect().top>=0 &&
      document.querySelector('#moves').getBoundingClientRect().bottom<=innerHeight+1))
    for(const label of [en,zh]){
      if(label===zh)await page.locator('#lang').click()
      const text=await page.innerText('#match')
      assert.ok(text.startsWith(label) && text.includes('vs '+rival),text)
      assert.ok(text.includes(String(Math.min(712,rival+1)))&&!text.includes('713'))
      assert.equal(await page.locator('#match').evaluate(el=>el.classList.contains('won')),won)
      assert.ok(await page.evaluate(()=>{
        const size=sel=>parseFloat(getComputedStyle(document.querySelector(sel)).fontSize)
        return size('#match strong')>size('#status') && document.documentElement.scrollWidth<=innerWidth
      }))
    }
    await page.locator('#try').click()
    assert.ok(await page.isHidden('#match'))
    assert.ok(await page.isHidden('#status'))
  }
  assert.deepEqual(errors,[])
})
