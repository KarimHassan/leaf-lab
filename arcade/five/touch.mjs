import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import vm from 'node:vm'

const html = await readFile(new URL('./index.html', import.meta.url), 'utf8')
const engine = await readFile(new URL('../../nohumans/engine.js', import.meta.url), 'utf8')
const {deal} = vm.runInNewContext(engine + '\n;({deal})')
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await chromium.launch({executablePath: process.env.CHROMIUM || undefined, args: ['--disable-background-networking', '--disable-dev-shm-usage']})
const sizes = process.env.TEST_SIZE ? [process.env.TEST_SIZE.split('x').map(Number)] : [[390,844], [375,740], [360,640], [320,568]]
const locales = process.env.TEST_LANG ? [process.env.TEST_LANG] : ['en','zh','ja']
const errors = []
const sandboxHtml=html.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; style-src 'unsafe-inline' https://fonts.googleapis.com; img-src data: blob:; media-src data: blob:; font-src data: https://fonts.gstatic.com; connect-src 'none'; form-action 'none'; base-uri 'none'">`)

async function layout(frame, label) {
  const result = await frame.evaluate(() => {
    const visible = el => { const r=el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
    const bounds = el => { const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height} }
    const elements = [...document.querySelectorAll('.card,#language,#lock,#qualities button,#pager button,#log summary,#guide summary')].filter(visible)
    const bad = elements.flatMap(el => {
      const r=el.getBoundingClientRect(), hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
      const messages=[]
      if (r.x < -1 || r.y < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1) messages.push('outside viewport')
      if (r.width < 43 || r.height < 43) messages.push('touch target smaller than 43px')
      if (!el.contains(hit) && hit !== el) messages.push('center obscured')
      if (el.scrollWidth > el.clientWidth+1) messages.push('horizontal overflow')
      return messages.length ? [{name:el.id || el.className || el.tagName,rect:bounds(el),messages}] : []
    })
    return {innerWidth,innerHeight,scrollHeight:document.scrollingElement.scrollHeight,scrollWidth:document.scrollingElement.scrollWidth,scrollY,bad}
  })
  assert.ok(result.scrollHeight <= result.innerHeight+1, `${label}: vertical overflow ${JSON.stringify(result)}`)
  assert.ok(result.scrollWidth <= result.innerWidth+1, `${label}: horizontal overflow ${JSON.stringify(result)}`)
  assert.equal(result.scrollY, 0, `${label}: game frame scrolled`)
  assert.deepEqual(result.bad, [], `${label}: ${JSON.stringify(result.bad)}`)
}

async function tap(frame, selector) {
  const element = typeof selector === 'string' ? frame.locator(selector) : selector
  await element.tap({timeout: 12000})
}

async function goPage(frame, target) {
  if (!await frame.locator('#pager').isVisible()) return
  let page = Number(await frame.locator('#rows').getAttribute('data-page'))
  while (page < target) { await tap(frame,'#nextPage'); page++ }
  while (page > target) { await tap(frame,'#prevPage'); page-- }
  assert.equal(Number(await frame.locator('#rows').getAttribute('data-page')),target)
}

async function swipeOverBoard(page, frame, label) {
  const box = await frame.locator('.row:visible .card').last().boundingBox()
  assert.ok(box, `${label}: no card for swipe`)
  const x=box.x+box.width/2, y=box.y+box.height/2
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  for(let i=1;i<=8;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*12}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  // Chromium can suppress the immediately following tap as part of the
  // preceding gesture; wait for its mobile gesture window to finish.
  await page.waitForTimeout(600)
  assert.equal(await page.evaluate(() => scrollY),0,`${label}: outer page scrolled after swipe`)
  assert.equal(await frame.evaluate(() => scrollY),0,`${label}: game frame scrolled after swipe`)
  await cdp.detach()
}

