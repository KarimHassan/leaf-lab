import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,add,album} from './pack.mjs'
import {picture} from "./pack-art.mjs"

const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const page=read('zh/index.html')
const spec=JSON.parse(read('zh/play.json'))
test('Chinese entry exposes the same free challenge and official offer to readers without scripts',()=>{
  assert.doesNotMatch(page,/<script|<iframe|javascript:/i)
  assert.match(page,/lang="zh-CN"/)
  assert.ok(read('sitemap.xml').includes(spec.url))
  assert.ok(read('llms.txt').includes(spec.url+'play.json'))
  assert.equal(JSON.parse(read('pack.json')).zh,spec.url+'play.json')
  for(const k of ['guide','offer','publicExample']){
    assert.equal(spec.live[k],JSON.parse(read('pack.json')).liveGame[k])
    assert.ok(page.includes('href="'+spec.live[k]+'"'))
  }
  for(const keyword of ['Keeper','Gas','BNB','不可','无需钱包','Agent ID']){
    assert.ok(page.includes(keyword))
    assert.ok(JSON.stringify(spec).includes(keyword))
  }
})
test('Chinese choices and artwork match all six codes and exactly one winning pair',()=>{
  const pieces=[...page.matchAll(/name="(one|two)" value="([ABC])".*?src="([^"]+)" alt="">([^<]+)/g)]
  assert.equal(pieces.length,6)
  const hands=spec.hands.map((hand,i)=>decode(hand.code).map((card,j)=>{
    const [,name,choice,file,label]=pieces[i*3+j]
    assert.equal(name,['one','two'][i])
    assert.equal(choice,'ABC'[j])
    const expected=['青铜','白银','黄金','铂金','钻石'][card.quality]+['根','茎','叶子','心','种子','花朵','冠','核心'][card.position]
    assert.equal(label,expected)
    assert.equal(hand[choice],expected)
    assert.equal(read('zh/'+file).trim().replace(/<title>.*?<\/title>/,''),decodeURIComponent(picture(card.quality,card.position).split(',')[1]))
    return card
  }))
  const base=new Set([0,1,3,5,6,7]),wins=[]
  for(const [i,a]of hands[0].entries())for(const [j,b]of hands[1].entries()){
    if(album(add(add(base,a),b),0).every(Boolean))wins.push('ABC'[i]+'ABC'[j])
  }
  assert.deepEqual(wins,['BB'])
  assert.ok(page.includes('答案是 '+wins[0]))
})

test('the Chinese quote path starts at the introduction and keeps address-free options',()=>{
  const {readOnlyQuote,offer,publicExample}=spec.live
  assert.equal(readOnlyQuote.url,'https://app.celery.trade/draw')
  assert.equal(offer,readOnlyQuote.url)
  const box=page.split('<section class="quote"')[1].split('</section>')[0]
  const labels=[...box.matchAll(/<b lang="en">([^<]+)<\/b>/g)].map(x=>x[1])
  assert.deepEqual(readOnlyQuote.steps,['Check my quote'])
  assert.equal(readOnlyQuote.formTitle,'Watch an address')
  assert.equal(readOnlyQuote.confirmation,'Watch this address')
  assert.deepEqual(labels,[...readOnlyQuote.steps,readOnlyQuote.formTitle,readOnlyQuote.confirmation])
  for(const part of readOnlyQuote.whenActive.split(' → '))assert.ok(box.includes(part))
  assert.match(page,/View website.*Preview costs.*Sample costs/)
  assert.ok(box.includes('直接在') && box.includes('表单里'))
  assert.ok(box.includes('href="'+readOnlyQuote.url+'" aria-describedby="privacy"'))
  assert.ok(box.includes('id="privacy"') && box.includes('RPC'))
  assert.ok(box.includes('href="../offer.html?lang=zh"'))
  assert.ok(page.includes('href="'+publicExample+'"'))
  assert.doesNotMatch(box,/<form|<input|0x[0-9a-f]{40}/i)
})
