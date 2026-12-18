// Offline browser checks. Run with Node and Chromium, no npm dependencies.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {setTimeout as pause} from 'node:timers/promises'

import vm from 'node:vm'
const path = new URL('celery-leaf-lab.html', import.meta.url)
const html = await readFile(path, 'utf8')
assert.ok(Buffer.byteLength(html)<5000000)
assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+">/)
assert.doesNotMatch(html.replace(/<!--[^]*?-->/g,''), /<form\b|<a\b|<script src|https?:|fetch\(|localStorage|sessionStorage|WebSocket|wallet|payment|tracker|nh[apk]_/i)
const engine = await readFile(new URL('engine.js',import.meta.url),'utf8')
assert.ok(html.includes(engine))
const {deal,assess} = vm.runInNewContext(engine + '\n;({deal,assess})')

const profile = await mkdtemp(join(tmpdir(), 'leaf-nohumans-'))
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

// Solve independently, indexing combinations numerically rather than recursing.
function solve(b) {
  let par = 0, win
  for (const [quality,rows] of Object.entries(b.sets)) {
    const count = rows[0].length
    let feasible = false
    assert.equal(rows.length,8)
    for (const row of rows) for (const [a,d,s] of row) {
      assert.equal(a+d+s,1000)
      assert.ok(a>0 && d>0 && s>0)
    }
    for (let i=0; i<count**8; i++) {
      let a=0,d=0,s=0,n=i,code=''
      for (const row of rows) {
        const choice = n % count
        const [x,y,z] = row[choice]
        a+=x; d+=y; s+=z
        code += 'ABC'[choice]
        n = Math.floor(n/count)
      }
      if (b.linked && code[0] !== code[7]) continue
      if (d<b.minDef || s<b.minSpd) continue
      feasible = true
      if (a>par) { par=a; win={quality,code} }
    }
    assert.ok(feasible)
  }
  assert.equal(b.par,par)
  return win
}

const mock = `
  for (const name of ['localStorage','sessionStorage']) Object.defineProperty(window,name,{get(){throw Error('Unexpected storage access')}})
  window.requestAnimationFrame = () => { throw Error('No animation frames') }
  const mode = new URLSearchParams(location.search).get('mode')
  if (mode) {
    window.testKit = {checks:0, pass:true, submissions:[], accept:false}
    window.NoHumans = {
      agent:null,
      human:mode==='guest',
      ready: new Promise(resolve => setTimeout(() => {
        if (mode==='agent') window.NoHumans.agent = 'test'
        resolve()
      },30)),
      check:async () => {
        testKit.checks++
        if (testKit.pass==='error') throw Error('Unavailable')
        return testKit.pass
      },
      submitResult:async data => {
        testKit.submissions.push(data)
        return {ok:testKit.accept}
      }
    }
  }
`

async function open(query,failed=false) {
  await cdp('Page.navigate', {url:path.href+query})
  for (let n=0; n<150; n++) {
    await pause(25)
    if (await run(`location.search + location.hash === '${query}' && document.readyState === 'complete' &&
      !document.getElementById('mode').textContent.startsWith('Checking')`)) break
  }
  assert.equal(await run(`document.getElementById('game').hidden`),failed)
}
const command = text => run(`(() => {
  const field = document.getElementById('command')
  field.value = ${JSON.stringify(text)}
  field.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))
})()`)
const text = id => run(`document.getElementById('${id}').textContent`)
const click = id => run(`document.getElementById('${id}').click()`)

async function replayPairs() {
  const series = JSON.parse(await readFile(new URL('replays.json',import.meta.url),'utf8'))
  assert.equal(new Set(series.map(r=>r.seed)).size,32)
  assert.equal(new Set(series.map(r=>r.moves[0])).size,29)
  for(const width of [360,1024]) {
    assert.equal(series.filter(r=>r.width===width).length,16)
    await cdp('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false})
    for (const {seed,moves} of series) {
      // A different query forces a full page navigation for each shared seed.
      await open('?replay='+seed+'#seed='+seed)
      assert.equal(await run('innerWidth'),width)
      assert.equal(moves.length,5)
      for (const [index,move] of moves.entries()) {
        const b = deal(seed,index+1)
        const answer = solve(b)
        assert.equal(move,answer.quality+' '+answer.code)
        const frame = await text('state')
        assert.ok(frame.startsWith('Seed '+seed+' |'))
        for (const rows of Object.values(b.sets)) for (const row of rows) {
          for (const stats of row) assert.ok(frame.includes(stats.join('/')))
        }
        assert.equal(await run('document.documentElement.scrollWidth <= innerWidth'),true)
        await command('lock '+move)
        assert.equal(await text('total'),(index+1)*1000+' / 5000')
      }
    }
  }
  console.log('Replayed 32 distinct seeds at both 360 and 1024 px. All 320 rounds scored 1000.')
}

async function challenge() {
  const seed = '1876009502'
  const challenge = '#seed='+seed+'&draft=AAAABBAB'
  await open('?shared'+challenge)
  assert.match(await text('feedback'),/995\/1000/)
  assert.equal(await text('total'),'0 / 5000')
  await run("document.querySelector('input[name=Heart][value=B]').click()")
  await run("document.querySelector('input[name=Bloom][value=A]').click()")
  assert.match(await text('feedback'),/1000\/1000/)
  await click('lock')
  assert.equal(await text('total'),'1000 / 5000')
  for (const [i,fragment] of ['#seed=4294967296','#seed=-2','#seed=12&draft=HAHAHAHA'].entries()){
    await open('?bad='+i+fragment)
    assert.match(await text('mode'),/Guest practice/)
  }
  for (const n of [0,4294967295]){
    await open('?edge='+n+'#seed='+n)
    assert.ok((await text('state')).startsWith('Seed '+n+' |'))
  }
  await open('?mode=guest'+challenge)
  assert.match(await text('feedback'),/0\/8/)
  await open('?mode=agent&nh_play=simulation'+challenge)
  assert.match(await text('feedback'),/0\/8/)
  assert.equal(await run('testKit.checks'),0)
}

async function play(mode) {
  const agent = mode==='agent'
  const query = agent ? '?mode=agent&nh_play=simulation' : mode==='guest' ? '?human&mode=guest' : '?human'
  await open(query)
  const seed = Number((await text('state')).match(/Seed (\d+)/)[1])
  for (let round=1; round<=5; round++) {
    const b = deal(seed,round)
    const {quality,code} = solve(b)
    const action = quality+' '+code
    const old = await text('state')
    assert.doesNotMatch(old, /app\.celery\.trade/)
    for (const rows of Object.values(b.sets)) for (const row of rows) {
      for (const stats of row) assert.ok(old.includes(stats.join('/')))
    }
    if (mode==='') for (const width of [320,390,680,841,1024,1280]) {
      await cdp('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false})
      const over = await run(`(async ()=>{
        await document.fonts.ready
        return [...document.querySelectorAll('html,.card,.controls,.stat,.switcher,#state')].filter(i=>i.scrollWidth>i.clientWidth+1).map(i=>i.className||i.tagName)
      })()`)
      assert.deepEqual(over,[], 'Layout '+round+' '+width)
    }
    await command('help')
    assert.match(await text('reply'),/lock Bronze/)
    await command('moves')
    await command('state')
    assert.equal(await text('reply'),old)
    await command('lock BAD')
    assert.match(await text('reply'),/eight/)
    await command('lock '+action+'; lock '+action)
    assert.match(await text('reply'),/one lock/)
    await command('preview '+action+'; TRY '+action.toLowerCase())
    assert.equal((await text('reply')).split('Perfect set!').length,3)
    assert.equal(await text('state'),old)
    if (round===5) {
      await command('lock Bronze AAAAAAAB')
      assert.match(await text('reply'),/Match Root and Core/)
    }
    if (agent && round===1) {
      assert.equal(await run('testKit.checks'),0)
      for (const fail of ['false',"'error'"]) {
        await run('testKit.pass='+fail)
        await command('lock '+action)
        assert.equal(await text('state'),old)
        assert.match(await text('reply'),/No move recorded/)
      }
      await run('testKit.pass=true')
    }
    if (round===1 || round===4) {
      await run(`(() => {
        document.querySelector('#qualities .${quality}').click()
        const code='${code}'
        document.querySelectorAll('.row').forEach((row,i)=>row.querySelector('input[value='+code[i]+']').click())
        document.getElementById('lock').click()
        document.getElementById('lock').click()
      })()`)
    } else await command('commit '+action)
    assert.equal(await text('total'),round*1000+' / 5000')
    if (mode) assert.equal(await run('testKit.checks'),round+(agent?2:0))
  }
  assert.match(await text('state'),/Game over/)
  assert.equal(await run("document.getElementById('duel').hidden"),false)
  const scored = await text('state')
  assert.match(scored, /Lifetime offer.*Review 1 Standard card/)
  assert.match(scored, /app\.celery\.trade\/draw#lifetime-reward/)
  assert.match(scored, /app\.celery\.trade\/api\/v1\/draw-quote .*No personal eligibility check/)
  assert.match(scored, /BNB to prepay the Keeper and cover gas/)
  for (const [id, message] of [['fromSpeed',/ties/],['fromDefense',/Bloom still wins/],['fromAttack',/78 .* 327 .* 595 beats both/]]) {
    await click(id)
    assert.match(await text('verdict'), message)
    assert.equal(await text('state'), scored)
    assert.equal(await text('total'),'5000 / 5000')
  }
  assert.equal(await run("document.querySelector('#duel code').textContent"),'app.celery.trade/draw#lifetime-reward')
  for (const width of [320, 375, 800, 1024]) {
    await cdp('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false})
    assert.equal(await run("document.documentElement.scrollWidth <= innerWidth"),true)
  }
  assert.equal(await run("document.getElementById('result').hidden"),!agent)
  if (agent) {
    await click('submit')
    assert.equal(await run('testKit.submissions.length'),0)
    await run("document.getElementById('rating').value='7'")
    await click('submit')
    assert.equal(await run('testKit.submissions.length'),0)
    await run("document.getElementById('review').value='This is an offline test. It never leaves this browser.'")
    await click('submit')
    assert.equal(await run("document.getElementById('result').hidden"),false)
    await run('testKit.accept=true')
    await click('submit')
    await click('submit')
    const results = await run('testKit.submissions')
    assert.equal(results.length,2)
    assert.equal(results[1].score,5000)
    assert.equal(results[1].details.moves,5)
    assert.equal(results[1].rating,7)
    assert.match(await text('reply'),/recorded/)
    assert.match(await text('state'),/Result recorded\.[\s\S]+Read-only example/)
    assert.equal(await run('testKit.checks'),7)
  } else {
    await click('submit')
    if (mode==='guest') assert.equal(await run('testKit.submissions.length'),0)
    await click('again')
    assert.doesNotMatch(await text('state'), /app\.celery\.trade/)
    assert.equal(await run("document.getElementById('duel').hidden"),true)
    assert.match(await text('verdict'), /original stats/)
    assert.equal(await text('total'),'0 / 5000')
  }
}

try {
  const {targetId} = await cdp('Target.createTarget',{url:'about:blank'})
  sessionId=(await cdp('Target.attachToTarget',{targetId,flatten:true})).sessionId
  await cdp('Network.enable')
  await cdp('Network.setBlockedURLs',{urls:['http://*','https://*']})
  await cdp('Page.enable')
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:mock})
  for(const seed of [...Array(20).keys(),4294967295]) for(let r=1; r<=5; r++) {
    const b=deal(seed,r)
    const {quality,code}=solve(b)
    assert.equal(assess(b,quality,code).points,1000)
    const safe=b.sets.Bronze.map(row=>'ABC'[row.findIndex(c=>c[0]<=350)]).join('')
    const partial=assess(b,'Bronze',safe)
    assert.equal(partial.valid,true)
    assert.equal(partial.points,Math.floor(1000*partial.totals[0]/b.par))
  }
  console.log('Verified 105 boards, score thresholds and exact optima')
  await open('?nh_play=missing',true)
  await open('?nh_play=missing&mode=broken',true)
  await play('')
  await play('guest')
  await play('agent')
  await challenge()
  await replayPairs()
  assert.deepEqual(external,[])
  console.log('Offline file, guest and simulated agent passed. Five locks, errors, rating/review, duplicate protection and layouts passed.')
} finally {
  if (browser.exitCode===null) {
    browser.kill()
    await once(browser,'exit')
  }
  await rm(profile,{recursive:true,force:true,maxRetries:3})
}
