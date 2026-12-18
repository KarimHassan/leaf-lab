// Read only the published ZIP and exercise the same files a player unpacks.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const cwd=fileURLToPath(new URL('../',import.meta.url))
execFileSync('python3',['-B','offline/build.py','--check'],{cwd})
const root=await mkdtemp(join(tmpdir(),'leaf-games-'))
let browser
try {
  execFileSync('python3',['-m','zipfile','-e','media/celery-leaf-lab.zip',root],{cwd})
  const [board]=JSON.parse(await readFile(new URL('../nohumans/replays.json',import.meta.url),'utf8'))
  assert.equal(board.seed,1876009502)
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-dev-shm-usage','--disable-gpu']})
  for (const width of [320,390,1280]){
    const ctx=await browser.newContext({offline:true,locale:'en-US',viewport:{width,height:width===320?568:820}})
    const page=await ctx.newPage()
    const unexpected=[]
    page.on('request',r=>{if(!/^(file:|data:)/.test(r.url()))unexpected.push(r.url())})
    page.on('pageerror',e=>unexpected.push(e.message))
    page.setDefaultTimeout(4000)
    const start=pathToFileURL(join(root,'START.html')).href
    const checkWidth=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,page.url())
    await page.goto(start)
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await page.evaluate(()=>[...document.images].every(i=>i.naturalWidth>0)),true)
    await checkWidth()
    await page.getByRole('link',{name:'Play Bronze Album'}).click()
    await page.locator('#hand .pick').first().waitFor()
    await page.locator('#sound').click()
    for (const key of 'ACCACACBBC') await page.keyboard.press(key)
    assert.equal(await page.locator('#progress').textContent(),'8 / 8')
    assert.equal(await page.locator('#tally').textContent(),'840 pts')
    await checkWidth()
    await page.goto(start)
    await page.getByRole('link',{name:'Beat 995'}).click()
    await page.locator('#game').waitFor()
    assert.match(await page.locator('#feedback').textContent(),/995\/1000/)
    await checkWidth()
    await page.locator('#command').fill('preview '+board.moves[0])
    await page.locator('#run').click()
    assert.match(await page.locator('#feedback').textContent(),/995\/1000/)
    assert.match(await page.locator('#reply').textContent(),/1000\/1000/)
    for (const [idx,move] of board.moves.entries()){
      await page.locator('#command').fill('lock '+move)
      await page.locator('#run').click()
      assert.equal(await page.locator('#total').textContent(),(idx+1)*1000+' / 5000')
    }
    await page.locator('#fromAttack').click()
    assert.match(await page.locator('#verdict').textContent(),/beats both/)
    assert.equal(await page.locator('#result').isHidden(),true)
    await checkWidth()
    await page.goto(start)
    await page.getByRole('link',{name:'Start five fresh rounds'}).click()
    await page.locator('#game').waitFor()
    assert.match(await page.locator('#mode').textContent(),/Guest practice/)
    assert.deepEqual(unexpected,[])
    await ctx.close()
    console.log(width,'offline OK, album 8/8, five rounds 5000/5000, no network')
  }
} finally {
  await browser?.close()
  await rm(root,{recursive:true,force:true})
}
