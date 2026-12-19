import assert from 'node:assert/strict'
import {test} from 'node:test'
import {practiceText} from './practice-chat.mjs'
import {hands,rivals} from './six.mjs'
import {table} from './hold.mjs'

const target='https://app.celery.trade/draw#lifetime-reward'
for(const [locale,check] of [['en','in English'],['zh','用中文'],['pt','português'],['id','bahasa Indonesia']]){
  test('practice chat: '+locale+' includes only numbers needed for this hand and an optional fee link',()=>{
    const trial=practiceText(locale,{rivals,hands})
    const single=practiceText(locale,{rivals,hands,card:[78,327,595]})
    const puzzle=practiceText(locale,{rivals:table})
    for(const text of [trial,single,puzzle]){
      assert(text.includes(check))
      assert.deepEqual(text.match(/https?:\/\/\S+/g),[target])
      assert(text.endsWith(target))
      assert(text.includes('BNB')&&text.includes('Keeper'))
      assert.doesNotMatch(text,/496\/102|B C A|B,C,A|BCA|82,?866|\b0x|[?&]id=/)
    }
    assert.equal(trial.split('\n').filter(x=>/^\d\. A /.test(x)).length,3)
    for(const hand of hands)for(const {stats}of hand)assert(trial.includes(stats.join('/')))
    assert.ok(single.includes('78/327/595')&&!single.includes('1. A '))
    assert.ok(!puzzle.includes('1. A ')&&puzzle.includes('600/100/300 | 100/500/400'))
  })
}
test('practice chat: reject invalid or nonnumeric cards before interpolation',()=>{
  for(const card of [[0,1,1],[1,1,65536],[1,'http://example.org',3],[1,1.3,3]]){
    assert.throws(()=>practiceText('en',{rivals,card}),RangeError)
    assert.throws(()=>practiceText('en',{rivals:[card,card]}),RangeError)
    assert.throws(()=>practiceText('en',{rivals,hands:[[{stats:card}]]}),RangeError)
  }
})
