// Exercise both settlement snapshots locally. No live requests or wallet.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base='https://celery-web.github.io/leaf-lab/'

test('replay splits stay separate from real cards in both languages and modes',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:320,height:680},serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(3600)
  await page.route('**/*',route=>{
    const url=route.request().url(), file=new URL(url).pathname.split('/').pop()
    if(!url.startsWith(base)||!/^[a-z0-9.-]+\.(?:html|js|mjs|svg|css|ttf|json)$/.test(file)){
      errors.push(url)
      return route.abort()
    }
    return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))})
  })
  await page.goto(base+'replay.html?lang=en#targets')
  const slider=page.getByRole('slider'), hint=page.locator('#practiceNote')
  const snapshots=await page.locator('.pull').allTextContents()
  assert.equal(snapshots.length,2)
  async function checkHint(zh) {
    assert.equal(await hint.isVisible(),true)
    assert.match(await hint.innerText(),zh?/不影响实卡属性/:/won’t change your live card/)
    assert.match(await slider.getAttribute('aria-describedby'),/\bpracticeNote\b/)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  }
  await checkHint(false)
  for(const [id,low,high] of [['a',370,374],['b',170,176]]){
    await page.click('#'+id)
    for(const n of [low-1,low,high,high+1,low]){
      await slider.fill(String(n))
      assert.equal(await page.isVisible('#count'),n>=low&&n<=high)
    }
    await page.click('#count')
    assert.match(await page.innerText('#duelRows'),new RegExp((high-low+1)+' splits.*DEF '+low+'–'+high,'s'))
    await checkHint(false)
    assert.deepEqual(await page.locator('.pull').allTextContents(),snapshots)
  }
  await page.click('#lang')
  await checkHint(true)
  await page.click('#two-goals')
  await page.click('#plus')
  await checkHint(true)
  await page.click('#lang')
  await checkHint(false)
  assert.deepEqual(await page.locator('.pull').allTextContents(),snapshots)
  assert.deepEqual(errors,[])
})
