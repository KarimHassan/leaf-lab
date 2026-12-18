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
  const terms = t(
    'Celery terms. The successful request pays the Keeper and returns any excess in the same transaction, before the card arrives. A later failed settlement stays pending without a refund. The Keeper may retry at no further player charge. Completion is not guaranteed.',
    'Celery 规则说明。请求成功时，在同一笔交易内支付 Keeper 费用并退回剩余预留款。卡牌另行结算。后续结算失败，原请求仍待处理，已付费用不退。Keeper 可重试，玩家不再付费，无法保证完成。'
  )
  const explain = t(
    'First show the default reservation before gas. Then show the Keeper estimate and card price it covers. List network gas separately. Explain which fee can be waived for one card. Show what comes back if prices hold. Never add the quoted cost to the reservation. Explain when the Keeper fee is paid and how an on-chain request revert differs from a later failed settlement attempt. Will a Keeper retry charge me again? If the available data does not say, flag that. Explain one way to use the card after settlement. Stop there.',
    '请用中文先列出默认预留额，再列出其中的 Keeper 预估费用和卡价。说明抽一张卡能免哪部分，报价不变时退回多少。请勿将卡价和 Keeper 预付重复加到预留金额上。另列网络 Gas。说明何时支付 Keeper 费用、请求上链后回滚和后续结算失败各会扣哪些费用、Keeper 重试会不会再次收费。资料不足请说明。再说说结算后的卡牌玩法。'
  )
  if (!q) return [label, guard, example, terms, explain].join('\n')
  const context = q.example
    ? t('Example only. My eligibility is unknown.', '仅为示例，无法确认我的资格。')
    : t('Read this snapshot only. Check again before deciding.', '仅查看这份报价，抽卡前需重新核对。')
  const one = t(
    '1 card · Reserve '+q.defaultReservationBNB+' BNB before gas. This covers the Keeper estimate of '+q.keeperBNB+' BNB and the card price of '+q.cardBNB+' BNB.',
    '1 张 · 默认预留 '+q.defaultReservationBNB+' BNB（不含 Gas），已含 Keeper 预估费用 '+q.keeperBNB+' BNB 和卡价 '+q.cardBNB+' BNB。'
  )
  const both = q.twoCardBatch
  const two = both ? t(
    '2 cards · price '+both.cardBNB+' BNB, Keeper '+both.keeperBNB+' BNB. For one request at this block, show the extra card price, extra Keeper fee and total difference before gas. A separate draw needs a new quote.',
    '2 张 · 卡价 '+both.cardBNB+' BNB，Keeper 预付 '+both.keeperBNB+' BNB。请用同一区块的报价，算一次抽两张比一张多付多少卡价、Keeper 和不含 Gas 的总额。分两次抽需要重新查价。'
  ) : ''
  return [label+' · #'+q.block, guard, context, one, two, terms, explain].filter(Boolean).join('\n')
}
