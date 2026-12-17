import {settledBudget,checkBudget} from './request-cost.mjs?v=2'
import {inspect,oneCardFunds} from './offer.mjs?v=6'

const publicAPI = 'https://app.celery.trade/api/v1/draw-quote'
const node = 'https://bsc-dataseed.bnbchain.org/'

// Use the same two public files as text-only players. No account, cookies or game state.
async function readRules(file) {
  const response = await fetch(new URL(file, import.meta.url), {
    cache: 'no-cache',
    credentials: 'omit', mode: 'same-origin', redirect: 'error'
  })
  if (!response.ok) throw new Error('Puzzle data unavailable')
  return response.json()
}

// Only an explicit quote request reaches the network outside Leaf Lab.
// Never substitute a second quote for an invalid payload or an access denial.
export async function publicQuote(readExample = inspect) {
  const signal = AbortSignal.timeout(6000)
  let response
  try {
    response = await fetch(publicAPI, {
      credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      signal, cache: 'no-store'
    })
    if (response.ok) return quoteSummary(await response.json())
  } catch (error) {
    if (!signal.aborted && error.name !== 'TimeoutError') throw error
  }
  if (response && !signal.aborted && ![502,503,504].includes(response.status)) {
    throw new Error('Public quote unavailable. No estimate returned.')
  }
  try {
    // Zero arguments always selects the public synthetic example in offer.mjs.
    const q = await readExample()
    if (!q.example || q.chainId !== 56 || q.round !== 1 || q.quantity !== 1 ||
        q.pack !== 'Standard' || !Number.isSafeInteger(q.block) || q.block <= 0) throw new Error()
    const timestamp = Date.parse(q.at) / 1000
    checkTime(timestamp)
    return summary(node, String(q.block), timestamp, q.cardBNB, q.keeperBNB,
      q.subtotalBNB, q.defaultReservationBNB, false)
  } catch {
    throw new Error('No verified Standard example from Celery or BNB Chain. Retry later. Do not use a past draw as a quote.')
  }
}

function checkTime(timestamp) {
  const age = Math.floor(Date.now() / 1000) - timestamp
  if (!Number.isSafeInteger(timestamp) || age < -30 || age > 120) {
    throw new Error('Quote timestamp missing or outside the allowed range.')
  }
}

const stats = ['ATK', 'DEF', 'SPD']
const stat = { type: 'integer', minimum: 1, maximum: 998 }
const object = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false })
function validateBuild(build) {
  if (!build || Object.keys(build).length !== 3 ||
      !stats.every(k => Number.isInteger(build[k]) && build[k] >= 1 && build[k] <= 998)) {
    throw new Error('Supply ATK, DEF and SPD as positive integers from 1 to 998.')
  }
}

export function gradeBuild(spec, {stage, build, relayDefense, goal} = {}) {
  const relay = relayDefense !== undefined
  if (relay && (!Number.isInteger(relayDefense) || relayDefense < 150 || relayDefense > 160)) {
    throw new Error('Relay defense must be an integer from 150 to 160.')
  }
  if (relay && stage !== undefined && stage !== 3) throw new Error('Only stage 3 supports a relay.')
  if (goal !== undefined && (!relay || !['speed','attack'].includes(goal))) {
    throw new Error('Supply relayDefense and choose speed or attack.')
  }
  if (stage === undefined) stage = relay ? 3 : 1
  const task = spec.stages.find(s => s.stage === stage)
  if (!task) throw new Error('Choose stage 1, 2 or 3.')
  const result = {
    rules: spec.rules, start: spec.start, task,
    play: spec.play, practice: 'Free exercise. No account, wallet, card or prize.'
  }
  if (relay) {
    goal ??= 'speed'
    const link = spec.play + '?relay=' + relayDefense + '&goal='
    result.play = link + goal
    result.swap = link + (goal === 'attack' ? 'speed' : 'attack')
    result.rules = spec.relay.swap.rules + ' Maximize ' + goal + '. Keep DEF at ' + relayDefense + ' and ATK + SPD + DEF at 1000. Use positive whole numbers.'
    result.start = {ATK: spec.start.ATK, DEF: relayDefense, SPD: spec.total - spec.start.ATK - relayDefense}
  }
  if (build === undefined) return result
  validateBuild(build)
  const total = stats.reduce((n, k) => n + build[k], 0)
  const feedback = []
  if (total !== spec.total) feedback.push('Total is ' + total + '. Aim for ' + spec.total + '.')
  if (build[task.lock] !== result.start[task.lock]) feedback.push('Keep ' + task.lock + ' at ' + result.start[task.lock] + '.')
  for (const [k, min] of Object.entries(task.min || {})) {
    if (build[k] < min) feedback.push('Raise ' + k + ' to at least ' + min + '.')
  }
  const d = task.difference
  if (d) {
    result.lead = build[d.left] - build[d.right]
    if (result.lead < d.min || result.lead > d.max) feedback.push('Aim for a lead of ' + d.min + ' to ' + d.max + '.')
    if (relay && !feedback.length) {
      if (goal === 'speed' && result.lead >= d.min + 2) feedback.push('Valid split. You can still increase speed.')
      if (goal === 'attack' && result.lead <= d.max - 2) feedback.push('Valid split. You can still increase attack.')
    }
  }
  return {...result, passed: feedback.length === 0, feedback}
}

