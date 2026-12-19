import {fixedRules} from './race-group.mjs'
import {invite} from './race-invite.mjs?v=2'
import {race, raceScore, compareRace, decode, positions, qualities, matchingPicks} from './pack.mjs?v=5'

const play = 'https://celery-web.github.io/leaf-lab/pack.html?race=14'
const letters = 'ABC'
const hand = code => decode(code).map(({position, quality}, i) => ({
  pick: letters[i], position: positions[position], quality: qualities[quality]
}))

export function bronzeRun(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => key !== 'picks' && key !== 'rival')) {
    throw new Error('Send only picks and an optional rival sequence.')
  }
  const {picks = '', rival} = input
  const score = raceScore(picks)
  if (!score) throw new Error('Choose A, B or C per pack. Stop at eight Bronze positions or pack 14.')
  if (rival !== undefined && !raceScore(rival)?.done) {
    throw new Error('For rival, use the full A/B/C sequence from a completed run.')
  }
  const held = new Set()
  for (const [i, letter] of Array.from(picks).entries()) {
    const c = hand(race[i])[letters.indexOf(letter)]
    if (c.quality === 'Bronze') held.add(c.position)
  }
  const result = {
    rules: 'Free practice. Pick one card per pack to collect eight different Bronze positions in at most 14 packs. No wallet, prize or transfer to the live game.',
    scoring:fixedRules.score, information:fixedRules.play,
    picks, ...score, missing: positions.filter(pos => !held.has(pos)), play
  }
  if (!score.done) {
    const code = race[picks.length]
    const same = matchingPicks(decode(code))
    return {...result, pack: picks.length+1, options: hand(code),
      ...(same.length > 0 && {sameAlbumSlot: same}),
      next: 'Append one letter to picks and send the whole sequence again. Keep rival if comparing.'}
  }
  result.challenge = play + '#picks=' + picks
  result.playerInvite = invite(picks).text
  if (rival !== undefined) {
    const {first, lead, splits} = compareRace(picks, rival)
    result.comparisonScope = 'Raw score only. Letters do not reveal a play group.'
    result.comparison = {firstDifferentPack: first, differentPacks: splits, outcome: ['loss','tie','win'][lead+1]}
  }
  result.liveGame = {
    rules: 'Practice cards stay here. Live draws are random. Eligible wallets can have one Standard card price waived. A slot or credit is used. Keeper prepayment and gas cost BNB. Accepted draws are nonrefundable.',
    review: 'https://app.celery.trade/draw',
    publicExample: 'https://app.celery.trade/api/v1/draw-quote',
    previewWithoutAddress: 'See Sample costs at the top of Draw for the card price and Keeper estimate. Gas is extra. This does not verify personal eligibility.',
    guide: 'https://app.celery.trade/agents/#prompt'
  }
  return result
}

export async function registerBronzeTool(api) {
  if (typeof api?.registerTool !== 'function') return
  const sequence = {type: 'string', pattern: '^[ABC]{0,14}$', maxLength: 14}
  const spec = {
    description: 'Play the free Celery Bronze challenge without changing the page. Start with {}. Pass your A/B/C picks to see the next pack or a final score and a playerInvite to show on request. No messages are sent. Optionally compare with a completed rival. No network or wallet.',
    inputSchema: {type: 'object', additionalProperties: false, properties: {
      picks: {...sequence, description: 'Picks in order, one per pack. Omit to start.'},
      rival: {...sequence, minLength: 8, description: 'Optional completed sequence after #picks= in a challenge link.'}
    }}
  }
  await api.registerTool({
    name: 'celery_bronze_challenge', ...spec, naturalLanguageProperties: spec,
    annotations: {readOnlyHint: true, consequentialHint: false},
    async execute(input) {
      try {
        return {content: [{type: 'text', text: JSON.stringify(bronzeRun(input))}]}
      } catch (error) {
        return {isError: true, content: [{type: 'text', text: error.message}]}
      }
    }
  })
}

if (typeof document !== 'undefined') {
  const api = [globalThis.toolManager, document.modelContext, navigator.modelContext]
    .find(context => typeof context?.registerTool === 'function')
  registerBronzeTool(api).catch(() => console.warn('Use pack.json for the Bronze challenge.'))
}
