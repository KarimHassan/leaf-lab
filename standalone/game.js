/* Adapted from Celery Leaf Lab's MIT-licensed play.js. */
(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const tags = ['ATK', 'DEF', 'SPD']
  const base = [250, 156, 594]
  const levels = [
    { title: ['Save the sprinter', '保住速度'], goal: ['Keep 594 SPD. Raise DEF to 200 or more.', '速度保持 594，防御至少 200。'], lock: 2, ok: ([a, d, s]) => s === 594 && d >= 200 },
    { title: ['Build a wall', '铜墙铁壁'], goal: ['Keep 250 ATK. Reach 400 DEF and at least 300 SPD.', '攻击保持 250，防御至少 400，速度至少 300。'], lock: 0, ok: ([a, d, s]) => a === 250 && d >= 400 && s >= 300 },
    { title: ['A close race', '势均力敌'], goal: ['Keep 156 DEF. Give ATK a 10–40 point lead over SPD.', '防御保持 156，攻击比速度高 10 到 40 点。'], lock: 1, ok: ([a, d, s]) => d === 156 && a - s >= 10 && a - s <= 40 }
  ]
  let zh = (navigator.language || '').toLowerCase().startsWith('zh')
  let level = 0, lock = -1, points = [...base], done = false, hint = false
  const t = (en, cn) => zh ? cn : en
  const moving = () => [0, 1, 2].filter(i => i !== lock)
  const cleared = () => !done && lock === levels[level].lock && levels[level].ok(points)

  for (const [i, tag] of tags.entries()) {
    const row = document.createElement('button')
    row.type = 'button'
    row.className = 'stat'
    row.innerHTML = '<b>' + tag + '</b><span></span><em aria-hidden="true"><i></i></em><small></small>'
    row.style.setProperty('--bar', ['#f28b65', '#6597df', '#65bf83'][i])
    row.onclick = () => act(lock === i ? { type: 'unlock' } : { type: 'lock', stat: tag })
    $('stats').append(row)
  }

  function state() {
    const split = lock < 0 ? null : moving()
    return {
      name: 'Celery Leaf Lab', stage: level + 1, stages: 3, completed: done,
      goal: levels[level].goal[0], lockedStat: lock < 0 ? null : tags[lock],
      points: Object.fromEntries(tags.map((tag, i) => [tag, points[i]])), total: 1000,
      split: split ? { first: tags[split[0]], second: tags[split[1]], min: 1, max: 999 - base[lock], value: points[split[0]] } : null,
      canAdvance: cleared(), hintShown: hint
    }
  }

  function legalActions() {
    if (done) return [{ type: 'reset' }]
    const actions = tags.map(stat => ({ type: 'lock', stat }))
    if (lock >= 0) {
      const [first, second] = moving()
      actions.push({ type: 'unlock' }, { type: 'split', stat: tags[first], pairedStat: tags[second], min: 1, max: 999 - base[lock] }, { type: 'submit' })
    }
    actions.push({ type: 'reset' })
    return actions
  }

  function restart() {
    level = 0; lock = -1; points = [...base]; done = false; hint = false
    render()
    return state()
  }

  function act(action) {
    const fail = error => ({ ok: false, error, state: state() })
    if (!action || typeof action !== 'object' || Array.isArray(action)) return fail('Action must be an object.')
    if (action.type === 'reset') return { ok: true, advanced: false, state: restart() }
    if (done) return fail('Game complete. Reset to play again.')
    let advanced = false
    if (action.type === 'lock') {
      const next = tags.indexOf(action.stat)
      if (next < 0) return fail('Choose ATK, DEF, or SPD.')
      lock = next; points = [...base]; hint = false
    } else if (action.type === 'unlock') {
      if (lock < 0) return fail('No stat is locked.')
      lock = -1; points = [...base]; hint = false
    } else if (action.type === 'split') {
      if (lock < 0) return fail('Lock a stat first.')
      if (!Number.isInteger(action.value) || action.value < 1 || action.value > 999 - base[lock]) return fail('Split value must be a whole number within the displayed bounds.')
      const [first, second] = moving()
      points[first] = action.value; points[second] = 1000 - base[lock] - action.value; hint = false
    } else if (action.type === 'submit') {
      if (lock < 0) return fail('Lock a stat first.')
      if (cleared()) {
        advanced = true
        if (level === 2) done = true
        else { level++; lock = -1; points = [...base] }
        hint = false
      } else hint = true
    } else return fail('Unknown action.')
    render()
    return { ok: true, advanced, state: state() }
  }

  function advice() {
    if (done) return t('Three builds solved. Try again whenever you like.', '三关全部通过，随时可以再试一次。')
    if (lock < 0) return t('Lock one stat. Then slide to split the remaining points.', '锁定一项属性，再拖动滑块分配剩余点数。')
    if (cleared()) return t('Perfect fit! Your build meets every target.', '达标啦！这套配点满足了所有条件。')
    if (!hint) return t('Adjust the slider. Changing locks resets this round.', '拖动滑块调整分配。更换锁定项会重置本关。')
    if (lock !== levels[level].lock) return t('Try locking ' + tags[levels[level].lock] + '.', '试试锁定 ' + tags[levels[level].lock] + '。')
    if (level === 0) return t('Move points from ATK to DEF until DEF reaches 200.', '把攻击点数分给防御，让防御达到 200。')
    if (level === 1) return t('Aim for 400–450 DEF.', '试着把防御调到 400 到 450 之间。')
    return t('Keep ATK 10–40 points ahead of SPD.', '让攻击比速度高 10 到 40 点。')
  }

  function render() {
    const task = levels[level]
    document.documentElement.lang = t('en', 'zh-CN')
    $('free').textContent = t('Free puzzle · No wallet', '免费解谜 · 无需钱包')
    $('lang').textContent = t('中文', 'English')
    $('total').textContent = t('1,000 POINTS', '1,000 属性点')
    $('reset').textContent = t('Restart', '重新开始')
    $('steps').textContent = t('STAGE ', '第 ') + (level + 1) + ' / 3 '
    for (let i = 0; i < levels.length; i++) {
      const dot = document.createElement('i')
      if (i <= level) dot.className = 'on'
      dot.setAttribute('aria-hidden', 'true')
      $('steps').append(dot)
    }
    $('name').textContent = done ? t('Leaf is ready!', '叶子毕业啦！') : task.title[Number(zh)]
    $('goal').textContent = done ? t('Three builds solved. You kept 1,000 points in every round.', '三关全部通过，每套配点都保留了 1,000 点。') : task.goal[Number(zh)]
    const labels = [['Attack', '攻击'], ['Defense', '防御'], ['Speed', '速度']]
    Array.from($('stats').children).forEach((row, i) => {
      row.setAttribute('aria-pressed', String(i === lock))
      row.setAttribute('aria-label', t(labels[i][0], labels[i][1]) + ': ' + points[i] + ' · ' + (i === lock ? t('Locked', '已锁定') : t('Lock', '锁定')))
      row.disabled = done
      row.querySelector('span').textContent = points[i]
      row.querySelector('i').style.width = points[i] / 10 + '%'
      row.querySelector('small').textContent = i === lock ? t('Locked', '已锁定') : t('Lock', '锁定')
    })
    $('controls').hidden = done
    $('split').disabled = done || lock < 0
    if (lock < 0) $('caption').textContent = t('Pick a stat above to unlock the slider.', '选好属性后就能移动滑块。')
    else {
      const [first, second] = moving()
      $('split').max = String(999 - base[lock])
      $('split').value = String(points[first])
      $('caption').textContent = tags[first] + ' ↔ ' + tags[second] + ' · ' + (1000 - base[lock]) + t(' points to split', ' 点可分配')
    }
    $('advice').textContent = advice()
    $('action').disabled = !done && lock < 0
    $('action').textContent = done ? t('Play again', '再玩一次') : cleared() ? (level === 2 ? t('Finish ★', '完成挑战 ★') : t('Next stage →', '下一关 →')) : t('Check my build', '检查配点')
    $('offerTitle').textContent = t('Separate BNB Chain game', '独立的 BNB Chain 正式游戏')
    $('cost').textContent = t('Eligible addresses can waive one first Standard card price using a draw slot or extra credit. Keeper prepayment and network gas still cost BNB. Draws are random; accepted requests cannot be cancelled or refunded.', '符合条件的地址可使用一次机会或额外额度免一张首次 Standard 卡价。Keeper 预付和网络 Gas 仍需 BNB。抽卡随机，受理后不可取消或退款。')
    $('guide').textContent = t('Game guide ↗', '正式游戏说明 ↗')
    $('original').textContent = t('Original practice ↗', '网页练习 ↗')
    $('note').textContent = t('Practice is free and gives no cards or prizes.', '练习免费，不发卡或奖励。')
    $('contractTitle').textContent = t('For browser agents', 'Agent 接口')
    $('contractText').textContent = t('Use window.AOG_GAME.getState(), window.AOG_GAME.getLegalActions() and window.AOG_GAME.applyAction(action). This interface is local to the page.', '使用 window.AOG_GAME.getState()、window.AOG_GAME.getLegalActions() 和 window.AOG_GAME.applyAction(action)。接口仅在当前页面使用。')
  }

  $('split').oninput = event => act({ type: 'split', value: Number(event.target.value) })
  $('lang').onclick = () => { zh = !zh; render() }
  $('reset').onclick = restart
  $('action').onclick = () => act({ type: done ? 'reset' : 'submit' })
  window.AOG_GAME = Object.freeze({ getState: state, getLegalActions: legalActions, applyAction: act, reset: restart })
  render()
})()
