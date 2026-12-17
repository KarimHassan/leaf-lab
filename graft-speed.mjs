// Both positions at the ends must use the same letter. Walk only the
// seven independent positions, and retain ties in the qualifying count.
export function speedRound(board, speed) {
  const minSpd = Number.isInteger(speed) && speed >= board.minSpd && speed <= board.minSpd + 5
    ? speed : board.minSpd
  const round = {...board, minSpd, par:0, qualified:0, solution:null}
  for (const [quality, rows] of Object.entries(board.sets)) {
    function visit(code, atk, def, spd) {
      if (code.length === rows.length) {
        if (spd < minSpd || def < board.minDef) return
        round.qualified++
        if (atk > round.par) {
          round.par = atk
          round.solution = {quality, code}
        }
        return
      }
      rows[code.length].forEach(([a,d,s], index) => {
        const letter = 'ABC'[index]
        if (code.length === rows.length - 1 && code[0] !== letter) return
        visit(code + letter, atk + a, def + d, spd + s)
      })
    }
    visit('', 0, 0, 0)
  }
  return round
}
