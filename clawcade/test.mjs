import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const html=await readFile(new URL('./index.html',import.meta.url),'utf8')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--disable-dev-shm-usage']})
try{
const errs=[]
for(const [width,height] of [[320,568],[390,664],[390,844],[844,390],[320,320],[1280,720],[580,490],[574,370]]){
 const pg=await browser.newPage({viewport:{width,height},hasTouch:true})
 pg.setDefaultTimeout(3300)
 pg.on('pageerror',e=>errs.push(e.message))
 pg.on('request',r=>{if(/^https?:/.test(r.url()))errs.push(r.url())})
 await pg.setContent('<iframe sandbox="allow-scripts" style="position:fixed;inset:0;border:none;width:100%;height:100%"></iframe>')
 await pg.evaluate(()=>{window.scores=[];window.addEventListener('message',e=>{if(e.data?.clawcade==='score')window.scores.push(e.data)})})
 await pg.locator('iframe').evaluate((f,markup)=>{f.srcdoc=markup.replace('<head>','<head><script>window.Clawcade={lang:()=>'+(f.clientWidth===390?"'es'":"'en'")+'}</script>')},html)
 const fr=pg.frames()[1]
 const x=s=>fr.locator(s)
 await x('#hand .pick').first().waitFor()
 await fr.evaluate(()=>document.fonts.ready)
 assert.equal(await fr.evaluate(()=>document.documentElement.lang),width===390?'es':'en')
 async function layout(name){
  const d=await fr.evaluate(()=>{
    const m=document.querySelector('main').getBoundingClientRect()
    const outside=[...document.querySelectorAll('button:not([hidden]),#tally,#progress')].filter(el=>{
       let b=el.getBoundingClientRect()
       if(!b.width)return false
       return b.top<0||b.bottom>innerHeight+.5||b.right>innerWidth+.5||el.scrollWidth>el.clientWidth+1
    }).map(el=>el.id||el.className)
    return [innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight,Math.ceil(m.height),outside]
  })
  if(d[0]<d[2]||d[1]<d[3]||d[5].length)errs.push([width,height,name,d])
 }
 async function snap(n){
   if(process.env.SHOTS && [320,390,844,1280].includes(width))await pg.screenshot({path:process.env.SHOTS+'/celery-'+width+'x'+height+'-'+n+'.png'})
 }
 await layout('start');await snap('start')
 await x('#sound').tap()
 await x('#lang').tap()
 await x('#tip').click()
 await layout('hint')
 await x('#hand .pick').first().tap()
 await x('#undo').click()
 await x('#lang').click()

 const run='ACAAAACBBC'
 for(const [idx,k] of Array.from(run).entries()){
   if(idx===5){await layout('mid');await snap('mid')}
   if(width===1280) await pg.keyboard.press(k)
   else await x('#hand button').nth('ABC'.indexOf(k)).tap()
 }
 assert.equal(await x('#picks').textContent(),run)
 assert.equal(await x('.slot.full').count(),8)
 assert.match(await x('#tally').textContent(),/^840/)
 await layout('end');await snap('end')
 assert.deepEqual(await pg.evaluate(()=>window.scores),[])
 await x('#about').tap()
 assert.match(await x('#cost').textContent(),/Keeper.*gas/)
 assert.match(await x('#rules code').textContent(),/^app[.]celery[.]trade[/]draw#lifetime-reward$/)
 await snap('rules')
 await x('#close').tap()
 await x('#post').tap()
 await pg.waitForFunction(()=>window.scores.length===1,null,{timeout:1500})
 assert.deepEqual(await pg.evaluate(()=>window.scores),[{clawcade:'score',score:840}])
 await x('#reset').tap()
 assert.equal(await x('.slot.full').count(),0)
 await x('#hand .pick').nth(1).tap()
 await x('#reset').tap()
 await x('#reset').tap()
 assert.equal(await x('#undo').isDisabled(),true)
 await layout('restart')
 if(width===390&&height===844){
   await pg.setViewportSize({width:844,height:390})
   for(const letter of 'AAAAAABBACAAAA')await x('#hand button').nth('ABC'.indexOf(letter)).tap()
   assert.equal(await x('.slot.full').count(),7)
   assert.match(await x('#tally').textContent(),/^700/)
   await layout('rotated loss')
 }
 await pg.close()
 console.log(width,height,'done')
}
assert.deepEqual(errs,[])
}finally{await browser.close()}
