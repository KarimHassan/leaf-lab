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
  assert.deepEqual(errors,[])
})
