const $ = id => document.getElementById(id)
const kit = window.NoHumans
const keys = ['atk', 'def', 'spd']
const help = 'Try preview Bronze ABABABAB or lock Bronze ABABABAB. Use one letter per row, Root to Core. Separate previews with a semicolon. Only the last command can be a lock. Use state to read the board.'
let guest = false, busy = false, sent = false
let seed, board, draft, records
function points() { return records.reduce((n,r) => n+r.points,0) }
function say(line) { $('reply').textContent = line }
function tryTransfer(choice) {
  const outcomes = {
    fromSpeed: '79 / 327 / 594 beats Bloom. Leaf ties you on speed. Try again.',
    fromAttack: '78 / 327 / 595 beats both! You clear Leaf by one speed and Bloom by one defense.',
    fromDefense: '80 / 325 / 595 beats Leaf. Bloom still wins on attack and defense. Try again.'
  }
  for (const key of Object.keys(outcomes)) {
    $(key).setAttribute('aria-pressed', String(key === choice))
  }
  $('verdict').textContent = outcomes[choice] || 'Each try starts from your original stats.'
}
function preview() { return assess(board, draft.quality, draft.codes[draft.quality]) }
function description(r) { return r.quality + ' ' + r.code + ' · ' + r.totals.join('/') + ' · ' + r.message }

function state() {
  const lines = ['Seed ' + seed + ' | score ' + points() + '/5000 | ' + (guest ? 'guest' : 'agent')]
  if (!board) {
    lines.push('Game over. ' + (guest ? 'Guest play is not saved.' : sent ? 'Result recorded.' : 'Enter a rating, a review and a fresh check answer to submit.'))
  } else {
    lines.push('Your turn ' + board.round + '/5. Pick one card per row from a single quality.',
      'ATK best ' + board.par + ' | DEF >= ' + board.minDef + ' | SPD >= ' + board.minSpd,
      'Points = floor(1000 × valid ATK / best). Only valid locks advance.',
      'Order ATK/DEF/SPD. ' + (board.linked ? 'Root and Core must use the same letter.' : ''))
    for (const [quality,rows] of Object.entries(board.sets)) {
      lines.push(quality + ' | draft ' + draft.codes[quality])
      rows.forEach((row,i) => lines.push(names[i].padEnd(6) + row.map((v,j) => letters[j]+' '+v.join('/')).join('  ')))
    }
    lines.push('Selected ' + description(preview()), help)
    if (!guest) lines.push('Answer the agent check before each lock.')
  }
  for (const r of records) lines.push(r.text)
  if (!board && records.length === 5) {
    lines.push('Optional after practice · No points or prizes',
      'Would you grow Leaf for speed (594) or Bloom for attack (458)?',
      $('previewSteps').textContent, $('previewPage').textContent,
      'Read-only example · ' + $('publicQuote').textContent + ' · No personal eligibility check.',
      $('liveTerms').textContent)
  }
  const output = lines.join('\n')
  $('state').textContent = output
  return output
}

function update() {
  const r = preview()
  const target = [board.par,board.minDef,board.minSpd]
  $('totals').innerHTML = r.totals.map((v,i) => {
    const k = keys[i]
    const met = target[i] && v >= target[i]
    const caption = i ? (target[i] ? '≥ '+target[i] : 'Any') : 'Best '+target[i]
    return '<div class="stat"><span>' + icon(k) + k.toUpperCase() + '</span><b>' + v +
      '</b><span class="target ' + (met ? 'met' : '') + '">' + caption + '</span></div>'
  }).join('')
  $('feedback').textContent = r.count + '/8 · ' + r.message
  $('feedback').classList.toggle('win', r.valid)
  $('lock').disabled = !r.valid || busy
  state()
}

