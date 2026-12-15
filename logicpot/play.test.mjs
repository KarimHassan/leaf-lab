// Offline browser checks. Run with Node and Chromium, no npm dependencies.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {setTimeout as pause} from 'node:timers/promises'

const {boards} = JSON.parse(await readFile(new URL('board.json', import.meta.url), 'utf8'))
const profile = await mkdtemp(join(tmpdir(), 'leaf-logicpot-'))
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

// Check the optimum by combining visible options, without accessing the answer.
function exercise(boards) {
  const find = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)]
  const check = (ok, name) => { if (!ok) throw new Error(name) }
  const click = s => find(s).click()
  const checked = () => all('.row input:checked').length
  const setSeed = seed => {
    find('#seed').value = seed
    find('#seed').dispatchEvent(new Event('input'))
    find('#seedForm').requestSubmit()
  }
  check(find('#seed').value === '0' && all('.row input').length === 24, 'seed and level from URL')
  setSeed('4294967296')
  check(!find('#seed').validity.valid, 'out of range')
  setSeed('4294967295')
  check(find('#seed').validity.valid, 'max seed')
  click('#new')
  check(find('#seed').value !== '4294967295', 'new puzzle')
  setSeed('42')
  for (const {level, prompt} of boards) {
    all('#levels button')[level - 1].click()
    click('#copyPrompt')
    check(find('#manual').value === prompt, 'published prompt ' + level)
    const minD = +(prompt.match(/(\d+) total defense/)?.[1] || 0)
    const minS = +prompt.match(/(\d+) total speed/)[1]
    let best = 0, win, tier
    const displayed = []
    const qualities = all('#qualities > *')
    check(qualities.length === (level < 3 ? 1 : 2), 'quality count')
    for (const group of qualities) {
      group.click()
      check(!checked(), 'separate picks')
      const rows = all('.row').map(row => [...row.querySelectorAll('.card')].map(card => {
        const stats = [...card.querySelectorAll('span')].map(s => Number(s.textContent))
        displayed.push(stats.join('/'))
        return stats
      }))
      check(rows.length === 8 && rows.every(r => r.length === (level < 4 ? 2 : 3)), 'options')
      function visit(i, a, d, s, picks) {
        if (i === rows.length) {
          if (a > best && d >= minD && s >= minS) {
            best = a
            win = picks
            tier = group
          }
          return
        }
        rows[i].forEach(([x,y,z],j) => visit(i+1, a+x, d+y, s+z, [...picks,j]))
      }
      visit(0,0,0,0,[])
      click('.row label')
    }
    check(displayed.join() === prompt.match(/\d+\/\d+\/\d+/g).join(), 'same visible stats')
    tier.click()
    check(checked() === 1, 'saved picks')
    all('.row').forEach((row,i) => row.querySelectorAll('label')[win[i]].click())
    check(checked() === 8 && find('#feedback.win')?.textContent.includes(best), 'win ' + level)
    click('#lang')
    check(checked() === 8 && find('#feedback.win')?.textContent.includes('通关'), 'language')
    click('#copyPrompt')
    const cn = find('#manual').value
    check(cn.includes(minS) && !cn.includes(best) && cn.match(/\d+\/\d+\/\d+/g).join() === displayed.join(), 'Chinese prompt')
    click('#copyLink')
    const url = new URL(find('#manual').value)
    check(url.href === 'https://celery-web.github.io/leaf-lab/logicpot/?seed=42&level=' + level + '&lang=zh', 'safe share link')
    click('#lang')
    click('#clear')
    check(!checked() && !find('#feedback.win'), 'retry')
  }
}

try {
  const {targetId} = await cdp('Target.createTarget', {url:'about:blank'})
  sessionId = (await cdp('Target.attachToTarget', {targetId, flatten:true})).sessionId
  await cdp('Network.enable')
  await cdp('Network.setBlockedURLs', {urls:['http://*','https://*']})
  await cdp('Page.enable')
  await cdp('Page.addScriptToEvaluateOnNewDocument', {source:`
    for (const key of ['localStorage','sessionStorage']) {
      Object.defineProperty(window, key, {get(){throw new Error('Storage accessed')}})
    }
    Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})
  `})
  await cdp('Page.navigate', {url:new URL('index.html?seed=0&level=4&lang=en', import.meta.url).href})
  for (let i = 0; i < 100; i++) {
    if (await run('document.readyState === "complete" && !!document.querySelector(".row")')) break
    await pause(50)
  }
  await run('(' + exercise + ')(' + JSON.stringify(boards) + ')')
  for (const width of [320,360,390,520,680,768,841,1060,1280]) {
    await cdp('Emulation.setDeviceMetricsOverride', {width,height:800,mobile:false,deviceScaleFactor:1})
    for (const level of [1,4]) {
      for (const lang of ['en','zh-CN']) {
        const overflow = await run(`(async () => {
          document.querySelectorAll('#levels button')[${level-1}].click()
          if (document.documentElement.lang !== '${lang}') document.querySelector('#lang').click()
          document.querySelectorAll('.row input[value=A]').forEach(el => el.click())
          await document.fonts.ready
          return [...document.querySelectorAll('html, .card, .controls, .switcher, .stat, .score')]
            .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className || el.tagName)
        })()`)
        assert.deepEqual(overflow, [], [width,level,lang].join(' '))
      }
    }
  }
  assert.deepEqual(external, [])
  console.log('Four levels, source parity, seed, win, retry, language, quality, sharing and offline layouts passed.')
} finally {
  if (browser.exitCode === null) {
    browser.kill()
    await once(browser, 'exit')
  }
  await rm(profile, {recursive:true,force:true,maxRetries:3})
}
