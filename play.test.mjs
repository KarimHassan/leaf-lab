// Offline browser checks. Run with Node and Chromium, no npm dependencies.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {setTimeout as pause} from 'node:timers/promises'

const profile = await mkdtemp(join(tmpdir(), 'leaf-slider-'))
const browser = spawn(process.env.CHROMIUM || 'chromium', [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-background-networking',
  '--disable-component-update', '--no-first-run', '--remote-debugging-pipe',
  '--user-data-dir=' + profile
], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe']})

let buffer = '', next = 0, sessionId
const pending = new Map(), external = []
browser.stdio[4].setEncoding('utf8').on('data', chunk => {
  const lines = (buffer + chunk).split('\0')
  buffer = lines.pop()
  for (const line of lines) {
    const msg = JSON.parse(line)
    if (msg.method === 'Network.requestWillBeSent' && /^https?:/.test(msg.params.request.url)) {
      external.push(msg.params.request.url)
    }
    if (msg.id) pending.get(msg.id)?.(msg)
  }
})
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++next
    const timeout = setTimeout(() => reject(new Error(method + ' timed out')), 15000)
    pending.set(id, msg => {
      pending.delete(id)
      clearTimeout(timeout)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    })
    browser.stdio[3].write(JSON.stringify({id, method, params, sessionId}) + '\0')
  })
}
async function run(expression) {
  const {result, exceptionDetails} = await cdp('Runtime.evaluate', {expression, awaitPromise:true, returnByValue:true})
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text)
  return result.value
}

function exercise() {
  const byId = id => document.getElementById(id)
  const slider = byId('split'), warning = byId('lockWarning'), rows = [...document.querySelectorAll('.stat')]
  const values = () => rows.map(r => Number(r.querySelector('span').textContent))
  const check = (ok, message) => { if (!ok) throw new Error(message + ' at width ' + innerWidth) }
  const adjust = n => {
    slider.value = n
    slider.dispatchEvent(new Event('input'))
    const stats = values()
    check(stats.every(v => v >= 1) && stats.reduce((a,b) => a+b) === 1000, 'legal split')
  }
  const layout = () => {
    for (const el of document.querySelectorAll('html,.work,.stat,#lockWarning,#controls,#bounds')) {
      check(el.scrollWidth <= el.clientWidth+1, 'overflow in ' + (el.id || el.className || el.tagName))
    }
    check(slider.getBoundingClientRect().bottom <= byId('action').getBoundingClientRect().top, 'slider overlaps action')
  }
  for (const lang of ['en','zh-CN']) {
    byId('reset').click()
    if (document.documentElement.lang !== lang) byId('lang').click()
    const link = byId('albumChallenge')
    const dest = new URL(link.href)
    check(link.getBoundingClientRect().bottom <= 170 && link.offsetWidth > 0, 'pack race above puzzles')
    check(dest.pathname.endsWith('/pack.html') && dest.searchParams.get('race') === '14', 'fixed deck')
    check(dest.searchParams.get('lang') === lang.slice(0,2), 'pack language')
    check(warning.hidden && slider.disabled, 'initial state')
    check(/Switch to|切换到/.test(link.innerText), 'header distinguishes the other game')
    check(/SPD.+594.+DEF.+200/.test(byId('goal').innerText), 'show the first move and the goal together')
    check(rows[2].classList.contains('start') && /Start|开始/.test(rows[2].innerText), 'first move is visible on the button')
    rows[2].click()
    check(!slider.disabled && !rows.some(r=>r.classList.contains('start')), 'first move reveals slider')
    check(/44/.test(byId('advice').innerText), 'live defense gap before first adjustment')
    adjust(207)
    check(/\b1\b/.test(byId('advice').innerText), 'one point short')
    adjust(206)
    check(/Next stage|下一关/.test(byId('action').innerText), '200 defense completes stage one')
    byId('reset').click()
    rows[0].click()
    adjust(400)
    byId('action').click()
    check(!warning.hidden && byId('stats').classList.contains('changed'), 'warning with hint')
    rows[1].click()
    check(String(values())==='250,156,594' && slider.value==='250', 'switch restores base')
    adjust(427)
    rows[1].click()
    check(String(values())==='250,156,594' && warning.hidden && slider.disabled, 'unlock restores base')
    for (const [fixed,total,win] of [[2,406,206],[0,750,400],[1,844,427]]) {
      rows[fixed].click()
      check(rows.every(r=>r.getAttribute('aria-describedby')==='lockWarning'), 'accessible warning')
      check(byId('caption').textContent.includes(total), 'combined points')
      check(slider.min==='1' && +slider.max===total-1 && slider.step==='1', 'range')
      check(byId('bounds').textContent.includes(total-1) && /at least 1|至少留 1/.test(byId('bounds').textContent), 'range help')
      const moving = [0,1,2].filter(i=>i!==fixed)
      for (const v of [0,total,win]) {
        adjust(v)
        const [a,b] = moving
        check(values()[a]===Math.max(1,Math.min(total-1,v)) && values()[b]===total-values()[a], 'range limit')
        check(!warning.hidden && /resets your split|重置本关配点/.test(warning.innerText), 'warning visible')
        check(rows[fixed].getAttribute('aria-pressed')==='true', 'locked indicator')
        layout()
      }
      byId('action').click()
      check(warning.hidden && slider.disabled,'warning removed after advancing')
    }
    check(byId('controls').hidden, 'finished all three stages')
    const offer=byId('next'), preview=byId('packs')
    check(offer.nextElementSibling===byId('action'), 'fee preview precedes replay')
    check(preview.href==='https://app.celery.trade/draw', 'production offer')
    check(preview.getAttribute('aria-describedby')==='cost' && /Keeper/.test(byId('cost').innerText) &&
      /BNB/.test(byId('cost').innerText) && /nonrefundable|不可退款/.test(byId('cost').innerText), 'fees visible')
    check(document.querySelectorAll('#next').length===1 && offer.scrollWidth<=offer.clientWidth+1,'one offer fits')
    byId('lang').click()
    check(document.querySelectorAll('#next').length===1 && /wallet|钱包/.test(preview.innerText),'language switch keeps preview')
    byId('action').click()
    check(offer.previousElementSibling.matches('main > section') && !offer.classList.contains('after-play'), 'reset restores original placement')
  }
}

