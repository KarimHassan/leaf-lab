const copy = {
  en: {
    brand:'Leaf Lab', language:'Language', edition:'Free edition by Celery', seed:'Seed',
    names, titles, Bronze:'Bronze', Silver:'Silver', stats:['ATK','DEF','SPD'],
    round:n=>'Round '+n+' / 5', instruction:'One card per row', lock:'Lock set',
    missions:[
      'Meet the speed target and maximize attack.',
      'Meet both the defense and speed targets, then maximize attack.',
      'Compare Bronze and Silver. Keep all eight cards the same quality.',
      'Choose from three cards per row. Meet both targets and maximize attack.',
      'Match the letters for Root and Core. Aim for the highest attack that meets both targets.'
    ],
    best:'Best', any:'Any', more:n=>'Pick '+n+' more.', match:'Match Root and Core.',
    need:(n,k)=>'Need '+n+' more '+k+'.', perfect:'Perfect set!', gap:n=>n+' ATK below best.',
    logTitle:'Locked sets', complete:'Five rounds complete', again:'Play again',
    summary:n=>n+' / 5 perfect sets', rulesTitle:'How to play',
    rules:'Pick eight cards of one quality, one per row. Each card splits 1,000 points between attack, defense and speed. Meet the speed and defense targets, then maximize attack. Switch between Bronze and Silver to compare sets. Your picks stay in each set. In the last round, Root and Core must use the same letter. Press Lock set once per round to score 1,000 × your attack ÷ the best valid attack, rounded down. Five perfect sets score 5,000 points.'
  },
  zh: {
    brand:'叶子实验室', language:'语言', edition:'Celery 制作 · 免费版', seed:'种子',
    names:['根','茎','叶','心','种子','花','冠','核心'],
    titles:['新芽冲刺','稳扎稳打','白银登场','三选一','最后的嫁接'],
    Bronze:'青铜', Silver:'白银', stats:['攻击','防御','速度'],
    round:n=>'第 '+n+' / 5 轮', instruction:'每行选一张', lock:'锁定计分',
    missions:[
      '先让速度达标，再尽量提高攻击。',
      '让防御和速度同时达标，看看攻击最多能有多高。',
      '试试青铜和白银哪套更强。八张卡必须是同一品质。',
      '每行三选一。兼顾防御和速度，尽量提高攻击。',
      '根和核心要选同一个字母。满足两个门槛，再冲最高攻击。'
    ],
    best:'最高', any:'不限', more:n=>'还差 '+n+' 张。', match:'根和核心的字母要相同。',
    need:(n,k)=>k+'还差 '+n+'。', perfect:'满分！', gap:n=>'距离最高攻击还差 '+n+'。',
    logTitle:'每轮成绩', complete:'五轮完成', again:'再来一局',
    summary:n=>'拿到满分的轮数为 '+n+' / 5', rulesTitle:'玩法',
    rules:'每行选一张，凑齐八张同品质的卡。每张卡的攻击、防御、速度之和是 1,000。防御和速度达标后，尽量提高攻击。切换青铜和白银可以比较两套卡，已选的卡都会保留。最后一轮，根和核心要选相同的字母。点「锁定计分」结束本轮，每轮只能锁定一次。得分为 1,000 × 实际攻击 ÷ 达标组合的最高攻击，舍去小数。五轮满分 5,000 分。'
  },
  ja: {
    brand:'リーフラボ', language:'言語', edition:'Celery 制作 · 無料版', seed:'シード',
    names:['根','茎','葉','心','種','花','冠','コア'],
    titles:['芽吹き','しっかり根を張ろう','シルバー登場','三つの選択肢','最後の接ぎ木'],
    Bronze:'ブロンズ', Silver:'シルバー', stats:['攻撃','防御','速さ'],
    round:n=>'ラウンド '+n+' / 5', instruction:'各行から1枚', lock:'確定する',
    missions:[
      '速さの目標をクリアして、攻撃をできるだけ高くしよう。',
      '防御と速さの条件を両方満たして、攻撃を最大にしよう。',
      'ブロンズとシルバーを比べよう。8枚すべてを同じランクでそろえてね。',
      '各行で3枚から1枚を選ぼう。両方の条件を満たして攻撃を伸ばそう。',
      '根とコアは同じ文字を選ぼう。両方の条件を満たして攻撃の最高値を目指そう。'
    ],
    best:'最高', any:'自由', more:n=>'あと'+n+'枚選ぼう。', match:'根とコアは同じ文字にしよう。',
    need:(n,k)=>k+'があと'+n+'必要。', perfect:'満点！', gap:n=>'攻撃の最高値まであと'+n+'。',
    logTitle:'ラウンド別の結果', complete:'全5ラウンド終了', again:'もう一度遊ぶ',
    summary:n=>'満点を取ったラウンドは '+n+' / 5', rulesTitle:'遊び方',
    rules:'各行から1枚ずつ、同じランクのカードを8枚選びます。1枚の攻撃・防御・速さの合計は1,000です。速さと防御の条件を満たしながら、攻撃を最大にしましょう。ブロンズとシルバーを切り替えても、選んだカードは残ります。最終ラウンドでは根とコアに同じ文字を選んでください。「確定する」を押すと、そのラウンドが終了します。得点は1,000 × 自分の攻撃 ÷ 条件を満たす組み合わせの最高攻撃値で、小数点以下は切り捨てます。5ラウンドすべて満点なら5,000点です。'
  }
}