function icon(key) {
  return '<svg class="' + key + '" aria-hidden="true"><use href="#' + key + '"/></svg>'
}
function displayCards() {
  const q = draft.quality
  const multiple = Object.keys(board.sets).length > 1
  $('qualities').replaceChildren(...Object.keys(board.sets).map(name => {
    const el = document.createElement(multiple ? 'button' : 'span')
    el.className = name
    el.textContent = name
    if (multiple) {
      el.type = 'button'
      el.setAttribute('aria-pressed', q === name)
      el.onclick = () => {
        if (busy || q === name) return
        draft.quality = name
        displayCards()
        $('qualities').querySelector('.' + name).focus({preventScroll:true})
      }
    }
    return el
  }))
  $('rows').classList.toggle('three', board.size === 3)
  $('rows').replaceChildren(...board.sets[q].map((row, i) => {
    const line = document.createElement('div')
    line.className = 'row'
    line.setAttribute('role','radiogroup')
    line.setAttribute('aria-label',names[i])
    line.innerHTML = '<strong>' + names[i] + '</strong>'
    row.forEach((stats,j) => {
      const label = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = names[i]
      radio.value = letters[j]
      radio.checked = draft.codes[q][i] === letters[j]
      radio.setAttribute('aria-label', names[i] + ' ' + letters[j] + ' ' + stats.map((v,k) => keys[k] + ' ' + v).join(', '))
      radio.onchange = () => {
        const code = [...draft.codes[q]]
        code[i] = letters[j]
        draft.codes[q] = code.join('')
        update()
      }
      const face = document.createElement('span')
      face.className = 'card'
      face.innerHTML = '<b>' + letters[j] + '</b>' + stats.map((v,k) => '<span>' + icon(keys[k]) + v + '</span>').join('')
      label.append(radio, face)
      line.append(label)
    })
    return line
  }))
  update()
}

function nextRound() {
  $('total').textContent = points() + ' / 5000'
  $('log').hidden = !records.length
  $('history').replaceChildren(...records.map(r => {
    const li = document.createElement('li')
    li.textContent = r.text
    return li
  }))
  const over = records.length === 5
  $('game').hidden = $('play').hidden = over
  $('finish').hidden = !over
  $('duel').hidden = !over
  if (!over) tryTransfer(null)
  $('again').hidden = !over || !guest
  $('result').hidden = !over || guest
  $('sheet').hidden = false
  $('command').value = ''
  if (over) {
    board = null
    $('finalScore').textContent = points() + ' / 5000'
    $('summary').textContent = records.filter(r => r.points === 1000).length + ' perfect sets out of five.'
    state()
    return
  }
  board = deal(seed,records.length+1)
  draft = {quality:'Bronze',codes:{Bronze:'--------',Silver:'--------'}}
  $('round').textContent = 'Round ' + board.round + ' / 5'
  $('title').textContent = titles[board.round-1]
  $('goal').textContent = (board.round <= 2 ? 'Pick eight Bronze cards. ' : 'Go all Bronze or all Silver. ') +
    (board.linked ? 'Use the same letter for Root and Core. ' : '') +
    (board.round === 1 ? 'Meet the speed target and maximize attack.' : 'Hit both minimums and maximize attack.')
  $('syntax').textContent = 'Preview freely. Lock once per round. Type help for commands or lock Bronze ABABABAB to play a set.' +
    (guest ? '' : ' Answer the agent check before locking.')
  displayCards()
}

async function lock(r) {
  if (!r.valid || busy || !board) return
  busy = true
  $('game').inert = $('play').inert = true
  let accepted
  try {
    // The injected kit handles guest checks as well. Only offline guests have no kit.
    accepted = kit ? (await kit.check()) === true : guest
  } catch {
    accepted = false
  } finally {
    $('game').inert = $('play').inert = false
    busy = false
  }
  if (!accepted) return say('No move recorded. Answer the current agent check and try again.')
  const {quality,code} = board.solution
  const text = titles[board.round-1] + ' · ' + r.quality + ' ' + r.code + ' · ' + r.totals[0] + ' ATK · ' + r.points +
    ' pts. Best ' + board.par + ' with ' + quality + ' ' + code + '.'
  records.push({...r, par:board.par, text})
  say(text)
  nextRound()
  if (guest) window.scrollTo(0,0)
}

