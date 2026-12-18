import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read = name => readFile(new URL(name, import.meta.url),'utf8')
const html = await read('index.html')
const engine = await read('../../nohumans/engine.js')
assert.ok(html.includes(engine))
assert.ok(Buffer.byteLength(html) < 5e6)
for(const name of ['LICENSE','SpaceGrotesk-LICENSE.txt','Silkscreen-LICENSE.txt']){
  assert.ok(html.includes(await read('../../'+name)))
}
const content = html.replace(/<!--[^]*?-->/g,'').replace(/data:[^;]+;base64,[A-Za-z0-9+/=]+/g,'')
assert.doesNotMatch(content, /https?:|<a\b|<form\b|<script src|<iframe\b|fetch\(|XMLHttpRequest|localStorage|sessionStorage|WebSocket|\.trade|wallet|payment|NoHumans|\bBNB\b|Keeper|NFT|postMessage|analytics/i)
new vm.Script(html.match(/<script>([^]*?)<\/script>/)[1])
const {deal,assess} = vm.runInNewContext(engine + '\n;({deal,assess})')
for(const seed of [0,1,1876009502,4294967295]){
  for(let n=1;n<=5;n++){
    const b = deal(seed,n)
    assert.equal(b.size,n < 4 ? 2 : 3)
    assert.equal(b.linked,n===5)
    assert.equal(Object.keys(b.sets).length,n < 3 ? 1 : 2)
    assert.equal(assess(b,b.solution.quality,b.solution.code).points,1000)
    assert.equal(assess(b,'Bronze','--------').valid,false)
    if(n===5)assert.equal(b.solution.code[0],b.solution.code[7])
  }
}
console.log('Standalone file, licenses and 20 boards checked')
if(!process.argv.includes('--browser')) process.exit(0)
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-dev-shm-usage','--disable-background-networking']})
try{
  const page=await browser.newPage({hasTouch:true,offline:true})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.setContent('<iframe sandbox="allow-scripts" style="position:fixed;inset:0;width:100%;height:100%;border:none"></iframe>')
  await page.locator('iframe').evaluate((f,source)=>{f.srcdoc=source},html)
  const f=page.frames()[1]
  const x=s=>f.locator(s)
  await x('.card').first().waitFor()
  await f.evaluate(()=>document.fonts.ready)
  assert.equal(await x('#language').inputValue(),'en')
  assert.equal(await x('#lock').textContent(),'Lock set')
  const seed=Number((await x('#seed').textContent()).split(' ')[1])
  for(let n=1;n<=5;n++){
    const b = deal(seed,n)
    const {quality,code}=b.solution
    assert.equal(await x('.row').count(),8)
    assert.equal(await x('.card').count(),b.size*8)
    assert.ok(await x('#lock').isDisabled())
    await x('.card').first().tap()
    if(n>=3) {
      await x('button.Silver').tap()
      assert.equal(await x('input:checked').count(),0)
      await x('button.Bronze').tap()
      assert.equal(await x('input:checked').count(),1)
    }
    for(const lang of ['zh','ja','en']){
      await x('#language').selectOption(lang)
      assert.equal(await x('input:checked').count(),1)
      assert.equal(await x('#history li').count(),n-1)
      assert.equal(await x('#lock').textContent(),{en:'Lock set',zh:'锁定计分',ja:'確定する'}[lang])
      for(const [width,height] of [[320,568],[390,844],[578,690],[820,630],[844,390],[1024,720],[1280,720]]){
        await page.setViewportSize({width,height})
        const spills=await f.evaluate(()=>[...document.querySelectorAll('html,.row,.card,.toolbar,.intro,button,.stat,.meter,#total')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className||el.tagName,el.scrollWidth-el.clientWidth]))
        if(spills.length) errors.push({n,lang,width,spills:spills.slice(0,2)})
      }
    }
    if(n>=3)await x('button.'+quality).tap()
    await page.setViewportSize({width:390,height:844})
    if(n===5){
      await x('input[name=Core][value=B]+.card').tap()
      assert.ok(await x('#lock').isDisabled())
    }
    for(let i=0;i<code.length;i++){
      const row=x('.row').nth(i)
      await row.locator('input[value='+code[i]+']+.card').tap()
    }
    assert.equal(await x('input:checked').count(),8)
    assert.ok(await x('#lock').isEnabled())
    assert.match(await x('#status').textContent(),/Perfect set/)
    await x('#language').selectOption(n%2?'ja':'zh')
    assert.ok(await x('#lock').isEnabled())
    await x('#lock').tap()
  }
  assert.equal(await x('#final').textContent(),'5000 / 5000')
  await x('#language').selectOption('en')
  assert.equal(await x('#history li').count(),5)
  assert.equal(await x('#summary').textContent(),'5 / 5 perfect sets')
  await x('#again').tap()
  assert.equal(await x('#total').textContent(),'0 / 5000')
  assert.equal(await x('input:checked').count(),0)
  assert.deepEqual(errors,[])
  console.log('Browser passed. Five rounds, three languages, seven sizes, touch, replay and no network requests.')
} finally {
  await browser.close()
}