const $ = id => document.getElementById(id)
const set = (id, text) => { $(id).textContent = text }
const statKeys = ['atk','def','spd']
const params = new URLSearchParams(location.search)
let lang = ['zh','ja'].includes(params.get('lang')) ? params.get('lang') : 'en'
let t = copy[lang]
let seed, board, quality, picks, rounds
const current = () => assess(board, quality, picks[quality])
const score = () => rounds.reduce((sum, r) => sum + r.points, 0)

function feedback(r) {
  if (r.valid) {
    const diff = board.par - r.totals[0]
    return r.points + '/1000 · ' + (diff ? t.gap(diff) : t.perfect)
  }
  const notes = []
  if (r.count !== 8) notes.push(t.more(8-r.count))
  if (board.linked && r.code[0] !== '-' && r.code[7] !== '-' && r.code[0] !== r.code[7]) notes.push(t.match)
  if (r.count === 8) {
    if (r.totals[1] < board.minDef) notes.push(t.need(board.minDef-r.totals[1], t.stats[1]))
    if (r.totals[2] < board.minSpd) notes.push(t.need(board.minSpd-r.totals[2], t.stats[2]))
  }
  return r.count + '/8 · ' + notes.join(' ')
}

function update() {
  const r = current()
  const targets = [board.par, board.minDef, board.minSpd]
  $('totals').innerHTML = targets.map((target,i) => {
    const value = r.totals[i]
    const label = i === 0 ? t.best+' '+target : target ? '≥ '+target : t.any
    const done = target && (i === 0 ? r.points === 1000 : value >= target)
    const width = target ? Math.min(100,100*value/target) : 100*value/8000
    return '<div class="stat '+statKeys[i]+'"><strong>'+t.stats[i]+'</strong><b>'+value+
      '</b><span class="'+(done?'met':'')+'">'+label+'</span><i style="--width:'+width+'%"></i></div>'
  }).join('')
  set('status',feedback(r))
  $('status').classList.toggle('valid', r.valid)
  $('lock').disabled = !r.valid
}

function drawCards() {
  const qualities = Object.keys(board.sets)
  $('qualities').replaceChildren(...qualities.map(q => {
    const item = document.createElement(qualities.length === 1 ? 'span' : 'button')
    item.className = q
    item.textContent = t[q]
    if (qualities.length > 1) {
      item.setAttribute('aria-pressed', quality === q)
      item.onclick = () => {
        if (quality === q) return
        quality = q
        drawCards()
        $('qualities').querySelector('.'+q).focus({preventScroll:true})
      }
    }
    return item
  }))
  $('rows').classList.toggle('three',board.size === 3)
  $('rows').replaceChildren(...board.sets[quality].map((row,i) => {
    const line = document.createElement('div')
    line.className = 'row'
    line.setAttribute('role','radiogroup')
    line.setAttribute('aria-label',t.names[i])
    const name = document.createElement('strong')
    name.textContent = t.names[i]
    line.append(name)
    for (const [j,stats] of row.entries()) {
      const label = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = names[i]
      radio.value = letters[j]
      radio.checked = picks[quality][i] === letters[j]
      const text = stats.map((v,k) => t.stats[k]+' '+v).join(', ')
      radio.setAttribute('aria-label', t.names[i]+' '+letters[j]+' '+text)
      radio.onchange = () => {
        const next = [...picks[quality]]
        next[i] = letters[j]
        picks[quality] = next.join('')
        update()
      }
      const face = document.createElement('span')
      face.className = 'card'
      face.innerHTML = '<b>'+letters[j]+'</b>'+stats.map((n,k) =>
        '<span class="'+statKeys[k]+'">'+n+'</span>').join('')
      label.append(radio, face)
      line.append(label)
    }
    return line
  }))
  update()
}

function render() {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang
  document.title = 'Celery '+t.brand
  $('language').value = lang
  $('language').setAttribute('aria-label', t.language)
  for (const key of ['brand','instruction','lock','rulesTitle','rules','logTitle','complete','again','edition']) set(key,t[key])
  set('seed',t.seed+' '+seed)
  $('log').hidden = !rounds.length
  $('history').replaceChildren(...rounds.map(r => {
    const line = document.createElement('li')
    line.textContent = t[r.quality]+' '+r.code+' · '+t.stats[0]+' '+r.totals[0]+' · '+r.points+'/1000'
    const best = document.createElement('span')
    best.textContent = t.best+' '+r.par+' · '+t[r.solution.quality]+' '+r.solution.code
    line.append(best)
    return line
  }))
  $('play').hidden = !board
  $('finish').hidden = !!board
  if (!board) {
    set('final',score()+' / 5000')
    set('summary', t.summary(rounds.filter(r => r.points === 1000).length))
    return
  }
  set('total',score()+' / 5000')
  set('round',t.round(board.round))
  set('title',t.titles[board.round-1])
  set('goal',t.missions[board.round-1])
  drawCards()
}

function next() {
  board = rounds.length === 5 ? null : deal(seed,rounds.length+1)
  quality = 'Bronze'
  picks = {Bronze:'--------',Silver:'--------'}
  render()
}
function start() {
  seed = crypto.getRandomValues(new Uint32Array(1))[0]
  rounds = []
  next()
}
$('language').onchange = event => {
  lang = event.target.value
  t = copy[lang]
  render()
}
$('lock').onclick = () => {
  if (!board) return
  const r = current()
  if (!r.valid) return
  rounds.push({...r, par:board.par, solution:board.solution})
  next()
  $(board ? 'title' : 'final').focus({preventScroll:true})
  window.scrollTo(0,0)
}
$('again').onclick = () => {
  start()
  $('title').focus({preventScroll:true})
  window.scrollTo(0,0)
}
start()
