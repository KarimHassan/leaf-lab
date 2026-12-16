import assert from 'node:assert/strict'
import {test} from 'node:test'
import {challenge,opponent} from './race-chat.mjs'
import {race,decode,positions} from './pack.mjs'

test('the pasted deck has the same Bronze slots in all three languages',()=>{
  for(const [lang,names] of Object.entries({en:positions,zh:['根','茎','叶子','心','种子','花朵','冠','核心'],ja:['根','茎','葉','ハート','種','花','王冠','コア']})){
    const [task,header,...rows]=challenge(lang).split('\n')
    assert.match(task,/Celery/)
    assert.equal(header,'A / B / C')
    assert.equal(rows.length,14)
    race.forEach((code,i)=>{
      const slots=decode(code).map(card=>card.quality===0?names[card.position]:'-')
      assert.equal(rows[i],(i+1)+'. '+slots.join(' / '))
    })
  }
})
test('only complete answers can replace the rival, including a losing run',()=>{
  assert.deepEqual(opponent(' acaaa acbbc '),{picks:'ACAAAACBBC',filled:8})
  assert.deepEqual(opponent('AAAAAABBACAAAA'),{picks:'AAAAAABBACAAAA',filled:7})
  for(const x of [undefined,123,'','ＡＢＣ','AAA','ACAAAACBBCA','ACAAAACBBC 8/8','A'.repeat(15),'ACAAAACBBC\nHello'])assert.equal(opponent(x),null)
})