export function pickCard(data, {choice, build} = {}) {
  const {held, quality, positions, rules, play, mode} = data.setChallenge
  const options = data.cards.map(({quality, position, ATK, DEF, SPD}, i) =>
    ({choice: ['A', 'B'][i], quality, position, ATK, DEF, SPD}))
  const result = {mode, play, quality, held, positions, rules, options}
  if (choice === undefined) {
    if(build!==undefined)throw new Error('Choose A or B before grading a build.')
    return result
  }
  const card = options.find(c => c.choice === choice)
  if (!card) throw new Error('Choose A or B.')
  const filled = new Set(held)
  if (card.quality === quality) filled.add(card.position)
  const cost = compareCosts(data)
  const challenge = data.buildChallenges[choice]
  const next = choice === 'A' ? 'B' : 'A'
  const total=stats.reduce((sum,key)=>sum+card[key],0)
  if (total!==challenge.total) throw new Error('Card and challenge totals differ.')
  const puzzle = {...challenge, rules:data.buildChallenges.rules}
  if (build !== undefined) {
    validateBuild(build)
    const {lock,minDEF,maximize}=challenge
    const feedback=[]
    if (stats.reduce((sum,key)=>sum+build[key],0)!==total) feedback.push('Keep the total at '+total+'.')
    if (build[lock]!==card[lock]) feedback.push('Keep '+lock+' at '+card[lock]+'.')
    if (build.DEF<minDEF) feedback.push('Raise DEF to at least '+minDEF+'.')
    puzzle.valid=feedback.length===0
    puzzle.perfect=puzzle.valid && build.DEF===minDEF
    if(puzzle.valid && !puzzle.perfect) feedback.push('Try moving a point from DEF to '+maximize+'.')
    puzzle.feedback=feedback
    if(puzzle.perfect) puzzle.next={choice:next, ...data.buildChallenges[next]}
  }
  return {...result, choice, puzzle, improved: filled.size > held.length,
    receipt: {...cost.cards[options.indexOf(card)], cardPriceBNB: cost.cardPriceBNB,
      keeperPrepaymentBNB: cost.keeperPrepaymentBNB, note: cost.note},
    missing: positions.filter(p => !filled.has(p)), occupied: filled.size}
}

export function compareCosts(data) {
  const {tier, mode, cardPriceBNB, keeperPrepaymentBNB, liveGame} = data
  const cards = data.cards.map(card=>{
    const {id, position, quality, attachedBNB, returnedBNB, gas, totalCostBNB, request, settlement}=card
    const tx=data.receipts.samples.find(sample=>sample.tokenId===String(id))
    return {id, position, quality, attachedBNB, returnedBNB, requestGasBNB: gas, totalCostBNB,
      ...settledBudget(card,tx),
      requestURL: 'https://bscscan.com/tx/' + request, settlementURL: 'https://bscscan.com/tx/' + settlement}
  })
  return {tier, mode, cardPriceBNB, keeperPrepaymentBNB, cards, liveGame,
    note: 'Two examples only. The request ceiling includes attached BNB plus maximum gas. Actual cost is attached BNB minus returned value plus request gas. Unused gas budget was never charged. Check a fresh quote.'}
}

function wei(value) {
  if (typeof value !== 'string' || !/^\d{1,8}(?:\.\d{1,18})?$/.test(value)) throw new Error('Invalid BNB amount.')
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole + fraction.padEnd(18,'0'))
}

export function quoteSummary(q) {
  const e = q.example
  const reserve = e?.agentDefaultReservation
  const amount = v => {
    if (wei(v?.bnb).toString() !== v.bnbWei) throw new Error('BNB and wei differ.')
    return v.bnb
  }
  const block = q.block?.number
  if (q.schema !== 'celery.draw-quote.v1' || q.chainId !== 56 ||
      q.round?.tier !== 'Standard' || e?.quantity !== 1 ||
      typeof block !== 'string' || !/^[1-9]\d{0,17}$/.test(block) ||
      typeof q.agentIdRequired !== 'boolean') throw new Error('Expected one BNB Chain Standard card.')
  const cardBNB = amount(e.cardPrice)
  const keeperBNB = amount(e.keeperPrepayment)
  const totalBeforeGasBNB = amount(e.cardPlusKeeper)
  const defaultReservationBeforeGasBNB = amount(reserve?.transactionValueBeforeGas)
  checkTime(q.block.timestamp)
  return summary(publicAPI, block, q.block.timestamp, cardBNB, keeperBNB,
    totalBeforeGasBNB, defaultReservationBeforeGasBNB, q.agentIdRequired)
}

