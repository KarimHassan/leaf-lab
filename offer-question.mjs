// Keep the question independent of the address field. Only project public quote amounts.
export function offerQuestion(zh, q) {
  const t = (en, cn) => zh ? cn : en
  const guard = t(
    'Read only. Never ask for my address or keys, connect a wallet, install software, sign or send transactions.',
    '只查看公开信息。不要询问地址或私钥，不要连接钱包、安装程序、签名或发起交易。'
  )
  const label = t('Celery Standard on BNB Chain', 'BNB Chain 上的 Celery Standard')
  const example = t(
    'Read https://app.celery.trade/api/v1/draw-quote and use the public example only. Give the block number. If the quote fails, say so and skip amounts. My own eligibility is unknown.',
    '请只查 https://app.celery.trade/api/v1/draw-quote 的公开示例，列出区块。查询失败时请说明，跳过金额。示例不能确认我的资格。'
  )
  const explain = t(
    'Explain in plain English which fee can be waived for one card, which BNB amounts still apply and how much BNB to have ready for the default request plus separate network gas. Show what comes back if prices hold. Never add the quoted cost to the reservation. Explain one way to use the card after settlement. Stop there.',
    '请用中文说明抽一张卡能免哪部分、仍需支付哪些 BNB、默认请求的钱包余额需包含哪些费用、报价不变时退回多少。请勿将卡价和 Keeper 预付重复加到预留金额上。另列网络 Gas。再说说结算后的卡牌玩法。'
  )
  if (!q) return [label, guard, example, explain].join('\n')
  const context = q.example
    ? t('Example only. My eligibility is unknown.', '仅为示例，无法确认我的资格。')
    : t('Read this snapshot only. Check again before deciding.', '仅查看这份报价，抽卡前需重新核对。')
  const one = t(
    '1 card · price '+q.cardBNB+' BNB, Keeper '+q.keeperBNB+' BNB, agent reservation '+q.defaultReservationBNB+' BNB.',
    '1 张 · 卡价 '+q.cardBNB+' BNB，Keeper 预付 '+q.keeperBNB+' BNB，Agent 预留 '+q.defaultReservationBNB+' BNB。'
  )
  const both = q.twoCardBatch
  const two = both ? t(
    '2 cards · price '+both.cardBNB+' BNB, Keeper '+both.keeperBNB+' BNB. How much more would the pair cost before gas?',
    '2 张 · 卡价 '+both.cardBNB+' BNB，Keeper 预付 '+both.keeperBNB+' BNB。不含 Gas 比抽一张多多少？'
  ) : ''
  return [label+' · #'+q.block, guard, context, one, two, explain].filter(Boolean).join('\n')
}
