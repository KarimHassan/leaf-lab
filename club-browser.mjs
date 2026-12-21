// Local fixtures only. Never load Telegram, send a message or access a wallet.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const base='https://celery-web.github.io/leaf-lab/'
const labels={en:'Say “Leaf”',zh:'回「叶子」',ja:'「葉」と書いて',pt:'Digite “Folha”',id:'Ketik “Daun”'}
const pages={
  pack:['pack.html?race=14&lang=en#picks=AAAAAABBACAAAA','#language',['en','zh','ja']],
  duel:['duel.html?lang=en#stats=275-335-390','#lang',['en','zh','pt','id']],
  six:['six.html?lang=en','#lang',['en','zh','pt','id']]
}
async function fixture(t,parent){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:390,height:820},serviceWorkers:'block'})
  const errors=[]
  page.setDefaultTimeout(8000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
    const address=route.request().url(),file=new URL(address).pathname.split('/').pop()
    if(parent && address===parent){
      return route.fulfill({contentType:'text/html',body:
        '<iframe width="320" height="700" sandbox="allow-scripts allow-same-origin" src="'+base+pages.six[0]+'"></iframe>'})
    }
    if(!address.startsWith(base)||!/^[a-z0-9.-]+\.(html|css|js|mjs|ttf|woff2|svg)$/.test(file)){
      errors.push(address)
      return route.abort()
    }
    return route.fulfill({path:fileURLToPath(new URL(file,import.meta.url))})
  })
  return {page,errors}
}

for(const [name,[url,selector,langs]] of Object.entries(pages)){
  test(name+' offers an optional fixed club link after a result and hides it on restart',async t=>{
    const {page,errors}=await fixture(t)
    await page.goto(base+url)
    const club=page.locator('#club')
    assert.equal(await club.count(),1)
    assert.ok(await club.isHidden())
    if(name==='pack'){
      await page.selectOption('#group','blind')
      for(const [i,pick] of Array.from('ACAAAACBBC').entries()){
        if(i)await page.locator('#open').click()
        assert.ok(await club.isHidden())
        await page.locator('#hand button').nth('ABC'.indexOf(pick)).click()
      }
    }else if(name==='duel'){
      for(const id of [0,2,0,1])await page.locator('#move'+id).click()
      assert.ok(await page.locator('#result.success').isVisible())
    }else await page.locator('#picks button').nth(1).click()

    for(const lang of langs){
      await page.selectOption(selector,lang)
      await club.waitFor({state:'visible'})
      assert.ok((await club.innerText()).includes(labels[lang]))
      assert.match(await club.innerText(),/Telegram · 18(\+|歳以上)/)
      assert.equal(await club.getAttribute('href'),'https://t.me/CeleryCardClub')
      assert.equal(await club.getAttribute('target'),'_blank')
      assert.equal(await club.getAttribute('rel'),'noopener noreferrer')
      for(const width of [320,360,390,768,1366]){
        await page.setViewportSize({width,height:820})
        await page.evaluate(()=>document.fonts.ready)
        const ok=await club.evaluate(a=>{
          const box=a.getBoundingClientRect()
          return box.height>=43&&box.left>=0&&box.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth
        })
        assert.ok(ok,name+' '+lang+' '+width)
      }
    }
    await page.locator({pack:'#open',duel:'#reset',six:'#next'}[name]).click()
    assert.ok(await club.isHidden())
    assert.deepEqual(errors,[])
  })
}

test('a frame without popups preserves the hand and offers the plain club URL',async t=>{
  const parent='https://gamehavn.com/fixture'
  const {page,errors}=await fixture(t,parent)
  await page.goto(parent)
  const frame=page.frameLocator('iframe')
  await frame.locator('#picks button').nth(1).click()
  const before=await frame.locator('#outcome').innerText()
  await frame.locator('#club').click()
  const dialog=frame.locator('dialog.practice-link[open]')
  assert.equal(await dialog.locator('textarea').inputValue(),'https://t.me/CeleryCardClub')
  await dialog.locator('button').click()
  assert.equal(await frame.locator('#outcome').innerText(),before)
  assert.equal(page.context().pages().length,1)
  assert.equal(page.url(),parent)
  assert.deepEqual(errors,[])
})
