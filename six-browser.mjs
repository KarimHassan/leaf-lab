// Exercise the actual page in a 320px window, with no external network.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const base='https://celery-web.github.io/leaf-lab/'
const local=new Set(['six.html','six.mjs','six-page.mjs','six.css','six-cn.woff2',
  'duel.mjs','pack-art.mjs','embedded.css','embedded.js','silkscreen.ttf','space-grotesk-bold.ttf','leaf.svg','bloom.svg'])

test('six: play, score, read on demand, share only stats and restore history',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
  t.after(()=>browser.close())
  const errors=[]
  const page=await browser.newPage({viewport:{width:320,height:820},serviceWorkers:'block'})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push(e.message))
  const lookup=[]
  // Stub the card reader at its module boundary. rematch.test.mjs tests the actual RPC.
  await page.route('**/*',route=>{
    const url=route.request().url(),file=new URL(url).pathname.split('/').pop()
    if(url.startsWith(base)&&file==='rematch-card.mjs'){
      lookup.push('reader')
      return route.fulfill({contentType:'text/javascript',body:[
        "const card={id:'41',stats:[458,326,388],quality:1,position:5,tier:2,archived:true,block:2354}",
        "export const readLatestCard=async()=>card",
        "export function readRival(id){",
        " if(id==='3')return new Promise(r=>window.release=()=>r(card))",
        " throw Error(id==='0'?'id':'failed')",
        "}"
      ].join('\n')})
    }
    if(!url.startsWith(base)||!local.has(file)){errors.push(url);return route.abort()}
    return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))})
  })
  await page.addInitScript(()=>{
    Object.defineProperty(window,'ethereum',{get(){throw Error('wallet access')}})
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.link=text}}})
  })
  const l=x=>page.locator('#'+x)
  const score=()=>l('outcome').innerText()
  const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.goto(base+'six.html?lang=en')
  await page.evaluate(()=>document.fonts.ready)
  await fit()
  assert.deepEqual(lookup,[])
  await page.locator('#picks button').nth(1).click()
  assert.match(await score(),/Best pick!/)
  await l('lang').click()
  assert.match(await score(),/最佳选择/)
  await fit()
  await l('next').click()
  await page.locator('#picks button').nth(2).click()
  await l('next').click()
  await page.locator('#picks button').first().click()
  assert.match(await score(),/12 \/ 12/)
  await l('copy').click()
  assert.equal(await page.evaluate(()=>window.link.split('https:').pop()),'//celery-web.github.io/leaf-lab/six.html?lang=zh')
  assert.deepEqual(lookup,[])
  await fit()
  await l('next').click()
  await l('lang').click()
  await l('own').click()
  await l('number').fill('0004')
  await l('byNumber').click()
  assert.match(await l('message').innerText(),/positive/)
  assert.deepEqual(lookup,[])
  await l('number').fill('6')
  await l('byNumber').click()
  await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Could not'))
  assert.equal(await l('number').inputValue(),'6')
  assert.equal(await page.locator('#picks button').count(),3)
  await l('number').fill('3')
  await l('byNumber').click()
  await page.waitForFunction(()=>!!window.release)
  await l('own').click()
  await page.waitForFunction(()=>!document.querySelector('#recent').disabled)
  await page.evaluate(()=>window.release())
  assert.equal(await page.locator('#picks button').count(),3)
  await l('own').click()
  await l('recent').click()
  await page.waitForFunction(()=>document.querySelector('#your').textContent.includes('#41'))
  assert.match(await score(),/Archived.*2354/)
  await fit()
  await l('copy').click()
  const shared=await page.evaluate(()=>window.link.match(/https:.*/)[0])
  assert.equal(shared,base+'six.html?lang=en#stats=458-326-388')
  assert.equal(await l('practice').getAttribute('href'),'rematch.html?lang=en#start=458-326-388')
  assert.equal(await l('cost').getAttribute('href'),'https://app.celery.trade/draw#lifetime-reward')
  await page.goto(shared)
  await page.waitForFunction(()=>document.querySelector('#track').textContent==='Unverified')
  assert.match(await score(),/2 of 6/)
  await page.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject()})
  await l('copy').click()
  assert((await l('manual').inputValue()).endsWith(shared))
  await page.goto(base+'six.html?lang=en#stats=458-326-388&id=41')
  await page.waitForFunction(()=>document.querySelector('#picks button'))
  assert.equal(await l('manual').inputValue(),'')
  await page.goBack()
  await page.waitForFunction(()=>document.querySelector('#track').textContent==='Unverified')
  await page.goForward()
  await page.waitForFunction(()=>document.querySelector('#picks button'))
  await page.goto(base+'six.html?lang=zh#lookup')
  await page.waitForFunction(()=>document.querySelector('#lookup').open)
  await fit()
  assert.deepEqual(lookup,['reader'])
  assert.deepEqual(errors,[])
})
