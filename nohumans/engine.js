// A seed reproduces all five boards. Each position trades exactly 1,000 points.
const names = ['Root', 'Stem', 'Leaf', 'Heart', 'Seed', 'Bloom', 'Crown', 'Core']
const titles = ['Quick sprout', 'Stand tall', 'Silver lining', 'Triple bloom', 'Final graft']
const letters = 'ABC'

function deal(seed, round) {
  let n = (seed ^ Math.imul(round, 0x9e3779b9)) >>> 0
  function roll(size) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return Math.floor(n * size / 2 ** 32)
  }
  const linked = round === 5
  const size = round < 4 ? 2 : 3
  const board = {
    round, linked, size, minDef: round === 1 ? 0 : 1900 + roll(350),
    minSpd: 2050 + roll(290), sets: {}, par: 0
  }
  const card = (atk, def) => [atk, def, 1000 - atk - def]
  for (const quality of (round < 3 ? ['Bronze'] : ['Bronze', 'Silver'])) {
    let first
    const rows = names.map((_, i) => {
      const atk = 465 + roll(130)
      const options = [card(atk, 125 + roll(750 - atk))]
      if (size === 3) {
        const side = 375 + roll(100)
        const low = 135 + roll(60)
        options.push(card(side, roll(2) ? low : 1000 - side - low))
      }
      if (size === 3 && roll(2)) options.reverse()
      // Balanced cards alone always qualify, including both ends of the graft.
      const slot = linked && i === 7 ? first : roll(size)
      if (i === 0) first = slot
      options.splice(slot, 0, card(290 + roll(61), 310 + roll(31)))
      return options
    })
    board.sets[quality] = rows
    function visit(code, a, d, s) {
      const i = code.length
      if (i === 8) {
        if (d >= board.minDef && s >= board.minSpd && a > board.par) {
          board.par = a
          board.solution = {quality, code}
        }
        return
      }
      rows[i].forEach(([x,y,z], j) => {
        if (linked && i === 7 && code[0] !== letters[j]) return
        visit(code + letters[j], a+x, d+y, s+z)
      })
    }
    visit('', 0, 0, 0)
  }
  return board
}

function assess(board, quality, code) {
  const rows = board.sets[quality]
  const totals = [0, 0, 0]
  const gaps = []
  let count = 0
  rows.forEach((row, i) => {
    const card = row[letters.indexOf(code[i])]
    if (!card) return
    count++
    card.forEach((v,k) => { totals[k] += v })
  })
  const [atk, def, spd] = totals
  if (count < 8) gaps.push('Choose ' + (8-count) + ' more.')
  if (board.linked && code[0] !== '-' && code[7] !== '-' && code[0] !== code[7]) {
    gaps.push('Match Root and Core.')
  }
  if (count === 8) {
    if (def < board.minDef) gaps.push('Need ' + (board.minDef - def) + ' more DEF.')
    if (spd < board.minSpd) gaps.push('Need ' + (board.minSpd - spd) + ' more SPD.')
  }
  const valid = gaps.length === 0
  const points = valid ? Math.floor(1000 * atk / board.par) : 0
  const message = valid ? points + '/1000 pts. ' + (atk === board.par ? 'Perfect set!' : (board.par-atk) + ' ATK below best.') : gaps.join(' ')
  return {quality, code, totals, valid, count, points, message}
}

function readMove(raw, board, draft) {
  const words = raw.trim().toUpperCase().split(/\s+/)
  const verb = words.shift()
  const lock = ['LOCK','PLAY','COMMIT'].includes(verb)
  if (!lock && !['PREVIEW','TRY','TEST'].includes(verb)) return {error:'Use preview, lock, state or help.'}
  const chosen = {BRONZE:'Bronze', SILVER:'Silver', BR:'Bronze', SI:'Silver'}[words[0]]
  if (chosen) words.shift()
  const quality = chosen || draft.quality
  if (!board.sets[quality]) return {error:'This round only offers Bronze. Try preview Bronze ABABABAB.'}
  const code = words.length ? words.join('').replaceAll(',', '') : draft.codes[quality]
  const allowed = letters.slice(0, board.size)
  if (code.length !== 8 || [...code].some(c => !allowed.includes(c))) {
    return {error:'Enter eight letters from ' + allowed + ' in row order, e.g. preview Bronze ABABABAB.'}
  }
  return {lock, result: assess(board, quality, code)}
}
