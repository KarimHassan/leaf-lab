// All arithmetic is in wei. This covers a single BSC draw request, excluding
// any separate calls or off-chain service charges. No wallet access.
import {units} from './offer.mjs?v=6'

function decimal(text,places) {
  if(typeof text!=='string'||text.length>36||!/^\d+(?:\.\d+)?$/.test(text))throw new Error('decimal')
  const [whole,frac='']=text.split('.')
  if(frac.length>places)throw new Error('precision')
  return BigInt(whole+frac.padEnd(places,'0'))
}

function positive(text) {
  if(typeof text!=='string'||!/^[1-9]\d{0,19}$/.test(text))throw new Error('integer')
  return BigInt(text)
}

export function budget(valueBNB,gasLimit,priceGwei) {
  const value=decimal(valueBNB,18), limit=positive(gasLimit), price=decimal(priceGwei,9)
  if(value===0n||limit<21000n||price===0n)throw new Error('amount')
  return {maxNetworkGasBNB:units(limit*price),maxRequestBNB:units(value+limit*price)}
}

export function settledBudget(card,tx) {
  if(!tx||String(card.id)!==tx.tokenId)throw new Error('receipt')
  const limit=positive(tx.gasLimit), cap=positive(tx.maxFeePerGasWei)
  const used=positive(tx.gasUsed), paid=positive(tx.effectiveGasPriceWei)
  const value=decimal(card.attachedBNB,18), back=decimal(card.returnedBNB,18)
  if(used>limit||paid>cap||back>value||decimal(card.gas,18)!==used*paid||
      decimal(card.totalCostBNB,18)!==value-back+used*paid)throw new Error('inconsistent receipt')
  const priceGwei=units(cap,9)
  return {
    gasLimit:tx.gasLimit,maxFeePerGasGwei:priceGwei,gasUsed:tx.gasUsed,
    effectiveGasPriceGwei:units(paid,9),
    ...budget(card.attachedBNB,tx.gasLimit,priceGwei),
    unusedGasBudgetBNB:units(limit*cap-used*paid)
  }
}