try {
  const {targetId} = await cdp('Target.createTarget', {url:'about:blank'})
  sessionId = (await cdp('Target.attachToTarget', {targetId,flatten:true})).sessionId
  await cdp('Network.enable')
  await cdp('Network.setBlockedURLs', {urls:['http://*','https://*']})
  await cdp('Page.enable')
  for (const defense of [null,150,155,156,160]) {
    const url = new URL('index.html', import.meta.url)
    if (defense) url.searchParams.set('relay',defense)
    await cdp('Page.navigate', {url:url.href})
    for (let i=0; i<100; i++) {
      await pause(30)
      if (await run(`location.href===${JSON.stringify(url.href)} && document.readyState==='complete' && !!document.querySelector('.stat')`)) break
    }
    if (defense) {
      assert.ok(await run("document.getElementById('albumChallenge').hidden"))
      assert.ok(await run(`document.getElementById('lockWarning').hidden && document.getElementById('split').max === '${999-defense}' &&
        document.getElementById('bounds').textContent.includes('${999-defense}') && document.getElementById('caption').textContent.includes('${1000-defense}')`))
    } else {
      await run('document.fonts.ready.then(()=>true)')
      for (const width of [320,360,390,680,681,768,1280]) {
        await cdp('Emulation.setDeviceMetricsOverride',{width,height:800,mobile:false,deviceScaleFactor:1})
        await run('(' + exercise + ')()')
      }
    }
  }
  // Exercise the player restrictions without contacting a third party.
  const embedded = await readFile(new URL('embedded.js', import.meta.url),'utf8')
  assert.equal(await run(`(async()=>{
    const frame=document.createElement('iframe')
    frame.sandbox='allow-scripts allow-same-origin'
    frame.referrerPolicy='no-referrer'
    const ready=new Promise(resolve=>{frame.onload=resolve})
    frame.srcdoc='<a target="_blank" href="https://app.celery.trade/draw">Offer</a><script>'+${JSON.stringify(embedded)}+'</script>'
    document.body.append(frame)
    await ready
    const doc=frame.contentDocument
    doc.querySelector('a').click()
    const box=doc.querySelector('dialog[open]')
    const field=box.querySelector('textarea')
    if(field.value!==doc.querySelector('a').href||field.selectionEnd!==field.value.length||!field.readOnly)return false
    box.querySelector('button').click()
    return !box.open
  })()`),true)
  // Isolate GameHavn's sandbox. The website button leads specifically to the
  // draw page, so the guide and other links must keep the plain fallback.
  assert.equal(await run(`(async()=>{
    const frame=document.createElement('iframe')
    frame.sandbox='allow-scripts allow-same-origin'
    const loaded=new Promise(resolve=>{frame.onload=resolve})
    frame.srcdoc='<a id="dest" target="_blank">Offer</a>'
    document.body.append(frame)
    await loaded
    const doc=frame.contentDocument
    const script=doc.createElement('script')
    script.textContent=${JSON.stringify(embedded.replace(/const parentOrigin = .*/, "const parentOrigin = 'https://gamehavn.com'"))}
    doc.body.append(script)
    const link=doc.getElementById('dest')
    for(const lang of ['en','zh-CN','ja']) {
      doc.documentElement.lang=lang
      link.href='https://app.celery.trade/draw'
      link.click()
      const popup=doc.querySelector('dialog[open]')
      const details=popup.querySelector('details')
      if(!popup.innerText.includes('View website') || !popup.innerText.includes('Play now') || !popup.innerText.includes('BNB') || details.open) return false
      details.querySelector('summary').click()
      if(!details.open || details.querySelector('textarea').value!==link.href) return false
      popup.querySelector('button').click()
      if (popup.open) return false
    }
    link.href='https://app.celery.trade/agents/'
    link.click()
    const popup=doc.querySelector('dialog[open]')
    return !popup.querySelector('details') && popup.querySelector('textarea').value===link.href
  })()`), true)
  assert.deepEqual(external,[])
  console.log('Bilingual warnings, lock changes, point limits, progression, relay and layouts passed.')
} finally {
  if (browser.exitCode === null) {
    browser.kill()
    await once(browser, 'exit')
  }
  await rm(profile, {recursive:true,force:true,maxRetries:3})
}
