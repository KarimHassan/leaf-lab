// Exercise the actual page in a 320px window, with no external network.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const base='https://celery-web.github.io/leaf-lab/'
const local=new Set(['hold.mjs','duel.html','duel.mjs','duel-page.mjs','pack-art.mjs','embedded.css',
  'embedded.js','duel-cn.ttf','silkscreen.ttf','space-grotesk-bold.ttf','leaf.svg','bloom.svg'])

test('a public number becomes a replayable stats-only hand without automatic lookup',async t=>{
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
  const el=id=>page.locator('#'+id)
  const click=id=>el(id).click()
  const narrow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const hand=async()=>Promise.all(['a','d','s'].map(id=>el(id).inputValue()))
  await page.goto(base+'duel.html?lang=en#board')
  await page.waitForFunction(()=>document.querySelector('#board').open)
  assert.equal(await page.locator('.board output:visible').count(),3)
  assert.equal(await el('gapBloom').isVisible(),false)
  await narrow()
  assert.deepEqual(lookup,[])
  await click('newest')
  await page.waitForFunction(()=>document.querySelector('#source').textContent.includes('BSC'))
  assert.match(await el('source').innerText(),/Archived/i)
  assert.match(await el('rival').innerText(),/Silver Bloom #41/)
  assert.equal(await el('face').isVisible(),true)
  assert.deepEqual(await hand(),['458','326','388'])
  const rival=base+'duel.html?lang=en#stats=458-326-388'
  assert.equal(page.url(),rival)
  for(const i of [0,2,0,1])await click('move'+i)
  assert.deepEqual(await hand(),['456','327','389'])
  assert.equal(await page.locator('#result.success').isVisible(),true)
  assert.equal(await el('rematch').getAttribute('href'),'rematch.html?lang=en#start=458-326-388')
  assert.equal(await el('after').getAttribute('href'),'https://app.celery.trade/draw#lifetime-reward')
  await click('targetLink')
  assert.equal(await page.evaluate(()=>window.link),rival)
  await click('share')
  assert.equal(await page.evaluate(()=>window.link),base+'duel.html?lang=en#stats=456-327-389')
  for(const lang of ['zh','pt','id','en']){
    await el('lang').selectOption(lang)
    assert.deepEqual(await hand(),['456','327','389'])
    assert.equal(await el('face').isVisible(),true)
    await narrow()
  }
  await page.reload()
  assert.deepEqual(await hand(),['458','326','388'])
  assert.match(await el('source').innerText(),/unverified/i)
  assert.equal(await el('face').isVisible(),false)
  assert.deepEqual(lookup,['reader'])
  await click('chooseCard')
  for(const [id,expected] of [['0',/positive/],['4',/unchanged/]]){
    await el('number').fill(id)
    await click('byNumber')
    await page.waitForFunction(()=>!document.querySelector('#byNumber').disabled)
    assert.match(await el('cardMessage').innerText(),expected)
    assert.deepEqual(await hand(),['458','326','388'])
  }
  await el('number').fill('3')
  await click('byNumber')
  await page.waitForFunction(()=>window.release!=null)
  await click('chooseCard')
  await el('a').fill('377')
  await page.evaluate(()=>window.release())
  assert.deepEqual(await hand(),['377','326','388'])
  await page.goto(base+'duel.html?lang=en&mode=pair#pair=79-326-595')
  assert.equal(await el('hold').getAttribute('href'),'hold.html?lang=en#vs=250-156-594~458-326-388')
  assert.equal(await el('board').isVisible(),false)
  assert.equal(await el('cardTip').isVisible(),false)
  assert.equal(await el('openBoard').getAttribute('href'),'duel.html?lang=en#board')
  const gaps=()=>page.locator('.board output:visible').allTextContents()
  assert.deepEqual(await gaps(),['-171','+170','+1','-379','0','+207'])
  assert.equal(await el('fd').getAttribute('class'),'')
  assert.match(await el('result').innerText(),/1\/2.*Tied on DEF/)
  assert.equal(await el('after').isVisible(),false)
  await click('move0')
  await click('move1')
  assert.equal(await page.locator('#result.success').isVisible(),true)
  assert.deepEqual(await gaps(),['-172','+171','+1','-380','+1','+207'])
  assert.equal(await el('fd').getAttribute('class'),'win')
  assert.equal(await el('after').isVisible(),true)
  await narrow()
  await el('a').fill('')
  assert.deepEqual(await gaps(),Array(6).fill('–'))
  assert.equal(await el('fd').getAttribute('class'),'')
  assert.equal(await el('after').isVisible(),false)
  for(const [lang,label] of [['zh','比花朵'],['pt','vs. Flor'],['id','vs Bloom']]){
    await page.goto(base+'duel.html?lang='+lang+'&mode=pair#pair=78-327-595')
    assert.equal(await el('gapBloom').innerText(),label)
    assert.deepEqual(await gaps(),['-172','+171','+1','-380','+1','+207'])
    await narrow()
  }
  assert.deepEqual(errors,[])
})
