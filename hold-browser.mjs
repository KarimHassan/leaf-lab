import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const root='https://celery-web.github.io/leaf-lab/'
const url=root+'hold.html'
const local=new Set(['hold.html','hold-page.mjs','hold.mjs','hold-words.mjs','hold-cn.woff2','hold.css',
 'duel.mjs','pack-art.mjs','embedded.css','embedded.js','space-grotesk-bold.ttf','leaf.svg','bloom.svg','six.css','silkscreen.ttf','six-cn.woff2'])

test('hold: a player can share two opponents without disclosing the build or reading a wallet',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:320,height:740},serviceWorkers:'block'})
  page.setDefaultTimeout(4500)
  const errors=[], reads=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
    const uri=new URL(route.request().url()), file=uri.pathname.split('/').pop()
    if(uri.href.startsWith(root)&&file==='rematch-card.mjs'){
      reads.push(file)
      return route.fulfill({contentType:'text/javascript',body:[
        "const rival={stats:[250,156,594],archived:true,block:82472}",
        "export async function readRival(id){",
        " if(id==='7')return new Promise(r=>window.release=()=>r(rival))",
        " if(id==='41')return rival",
        " throw Error('invalid')",
        "}"
      ].join('\n')})
    }
    if(!uri.href.startsWith(root)||!local.has(file)){errors.push(file);return route.abort()}
    return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))})
  })
  await page.addInitScript(()=>{
    Object.defineProperty(window,'ethereum',{get(){throw Error('unexpected wallet')}})
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.shared=text}}})
  })
  const get=id=>page.locator('#'+id)
  const click=id=>get(id).click()
  const score=()=>get('outcome').innerText()
  const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.goto(url+'?lang=en&ignore=123')
  await page.evaluate(()=>document.fonts.ready)
  await fit()
  assert.equal(await score(),'')
  assert.equal(await get('answer').isVisible(),false)
  await click('lock')
  assert.match(await score(),/499 \/ 100 \/ 401/)
  assert.doesNotMatch(await score(),/496/)
  await click('dp')
  await click('sp')
  assert.equal(await score(),'')
  await click('lock')
  assert.match(await score(),/496 \/ 102 \/ 402/)
  assert.match(await score(),/82,866/)
  await click('share')
  assert.equal(await page.evaluate(()=>window.shared),url+'?lang=en#vs=600-100-300~100-500-400')
  await click('sample')
  assert.equal(await score(),'')
  await click('impossible')
  assert.match(await score(),/solution exists/)
  await click('answer')
  assert.match(await score(),/76 \/ 328 \/ 596/)
  await get('armor').fill('600')
  await get('pace').fill('400')
  await click('lock')
  assert.equal(await score(),'')
  assert.match(await get('tip').innerText(),/at least/)
  await click('create')
  await get('n00').fill('65536')
  await click('apply')
  assert.match(await get('message').innerText(),/65,535/)
  assert.equal(await get('cards').locator('tr').count(),2)
  assert.deepEqual(reads,[])
  await get('number').fill('00')
  await click('lookup')
  assert.deepEqual(reads,[])
  await get('number').fill('7')
  await click('lookup')
  await page.waitForFunction(()=>!!window.release)
  await get('slot').selectOption('1')
  await page.evaluate(()=>window.release())
  assert.equal(await get('n00').inputValue(),'65536')
  await get('number').fill('41')
  await click('lookup')
  await page.waitForFunction(()=>document.getElementById('message').innerText.includes('82472'))
  assert.match(await get('message').innerText(),/Archived/)
  assert.equal(await get('n10').inputValue(),'250')
  await get('n00').fill('417')
  await get('lang').selectOption('zh')
  assert.equal(await get('n00').inputValue(),'417')
  await click('apply')
  assert.match(page.url(),/lang=zh#vs=417-156-594~250-156-594$/)
  await page.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject()})
  await click('share')
  assert.equal(await get('manual').inputValue(),page.url())
  await page.goto(url+'?lang=pt#vs=2-2-996~2-2-996')
  await click('impossible')
  assert.match(await score(),/Acertou/)
  await fit()
  await get('lang').selectOption('id')
  assert.match(await score(),/Benar/)
  await fit()
  await page.goto(url+'?lang=id#vs=1-1-1~2-2-2&card=42')
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('tidak valid'))
  assert.equal(await get('default').getAttribute('aria-pressed'),'true')
  await fit()
  assert.deepEqual(reads,['rematch-card.mjs'])
  assert.deepEqual(errors,[])
})