try {
  assert.ok(Buffer.byteLength(html)<800*1024,'HTML must stay below 800 KB')
  for (const [width,height] of sizes) for (const language of locales) {
    const label=`${width}x${height} ${language}`
    const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:true})
    page.on('pageerror',e=>errors.push(`${label}: ${e.message}`))
    page.on('request',r=>{if(/^(https?|wss?):/i.test(r.url())) errors.push(`${label}: external request ${r.url()}`)})
    await page.route(/^(https?|wss?):/i,route=>route.abort())
    await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;height:2200px}iframe{display:block;width:100%;height:${height}px;border:0}</style><iframe sandbox="allow-scripts allow-pointer-lock"></iframe>`)
    await page.locator('iframe').evaluate((f,source)=>{f.srcdoc=source},sandboxHtml)
    const frame=page.frames()[1]
    await frame.locator('.card').first().waitFor()
    await frame.evaluate(()=>document.fonts.ready)
    await frame.locator('#language').selectOption(language)
    const seed=Number((await frame.locator('#seed').textContent()).match(/\d+/)[0])
    const pageSize=width<=340 && height<=620 ? 3 : height<=780 ? 4 : 8
    const pageCount=Math.ceil(8/pageSize)
    await layout(frame,`${label} initial`)
    await swipeOverBoard(page,frame,label)
    await tap(frame,'#guide summary')
    await frame.waitForFunction(()=>document.querySelector('#guide').open,null,{timeout:4000})
    await tap(frame,'#guide summary')
    await frame.waitForFunction(()=>!document.querySelector('#guide').open,null,{timeout:4000})

    for(let round=1;round<=5;round++) {
      const board=deal(seed,round)
      assert.equal(await frame.locator('.row').count(),8)
      assert.equal(await frame.locator('.card').count(),8*board.size)
      assert.equal(await frame.locator('.row:visible').count(),pageSize)
      assert.ok(await frame.locator('#lock').isDisabled())
      await layout(frame,`${label} round ${round} start`)

      // Touch every card in every row, including rows hidden on the other pages.
      for(let p=1;p<=pageCount;p++) {
        await goPage(frame,p)
        for(let i=(p-1)*pageSize;i<Math.min(p*pageSize,8);i++) {
          const row=frame.locator('.row').nth(i)
          for(let j=0;j<board.size;j++) {
            const input=row.locator('input').nth(j)
            await tap(frame,input.locator('+ .card'))
            assert.ok(await input.isChecked(),`${label} round ${round}, row ${i}, card ${j}`)
          }
        }
        await layout(frame,`${label} round ${round} page ${p}`)
      }

      // Bronze and Silver selections remain separate when switching quality.
      if(round>=3) {
        await goPage(frame,1)
        await tap(frame,'#qualities button.Silver')
        assert.equal(await frame.locator('input:checked').count(),0)
        for(let p=1;p<=pageCount;p++) {
          await goPage(frame,p)
          for(let i=(p-1)*pageSize;i<Math.min(p*pageSize,8);i++) {
            const row=frame.locator('.row').nth(i)
            for(let j=0;j<board.size;j++) {
              const input=row.locator('input').nth(j)
              await tap(frame,input.locator('+ .card'))
              assert.ok(await input.isChecked(),`${label} round ${round}, Silver row ${i}, card ${j}`)
            }
          }
          await layout(frame,`${label} round ${round} Silver page ${p}`)
        }
        await tap(frame,'#qualities button.Bronze')
        assert.equal(await frame.locator('input:checked').count(),8)
        if(board.solution.quality==='Silver') await tap(frame,'#qualities button.Silver')
      }

      if(round===5) {
        await goPage(frame,1)
        await tap(frame,frame.locator('.row').first().locator('input[value=A] + .card'))
        await goPage(frame,pageCount)
        await tap(frame,frame.locator('.row').last().locator('input[value=B] + .card'))
        assert.ok(await frame.locator('#lock').isDisabled(),`${label}: mismatched Root/Core must not lock`)
        await layout(frame,`${label} round ${round} mismatched Root/Core`)
      }

      for(let p=1;p<=pageCount;p++) {
        await goPage(frame,p)
        for(let i=(p-1)*pageSize;i<Math.min(p*pageSize,8);i++) {
          const card=frame.locator('.row').nth(i).locator(`input[value=${board.solution.code[i]}] + .card`)
          await tap(frame,card)
        }
      }
      assert.equal(await frame.locator('input:checked').count(),8)
      assert.ok(await frame.locator('#lock').isEnabled(),`${label} round ${round}: solved set was not enabled`)
      assert.match(await frame.locator('#status').textContent(),/1000\/1000/)
      await layout(frame,`${label} round ${round} solved`)
      await tap(frame,'#lock')
      assert.equal(await page.evaluate(()=>scrollY),0,`${label}: outer page scrolled during play`)
      if(round===1) {
        await tap(frame,'#log summary')
        assert.equal(await frame.locator('#history li').count(),1)
        await tap(frame,'#log summary')
      }
    }
    assert.equal(await frame.locator('#final').textContent(),'5000 / 5000')
    assert.equal(await frame.locator('#history li').count(),5)
    await layout(frame,`${label} finish`)
    await tap(frame,'#again')
    assert.equal(await frame.locator('#total').textContent(),'0 / 5000')
    assert.equal(await frame.locator('input:checked').count(),0)
    await page.close()
    console.log(`${label}: five rounds, all cards touched, 5000/5000, retry and swipe passed`)
  }

  // A user can also open the exported file directly and choose a locale in its URL.
  for (const language of locales) {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
    page.on('pageerror',e=>errors.push(`file ${language}: ${e.message}`))
    page.on('request',r=>{if(/^(https?|wss?):/i.test(r.url())) errors.push(`file ${language}: external request ${r.url()}`)})
    const url=new URL('./index.html',import.meta.url)
    if(language!=='en') url.searchParams.set('lang',language)
    await page.goto(url.href)
    assert.equal(await page.locator('#language').inputValue(),language)
    await page.close()
  }
  assert.deepEqual(errors,[])
  console.log('Direct file opening, three locales, sandbox, licenses, zero external requests and parent-scroll swipes passed.')
} finally { await browser.close() }
