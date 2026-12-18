import {test} from 'node:test'
import assert from 'node:assert/strict'
import {offerQuestion} from './offer-question.mjs'

const example = {
  example: true, block:123,
  buyer:'0x'+'bc'.repeat(20), privateNote:'do not share',
  cardBNB:'0', keeperBNB:'0.0000474', defaultReservationBNB:'0.0001422',
  twoCardBatch:{cardBNB:'0.00123',keeperBNB:'0.00007'}
}

for (const zh of [false,true]) {
  test('only amounts reach the agent, '+(zh?'zh':'en'),()=>{
    for(const quote of [null,example,{...example,example:false,twoCardBatch:null}]) {
      const text=offerQuestion(zh,quote)
      assert.ok(!text.includes(example.buyer) && !text.includes('do not share'))
      assert.match(text,zh?/不要连接钱包.*签名或发起交易/:/Never ask.*sign or send transactions/)
      assert.ok(text.includes('https://app.celery.trade/api/v1/draw-quote')===!quote)
      assert.match(text,zh?/同一笔交易内.*退回.*卡牌另行结算/:/returns any excess in the same transaction, before the card arrives/)
      assert.match(text,zh?/回滚.*结算失败.*Keeper 重试.*资料不足/:/request revert.*failed settlement.*Keeper retry.*flag that/)
      if(quote)assert.ok(text.indexOf('0.0001422')<text.indexOf('0.0000474'))
      assert.match(text,zh?/先列出默认预留额.*Keeper 预估费用/:/First show the default reservation.*Keeper estimate/)
      if(quote)for(const value of ['#123','0.0000474','0.0001422'])assert.ok(text.includes(value))
      assert.equal(/extra Keeper fee.*separate draw|多付多少卡价、Keeper.*分两次抽/.test(text),Boolean(quote?.twoCardBatch))
      assert.equal(text.includes('0.00123'),Boolean(quote?.twoCardBatch))
      assert.equal(/eligibility is unknown|不能确认我的资格|无法确认我的资格/.test(text),!quote||quote.example)
    }
  })
}
