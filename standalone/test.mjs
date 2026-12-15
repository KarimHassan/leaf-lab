import { spawn, spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const htmlPath = resolve(here, '../../leaf-lab-aog.html')
const available = new Set()
for (const font of ['chinese.ttf', 'prompt-cn.ttf']) {
  const result = spawnSync('fc-query', ['-f', '%{charset}', resolve(here, '..', font)], { encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`Could not read glyph coverage for ${font}`)
  for (const part of result.stdout.trim().split(/\s+/)) {
    const [first, last = first] = part.split('-').map(x => parseInt(x, 16))
    for (let n = first; n <= last; n++) available.add(n)
  }
}
const textSources = await readFile(resolve(here, 'game.js'), 'utf8') + await readFile(resolve(here, 'template.html'), 'utf8')
const missing = [...new Set([...textSources].filter(c => c.codePointAt(0) >= 0x4e00 && c.codePointAt(0) <= 0x9fff && !available.has(c.codePointAt(0))))]
if (missing.length) throw new Error(`Missing Chinese glyphs: ${missing.join('')}`)
console.log('Chinese glyphs: all present in embedded fonts')
const profile = await mkdtemp(resolve(tmpdir(), 'leaf-aog-test-'))
const browser = spawn('chromium', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-extensions',
  '--disable-background-networking', '--disable-component-update', '--no-first-run',
  '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' })
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))
let ws
try {
  let port
  for (let i = 0; i < 150 && !port; i++) {
    if (browser.exitCode !== null) throw new Error(`Chromium exited: ${browser.exitCode}`)
    try { port = Number((await readFile(resolve(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]) } catch { await pause(100) }
  }
  if (!port) throw new Error('Chromium did not start')
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const target = targets.find(x => x.type === 'page')
  if (!target) throw new Error('No browser page')
  ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((yes, no) => { ws.onopen = yes; ws.onerror = no })
  const pending = new Map(), requests = []
  let next = 0
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data)
    if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url)
    if (!msg.id || !pending.has(msg.id)) return
    const { yes, no } = pending.get(msg.id); pending.delete(msg.id)
    if (msg.error) no(new Error(msg.error.message)); else yes(msg.result)
  }
  const cdp = (method, params = {}) => new Promise((yes, no) => {
    const id = ++next; pending.set(id, { yes, no }); ws.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text)
    return result.result.value
  }
  await cdp('Network.enable')
  await cdp('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] })
  await cdp('Page.enable')
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
    for (const name of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, name, { configurable: true, get() { throw new Error('Storage is disabled in the test') } })
    }
  ` })
  await cdp('Page.navigate', { url: pathToFileURL(htmlPath).href })
  let ready = false
  for (let i = 0; i < 100 && !ready; i++) {
    await pause(100)
    ready = await evaluate('document.readyState === "complete" && !!window.AOG_GAME')
  }
  if (!ready) throw new Error('Game did not load')
  const exercise = `(() => {
    const g = window.AOG_GAME, byId = x => document.getElementById(x)
    const check = (ok, message) => { if (!ok) throw new Error(message) }
    const eq = (x,y) => JSON.stringify(x) === JSON.stringify(y)
    check(g.getState().stage === 1 && !g.getState().lockedStat, 'initial state')
    let before = g.getState()
    check(!g.applyAction({type:'split',value:100}).ok && eq(g.getState(),before), 'split without lock')
    check(!g.applyAction({type:'lock',stat:'bad'}).ok && eq(g.getState(),before), 'invalid stat')
    byId('stats').children[0].click(); byId('action').click()
    check(g.getState().hintShown && g.getState().stage === 1, 'wrong lock does not advance')
    byId('stats').children[2].click()
    before = g.getState()
    for (const bad of [0, 406, 1.5, '1']) check(!g.applyAction({type:'split',value:bad}).ok && eq(g.getState(),before), 'invalid split')
    const slider = byId('split'); slider.value = '207'; slider.dispatchEvent(new Event('input',{bubbles:true}))
    check(!g.getState().canAdvance, 'stage 1 bound')
    slider.value = '206'; slider.dispatchEvent(new Event('input',{bubbles:true}))
    check(g.getState().canAdvance && g.getState().points.DEF === 200, 'stage 1 success')
    byId('action').click()
    check(g.getState().stage === 2 && g.getState().lockedStat === null, 'stage 2 reset')
    g.applyAction({type:'lock',stat:'ATK'})
    for (const [v,valid] of [[399,false],[400,true],[450,true],[451,false]]) {
      g.applyAction({type:'split',value:v}); check(g.getState().canAdvance === valid, 'stage 2 boundary '+v)
    }
    g.applyAction({type:'split',value:425}); check(g.applyAction({type:'submit'}).advanced, 'stage 2 submit')
    check(g.getState().stage === 3, 'stage 3')
    g.applyAction({type:'lock',stat:'DEF'})
    for (const [v,valid] of [[426,false],[427,true],[442,true],[443,false]]) {
      g.applyAction({type:'split',value:v}); check(g.getState().canAdvance === valid, 'stage 3 boundary '+v)
    }
    const snapshot = g.getState(); snapshot.points.ATK = -1
    check(g.getState().points.ATK !== -1, 'state snapshot isolation')
    check(g.getLegalActions().some(x => x.type === 'split' && x.min === 1 && x.max === 843), 'legal action bounds')
    g.applyAction({type:'split',value:427}); check(g.applyAction({type:'submit'}).state.completed, 'game completion')
    check(!g.applyAction({type:'submit'}).ok && g.getLegalActions()[0].type === 'reset', 'completion guard')
    byId('lang').click(); check(document.documentElement.lang === 'zh-CN' && byId('name').textContent.includes('叶子'), 'Chinese')
    byId('lang').click(); check(document.documentElement.lang === 'en', 'English')
    byId('action').click(); check(g.getState().stage === 1 && !g.getState().completed, 'play again')
    const links = [...document.querySelectorAll('a')].map(x=>x.href)
    check(links.length === 2 && links.every(x=>x.startsWith('https://')), 'only two optional links')
    return 'all game, boundary, UI and agent API checks passed'
  })()`
  console.log(await evaluate(exercise))
  for (const width of [320, 390, 768, 1280]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
    for (const lang of ['en', 'zh-CN']) {
      const dims = await evaluate(`(() => {
        if (document.documentElement.lang !== '${lang}') document.getElementById('lang').click()
        return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth}
      })()`)
      if (dims.scroll > dims.viewport || dims.body > dims.viewport) throw new Error(`Horizontal overflow at ${width} (${lang}): ${JSON.stringify(dims)}`)
    }
    console.log(`Layout ${width}px: no horizontal overflow in English or Chinese`)
    if (width === 390) {
      const png = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
      await writeFile('/tmp/leaf-lab-aog-test.png', Buffer.from(png.data, 'base64'))
    }
  }
  const network = requests.filter(url => /^https?:/i.test(url))
  if (network.length) throw new Error(`Unexpected network request: ${network.join(', ')}`)
  console.log('Offline load: no HTTP requests; browser storage disabled')
} finally {
  if (ws) ws.close()
  browser.kill('SIGTERM')
  await Promise.race([new Promise(resolve => browser.once('exit', resolve)), pause(1500)])
  await rm(profile, { recursive: true, force: true })
}