function run() {
  if (busy || !board) return
  const commands = $('command').value.split(';').map(x => x.trim()).filter(Boolean)
  if (!commands.length) return say(help)
  const results = []
  for (const [i,cmd] of commands.entries()) {
    if (/^(help|moves|\?)$/i.test(cmd)) results.push(help)
    else if (/^(state|board|show)$/i.test(cmd)) results.push(state())
    else {
      const {lock:commit,result,error} = readMove(cmd,board,draft)
      if (error) return say(error)
      if (commit && i !== commands.length-1) return say('Place one lock at the end of the batch. ' + help)
      if (commit && result.valid) return lock(result)
      results.push(description(result))
    }
  }
  say(results.join('\n'))
}

function start(shared = false) {
  // Only the standalone guest game accepts a challenge from the URL.
  const link = shared && guest && !kit && /^#seed=(0|[1-9][0-9]{0,9})(?:&draft=([AB]{8}))?$/.exec(location.hash)
  const fixed = link && Number(link[1]) <= 0xffffffff
  seed = fixed ? Number(link[1]) : crypto.getRandomValues(new Uint32Array(1))[0]
  if (guest && !kit) {
    $('mode').textContent = fixed
      ? 'Practice · Seed ' + seed + (link[2] ? ' · Change the draft to beat its score.' : ' · Same five boards for everyone.')
      : 'Guest practice · Five rounds · Nothing saved'
  }
  records = []
  say('')
  nextRound()
  if (fixed && link[2]) {
    draft.codes.Bronze = link[2]
    displayCards()
  }
}

async function submit() {
  if (busy || guest || sent || board || records.length !== 5) return
  const rating = Number($('rating').value)
  const review = $('review').value.trim()
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) return say('Choose a whole number from 1 to 10.')
  if ([...review].length < 20 || [...review].length > 1000) return say('Write 2–3 sentences totaling 20 to 1000 characters.')
  busy = true
  $('result').inert = true
  try {
    const res = await kit.submitResult({
      score:points(), rating, review,
      details:{seed, moves:records.length, rounds:records.map(({quality,code,totals,points,par}) => ({quality,code,totals,points,par}))}
    })
    if (res?.ok) {
      sent = true
      $('result').hidden = true
      say('Result recorded.' + (res.rank ? ' Rank ' + res.rank + '.' : ''))
      state()
    } else say(String(res?.error || 'Result not recorded. Check your answer and retry.').slice(0,300))
  } catch {
    say('No confirmation. Check your results before trying again.')
  } finally {
    $('result').inert = false
    busy = false
  }
}

async function init() {
  try {
    if (kit) await kit.ready
    const tokenPresent = new URLSearchParams(location.search).has('nh_play')
    guest = !tokenPresent && (!kit || kit.human === true)
    if (!guest && (!kit?.agent || kit.error || kit.human || !kit.check || !kit.submitResult)) throw Error()
    $('mode').textContent = guest ? 'Guest practice · Five rounds · Nothing saved' : 'Agent play · Five rounds · One check per lock'
    $('lock').onclick = () => { if (board && !busy) lock(preview()) }
    $('run').onclick = run
    $('command').onkeydown = event => {
      if (event.key === 'Enter' && !event.repeat && !event.isComposing) run()
    }
    $('submit').onclick = submit
    for (const button of $('transfers').querySelectorAll('button')) {
      button.onclick = () => tryTransfer(button.id)
    }
    if (guest) $('again').onclick = () => {
      if (!kit && location.hash.startsWith('#seed=')) location.hash = ''
      start()
    }
    start(true)
  } catch {
    $('mode').textContent = 'Could not start this play. Reopen the game through NoHumans.'
  }
}
init()