function summary(source, block, timestamp, cardBNB, keeperBNB, totalBeforeGasBNB,
                 defaultReservationBeforeGasBNB, agentIdRequired) {
  const card = wei(cardBNB), keeper = wei(keeperBNB)
  if (keeper <= 0n || card + keeper !== wei(totalBeforeGasBNB) ||
      card * 102n / 100n + keeper * 3n !== wei(defaultReservationBeforeGasBNB)) {
    throw new Error('Quote amounts disagree.')
  }
  return {
    source, at: new Date(timestamp * 1000).toISOString(),
    example: 'One Standard card on BNB Chain at the given block. No personal eligibility check.',
    block, cardBNB, keeperBNB, totalBeforeGasBNB, defaultReservationBeforeGasBNB,
    agentIdRequired,
    unusedAtQuoteBNB: oneCardFunds(card,keeper).unusedAtQuoteBNB,
    networkGasBNB: null,
    fees: 'Have the default reservation available plus network gas. The reservation includes the quoted cost. Do not add them together. If prices hold, a successful request returns unusedAtQuoteBNB in the same transaction. Network gas costs extra BNB and is unknown here. Confirm fees in your wallet.',
    terms: 'Eligible wallets can get one Standard card price waived. This uses a slot or credit. The draw is random and nonrefundable once accepted. Settlement service availability is unverified.',
    guide: 'https://app.celery.trade/agent/celery/references/quickstart.md',
    offer: 'https://app.celery.trade/draw#lifetime-reward'
  }
}

export async function registerPuzzleTools(context, load = readRules, quote = publicQuote) {
  if (typeof context?.registerTool !== 'function') return
  const budgetFields = {
    valueBNB: {type:'string', description:'Full transaction value from the preview in BNB, including the Keeper reserve.'},
    gasLimit: {type:'string', description:'Gas limit from the same preview, whole units.'},
    priceGwei: {type:'string', description:'Maximum fee per gas or legacy gas price, in Gwei.'},
    budgetBNB: {type:'string', description:'Owner’s spending limit for this request, in BNB. Zero is allowed.'}
  }
  const tools = [
    ['celery_standard_quote', 'Get a public price example for one Celery Standard card. On a service timeout or gateway outage, read the synthetic example from the BNB Chain public node. Compare the quoted cost, default reservation and unused BNB at current prices before using Binance Agentic Wallet. Read-only, no wallet connection, personal quote or transaction.',
      object({}), null, () => quote()],
    ['celery_check_request_budget', 'Compare a single BSC preview with a spending limit before returns. Supply decimal strings. Local arithmetic only. Does not grant approval or access a wallet.',
      object(budgetFields,Object.keys(budgetFields)), null, input => {
        if(Object.keys(input).some(k=>!Object.hasOwn(budgetFields,k)))throw new Error('Unexpected field')
        return checkBudget(input)
      }],
    ['celery_play_card_puzzle', 'Play a free Celery Leaf Lab stat puzzle. Choose stage 1, 2 or 3, or set relayDefense and goal to maximize attack or speed. Supply a build to check it without changing the board.',
      object({stage: {type: 'integer', enum: [1, 2, 3]},
        relayDefense: {type:'integer', minimum:150, maximum:160},
        goal: {type:'string',enum:['speed','attack']},
        build: object({ATK: stat, DEF: stat, SPD: stat}, stats)}), 'challenge.json', gradeBuild],
    ['celery_pick_card', 'Play a free pixel card puzzle. Try A or B for a stat challenge, missing set positions and actual draw receipts. Add an ATK, DEF and SPD build to grade it and unlock the other challenge for a friend.',
      object({choice: {type: 'string', enum: ['A', 'B']}, build: object({ATK:stat, DEF:stat, SPD:stat}, stats)}), 'replay.json', pickCard],
    ['celery_compare_standard_draws', 'Compare the request ceilings and actual costs of two Celery Standard draws on BNB Chain, including waived card prices, Keeper fees, gas and returns. Shows the official offer link. Cannot determine eligibility or send a transaction.',
      object({}), 'replay.json', compareCosts]
  ]
  for (const [name, description, inputSchema, file, run] of tools) {
    const properties = {description, inputSchema}
    const annotations = {readOnlyHint: true, consequentialHint: false}
    await context.registerTool({
      name, ...properties, annotations, naturalLanguageProperties: properties,
      async execute(input = {}) {
        try {
          const result = file ? run(await load(file), input) : await run(input)
          return {content: [{type: 'text', text: JSON.stringify(result)}]}
        } catch (error) {
          return {isError: true, content: [{type: 'text', text: error.message}]}
        }
      }
    })
  }
}

if (typeof document !== 'undefined') {
  const api = [globalThis.toolManager, document.modelContext, navigator.modelContext]
    .find(context => typeof context?.registerTool === 'function')
  registerPuzzleTools(api).catch(() => console.warn('Browser tools unavailable. Use challenge.json or replay.json.'))
}
