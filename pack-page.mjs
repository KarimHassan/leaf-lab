import {invite} from './race-invite.mjs?v=2'
import {runGroup,runLabel,includeInfo} from './race-group.mjs'
import {qualities,positions,weights,decode,deal,add,album,race,raceScore,sharedRace,compareRace, matchingPicks} from './pack.mjs?v=5'
import {challenge,opponent} from './race-chat.mjs?v=2'
import {picture} from './pack-art.mjs'
import {offerQuestion} from './offer-question.mjs'

const $=id=>document.getElementById(id)
const lang=new URLSearchParams(location.search).get('lang')
const preferred=lang||navigator.language
let locale=/^ja\b/i.test(preferred)?'ja':/^zh\b/i.test(preferred)?'zh':'en'
const t=(en,cn,jp)=>locale==='ja'?jp:locale==='zh'?cn:en
const q=i=>t(qualities[i],['青铜','白银','黄金','铂金','钻石'][i],['ブロンズ','シルバー','ゴールド','プラチナ','ダイヤ'][i])
const p=i=>t(positions[i],['根','茎','叶子','心','种子','花朵','冠','核心'][i],
      ['根','茎','葉','ハート','種','花','王冠','コア'][i])
const name=c=>q(c.quality)+t(' ','','の')+p(c.position)
const text=(id,str)=>{$(id).textContent=str}
const handURL=()=> 'https://celery-web.github.io/leaf-lab/pack.html?lang='+locale+'#'+code
let collection=new Set(),round=0,grade=0,code='',cards=[],picked=-1,duplicate=false
const racing=new URLSearchParams(location.search).get('race')==='14'
let moves=''
const done=()=>racing&&raceScore(moves).done
// Ten is the fastest finish. Some packs have no Bronze at all.
const fastest=()=>done()&&moves.length===10
const raceURL=()=> 'https://celery-web.github.io/leaf-lab/pack.html?race=14&lang='+locale
let rival=racing?sharedRace(location.hash):null


// A group is an optional declaration, never proof of the player's history.
// Once extra information is shown here, hiding it cannot reclaim a blind run.
const modes=['blind','hint','open','replay']
let group='',minimum='',opponentGroup=rival?runGroup(new URLSearchParams(location.search).get('group')):null
function drawMode(){
  $('play-mode').hidden=!racing
  if(!racing)return
  const label=runLabel(group,locale)
  text('mode-label',t('Your run','本局','今回'))
  text('group-unknown',t('Choose group','选择组别','区分を選択'))
  for(const k of modes){
    const item=$('mode-'+k)
    item.textContent=runLabel(k,locale)
    item.disabled=!!minimum&&includeInfo(k,minimum)!==k
  }
  $('group-unknown').disabled=!!minimum
  $('group').value=group
  text('mode-guide',done()
    ?t('Self-reported · '+label+'. Compare only within your group.','自报组别 · '+label+'。只在同组比较成绩。','自己申告 · '+label+'。同じ区分で比べよう。')
    :t('First try with no hints? Choose Blind. Know future packs? Open deck. Played before? Replay.',
      '首次不看提示和后续包算盲开。已知后续牌选明牌，玩过选重玩。',
      '初見ならヒントも先読みもなし。先読みは全公開、二度目からは再挑戦。'))
}
function revealMode(value) {
  if(!racing||done())return
  minimum=includeInfo(minimum||'blind',value)
  group=includeInfo(group||'blind',minimum)
  drawMode()
}
function resetGroup(){
  minimum=group='replay'
  $('pace-toggle').checked=false
  $('match').hidden=true
  $('duel').setAttribute('aria-expanded','false')
}
$('group').onchange=()=>{
  const choice=runGroup($('group').value)||''
  group=minimum?includeInfo(minimum,choice||'blind'):choice
  drawMode()
  compare()
}
$('lookahead').addEventListener('toggle',()=>{
  if($('lookahead').open)revealMode('hint')
})
$('pace-toggle').addEventListener('change',()=>{
  if($('pace-toggle').checked&&rival)revealMode('hint')
})
$('fullDeck').addEventListener('click',()=>revealMode('open'))
$('send-hand').addEventListener('click',()=>revealMode('open'))

function matchLabels(){
  $('duel').hidden=!racing
  if(!racing)return
  text('duel',t('Race your AI','挑战 AI','AIと対戦'))
  text('duel-guide',t('Play first. Your AI gets to see all 14 hands at once. Paste the challenge into chat and bring its picks back here.',
    '先玩一局。AI 能一次看完 14 包牌。把题目复制给它，再把它选的字母粘贴回来。',
    'まずは自分で挑戦。AIは14パックを一度に見られます。問題をチャットに貼り、AIが選んだ文字をここに入力しよう。'))
  text('send-hand',t('Copy for AI','复制给 AI','AI用にコピー'))
  text('code-label',t('AI picks · A, B or C per pack','AI 的选择 · 每包一个字母','AIの選択 · 各パック A、B、C'))
  text('load-code',done()?t('Compare','比一比','結果を見る'):t('Set rival','设为对手','対戦する'))
  $('plain-hand').setAttribute('aria-label',t('Game for AI','给 AI 的牌局','AI用の問題'))
  $('plain-hand').value=challenge(locale)
}

$('duel').onclick=()=>{
  const panel=$('match')
  panel.hidden=!panel.hidden
  $('duel').setAttribute('aria-expanded',String(!panel.hidden))
  if(!panel.hidden)panel.scrollIntoView({block:'nearest'})
}
$('send-hand').onclick=async()=>{
  const field=$('plain-hand')
  field.hidden=true
  try{
    await navigator.clipboard.writeText(field.value)
    text('ai-status',t('Copied! Paste into your AI chat.','已复制，粘贴到 AI 对话里吧。','コピーしました。AIとのチャットに貼り付けてください。'))
  }catch{
    field.hidden=false
    field.select()
    text('ai-status',t('Copy the selected text.','请手动复制选中的文字。','選択したテキストをコピーしてください。'))
  }
}
$('ai-code').oninput=()=>{
  $('ai-code').removeAttribute('aria-invalid')
  text('ai-status','')
}
$('ai-code').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing)$('load-code').click()
}
$('load-code').onclick=()=>{
  const other=opponent($('ai-code').value)
  if(!other){
    $('ai-code').setAttribute('aria-invalid','true')
    text('ai-status',t('Use only A, B or C. Stop at 8/8 or pack 14, whichever comes first.',
      '只填 A、B 或 C。集齐即停，没集齐要填满 14 包。','A、B、Cだけを入力。8種揃った時点か、14パック目で終了します。'))
    return
  }
  opponentGroup='open'
  if(!done())revealMode('open')
  setRival(other)
  $('ai-code').value=rival.picks
  $('ai-code').removeAttribute('aria-invalid')
  text('ai-status',t('Rival ready!','对手已就位！','対戦相手を設定しました！'))
  compare()
  const dest=$(done()?'comparison':'rival')
  dest.scrollIntoView({block:'nearest'})
}

function setRival(other){
  rival=other
  $('pace-toggle').checked=false
}

function showRivalPick(){
  const letter=rival&&!done()&&rival.picks[round-1]
  $('pace').hidden=!letter
  text('pace-label',t('Show rival’s pick','显示对方每包的选择','相手の選択を見る'))
  text('pace-pick',letter&&$('pace-toggle').checked?t('Pack '+round+' · '+letter,
    '第 '+round+' 包 · '+letter,round+'パック目 · '+letter):'')
}
$('pace-toggle').onchange=showRivalPick

function compare(){
  showRivalPick()
  $('rival').hidden=!rival
  $('comparison').hidden=true
  if(!rival)return
  const target=rival.filled+'/8'
  const score=runLabel(opponentGroup,locale)+' · '+t('Rival · '+target+' in '+rival.picks.length+' packs','对方 · '+rival.picks.length+' 包 '+target,
    '相手の記録 · '+rival.picks.length+'パックで'+target)
  text('rival',done()?score:score+' · '+invite(rival.picks,locale).target)
  if(!done())return
  const {first,lead,splits}=compareRace(moves,rival.picks)
  $('comparison').hidden=false
  const sameGroup=group&&opponentGroup===group
  text('finish',!sameGroup?t('Compare routes only','只对照选牌','選択のみ比較'):lead>0?t('You beat the shared run!','你赢了这局！','相手の記録を超えた！'):
    lead<0?t('The shared run wins','对方领先','相手の勝ち'):t('A tie!','打成平手！','引き分け！'))
  if(first && fastest() && !lead && sameGroup){
    const list=splits.join(t(', ','、','、'))
    text('finish',t('Both finished in 10 packs!','双方都在第 10 包集齐！','二人とも10パックでコンプリート！'))
    text('difference',t('Different picks in '+(splits.length===1?'pack ':'packs ')+list+'.',
      '共 '+splits.length+' 次选得不同，在第 '+list+' 包。','選択が違うのは全'+splits.length+'回。第'+list+'パック。'))
  }else if(first){
    const i=first-1, hand=decode(race[i])
    const choice=seq=>name(hand['ABC'.indexOf(seq[i])])
    text('difference',t('First split in pack '+first+'. You kept '+choice(moves)+', they kept '+choice(rival.picks)+'.',
      '第 '+first+' 包首次选得不同。你留了'+choice(moves)+'，对方留了'+choice(rival.picks)+'。',
      '初めて選択が分かれたのは'+first+'パック目。あなたは'+choice(moves)+'、相手は'+choice(rival.picks)+'。'))
  }else text('difference',t('Every pick matched.','每一包都选得一样。','すべて同じカードを選びました。'))
  for(const pack of splits){
    const i=pack-1, cards=decode(race[i])
    const same=matchingPicks(cards)
    if(!same.includes(moves[i])||!same.includes(rival.picks[i]))continue
    const card=name(cards['ABC'.indexOf(moves[i])])
    $('difference').textContent+=t(' Pack '+pack+' gave you both '+card+'.',
      ' 第 '+pack+' 包两人都得到'+card+'。',' 第'+pack+'パックは二人とも'+card+'です。')
  }
  const rows=$('routes')
  rows.replaceChildren()
  for(const [label,seq] of [[t('You','你','自分'),moves],[t('Them','对方','相手'),rival.picks]]){
    const row=document.createElement('div')
    row.textContent=label
    for(let i=0;i<race.length;i++){
      const pick=document.createElement('span')
      pick.textContent=seq[i]||'–'
      if(splits.includes(i+1))pick.className='split'
      row.append(pick)
    }
    rows.append(row)
  }
}
const colors=['#ffc993','#d5e5f9','#ffe77e','#c5f4ed','#eddcff']

const questionJP=[
  '公開情報の確認だけをお願いします。アドレスや秘密鍵を求めたり、ウォレットの接続、インストール、署名、取引の送信をしたりしないでください。',
  'BNB Chain の Celery Standard について https://app.celery.trade/api/v1/draw-quote の公開例だけを参照し、ブロック番号を示してください。私の利用資格は不明です。取得できなければ金額を推測しないでください。',
  'カード1枚分で免除される費用と、必要なBNB、事前に用意する額、見積もりどおりなら戻る額を日本語で説明してください。ガス代は別に示し、前払いを二重に加算しないでください。'
].join('\n')

function showQuestion(){
  $('ask').hidden=picked===-1
  text('ask-status','')
  $('ask-text').value=''
  if(picked===-1)return
  const card=name(cards[picked])
  text('ask-title',t('Ask your agent about '+card+' and first draw costs','问问 Agent，'+card+'怎么玩，首抽花多少？',
      card+'と初回費用をAIに聞く'))
  text('ask-copy',t('Copy read-only question','复制只读提问','質問をコピー'))
  const pickedCard=t(
    'I picked '+card+' in free practice. It does not transfer. If I drew one on-chain, how would I build a matching set? The real draw is random and nonrefundable once accepted.',
    '我在免费练习里选了'+card+'，练习卡无法带入正式游戏。如果正式抽到这张，怎么凑成一套？正式抽卡随机，受理后不可退款。',
      '無料練習で'+card+'を選びました。練習カードは本編に移せません。本編でこのカードが出たら、どうやってセットを揃えますか？本編はランダムで、受付後の返金はありません。')
  $('ask-text').value=[pickedCard,locale==='ja'?questionJP:offerQuestion(locale==='zh')].join('\n')
  $('ask-text').scrollTop=0
}

function drawSet(){
  const slots=album(collection,grade)
  const n=slots.filter(Boolean).length
  $('grade').value=String(grade)
  $('grade').disabled=racing
  $('moves').hidden=!racing||!moves
  text('moves',moves?t('Your picks · ','你的选择 · ','選んだカード · ')+moves:'')
  compare()
  text('switch',racing?t('Open random practice packs','自由开包练习','ランダムパックで練習'):t('Try the 14-pack Bronze challenge','挑战 14 包集齐青铜套装','14パックでブロンズを集める'))
  $('switch').href='pack.html?lang='+locale+(racing?'':'&race=14')
  text('count',n+' / 8')
  $('slots').replaceChildren(...slots.map((have,i)=>{
    const slot=document.createElement('div')
    slot.className='slot'+(have?' filled':'')
    if(have){
      const img=new Image()
      img.src=picture(grade,i)
      img.alt=t('Collected ','已收集','入手済み ')
      slot.append(img)
    }else{
      const empty=document.createElement('span')
      empty.className='empty'
      empty.textContent='?'
      slot.append(empty)
    }
    slot.append(p(i))
    return slot
  }))
  const last=$('last-slot')
  last.hidden=n!==7
  if(last.hidden) last.open=false
  else {
    const target=name({quality:grade,position:slots.indexOf(false)})
    const weight=weights[grade]
    const odds=weight/positions.length+'%'
    text('last-label',t('What are the odds of a '+target+'?',target+'的概率是多少？',target+'が出る確率は？'))
    text('last-model',t(
      'One random card using the sample Standard weights gives '+weight+'% ÷ 8 = '+odds+' for this exact card. The 14-pack race uses a fixed deck. Practice cards stay here.',
      '按示例 Standard 权重，随机抽一张，得到这个部位和品质的概率为 '+weight+'% ÷ 8 = '+odds+'。14 包挑战的牌序固定。练习卡不会带入正式游戏。',
      'Standard の例で1枚をランダムに引くと、このカードの確率は '+weight+'% ÷ 8 = '+odds+'。14パックの順番は固定です。練習カードは本編に移せません。'))
    text('last-calc',t('Try '+weight+'% and 1 card in the calculator ↗','去官网试算 '+weight+'% 和 1 张 ↗','計算機で '+weight+'% と1枚を試す ↗'))
  }
  if(racing){
    const gaps=slots.flatMap((filled,i)=>filled?[]:[p(i)])
    text('progress',fastest()?t('Fastest finish! Invite a partner to match your 10 packs.','最快纪录！邀请搭档也用 10 包集齐。','最速クリア！友達も10パックで揃えられる？'):
      n===8?t('Bronze set complete in '+round+' packs! Can a friend beat you?',round+' 包集齐青铜套装！朋友能比你更快吗？',
      round+'パックでブロンズが揃った！友達に挑戦してもらおう。'):
      t('Missing · ','还缺 · ','あと必要なカード · ')+gaps.join(t(', ','、','、')))
    return
  }
  text('progress',n===8?t('Full '+q(grade)+' set in '+round+' packs! Try a second quality.',round+' 包集齐'+q(grade)+'套装！试试其他品质。',
      round+'パックで'+q(grade)+'が揃った！ほかのレア度にも挑戦しよう。'):
    t('Fill all eight '+q(grade)+' spaces. Duplicates count once. Reloading clears your sets.',
    '集齐'+q(grade)+'的八个部位。重复卡只计一次，刷新页面会清空图鉴。',
      q(grade)+'の全8種を集めよう。重複は1枚として数えます。再読み込みで図鑑はリセットされます。'))
}

function render(){
  const linkedLocale=locale==='ja'?'en':locale
  document.documentElement.lang=t('en','zh-CN','ja')
  document.title=racing?t('Celery Leaf Lab · Bronze in 14 packs','Celery Leaf Lab · 14 包集齐青铜套装','Celery Leaf Lab · 14パックで全8種'):
    t('Celery Leaf Lab · 14-pack pixel card challenge','Celery Leaf Lab · 14 包挑战和自由开包','Celery Leaf Lab · 14パックとランダムパック')
  text('firstPack',t('First pack (JSON)','只看第一包 (JSON)','最初のパックだけ (JSON)'))
  text('fullDeck',t('Spoiler · All 14 packs (JSON)','剧透 · 全部 14 包 (JSON)','ネタバレ · 全14パック (JSON)'))
  text('mode',t('FREE PRACTICE','免费练习','無料練習'))
  $('language').value=locale
  $('language').setAttribute('aria-label',t('Language','语言','言語'))
  $('manual').setAttribute('aria-label',t('Share text','分享文字','シェア用テキスト'))
  drawMode()
  text('label','LEAF LAB')
  // Show the fixed 7/8 target only before the first random pack. A shared
  // hand or an in-progress run should keep its pack number and choices.
  const intro=!racing&&!round
  $('round').hidden=intro
  $('challenge').hidden=!intro
  if(intro){
    $('challenge').href='pack.html?race=14&lang='+locale+'#picks=AAAAAABBACAAAA'
    text('challenge',t('14 packs · Beat 7/8 →','14 包挑战 · 超过 7/8 →','14パックで7/8を超えよう →'))
  }
  text('round',t('PACK ','第 ','パック ')+round+t('',' 包',''))
  text('title',t('Open three. Keep one.','翻开三张，留一张','3枚から1枚を選ぼう'))
  text('rule',t('Take one per pack. Finish any one quality in the fewest packs. Future hands are random. No wallet or prize.','每包选一张，用尽量少的包集齐同品质八个部位。后续包随机，无需钱包，没有奖励。',
      '毎回1枚選び、少ないパックで同じレア度の8種を集めよう。次のパックはランダム。ウォレット不要、賞品なし。'))
  text('open',round?t('Next pack','下一包','次のパック'):t('Open practice pack','免费开练习包','練習パックを開ける'))
  $('open').disabled=false
  $('open').hidden=!!round&&picked===-1
  $('share').hidden=!round
  text('share',t('Copy challenge','复制挑战给朋友','挑戦リンクをコピー'))
  if(racing){
    text('title',t('Bronze in 14 packs','14 包集齐青铜套装','14パックで全8種'))
    text('round',t('PACK ','第 ','パック ')+round+' / 14')
    text('rule',t('Pick one per fixed pack. Collect 8 different Bronze pieces. More pieces win. Fewer packs break ties.',
      '固定牌序，每包选一张，集齐 8 个不同的青铜部位。先比部位数，再比谁用的包少。无需钱包，没有奖励。',
      '固定の各パックから1枚。ブロンズ全8種のうち集めた種類数、次にパックの少なさで比べます。ウォレット不要、賞品なし。'))
    if(done())text('open',t('Replay','再来一局','もう一度'))
    text('share',done()?t('Share run','分享这局','結果をシェア'):t('Invite a friend','邀请朋友','友達を招待'))
  }
  matchLabels()
  $('manual').hidden=true
  text('note','')
  text('album',t('Your set','图鉴','図鑑'))
  $('grade').replaceChildren(...qualities.map((_,i)=>new Option(q(i),String(i))))
  text('live',t('Draw on BNB Chain','在 BNB Chain 正式抽卡','BNB Chain の本編'))
  text('cost',t('The live game assigns one random card per draw. The first eligible Standard request waives one card price. In a batch, pay for the rest. A draw uses a slot or credit. Keeper prepayment and network gas still cost BNB. Accepted draws are nonrefundable.',
    '正式游戏每抽随机获得一张卡，无法三选一。符合条件的首次 Standard 抽卡免一张卡价。一次抽多张，其余照价。消耗一次额度或额外次数。仍需用 BNB 预付 Keeper 费用并支付网络 Gas。请求受理后不可退款。',
      '本編では1回につきランダムに1枚が出ます。条件を満たすと初回のStandard抽選で1枚分が無料。まとめて引く場合も無料は1枚分だけです。抽選枠またはクレジットを1回分使い、Keeperへの前払いとネットワークのガス代にはBNBが必要です。受付後の返金はできません。'))
  $('fees').hidden=!racing&&picked===-1
  // Keep a single preview link so replay and language changes never duplicate it.
  const finished=done()
  const destination=$(finished?'first-look':'offer-link')
  if($('review').parentElement!==destination)destination.append($('review'))
  $('first-look').hidden=!finished
  $('first-terms').hidden=!finished
  $('open').parentElement.style.removeProperty('padding-top')
  $('game').hash=finished?'lifetime-reward':''
  $('game').setAttribute('aria-describedby',(finished?'first-terms':'cost')+' preview-tip watch')
  text('club',t('Telegram · 18+ · Say “Leaf” to play free ↗','Telegram · 18+ · 回「叶子」免费对局 ↗',
    'Telegram · 18歳以上 · 「葉」と書いて無料対戦 ↗'))
  text('first-terms','18+ · '+t(
    'Practice cards stay here. Live draws are random. The first eligible Standard request waives one card price. In a batch, pay for the rest. Each draw uses a slot or credit plus BNB for Keeper prepayment and gas. No refunds once accepted.',
    '练习卡不带入正式游戏。正式抽卡随机发牌。符合条件的首次 Standard 抽卡免一张卡价。一次抽多张，其余照价。消耗一次额度或额外次数，仍需用 BNB 预付 Keeper 费用并支付 Gas。受理后不可退款。',
    '練習カードは引き継げません。本編はランダム抽選。条件を満たすと初回のStandard抽選で1枚分が無料。まとめて引く場合も無料は1枚分だけです。抽選枠かクレジットを1回分使い、Keeperの前払いとガス代にBNBが必要です。受付後の返金はできません。'))
  text('fees',finished?t('See two actual draw costs ↓','看两笔首抽实付费用 ↓','初回の支払い例を2件見る ↓'):
    t('Live draws are random · BNB costs ↓','正式版随机抽卡 · 查看 BNB 费用 ↓','本編はランダム抽選 · BNB 費用 ↓'))
  text('check',t('Example costs ↗','看示例费用 ↗','費用例（英語）↗'))
  text('quote-how',t("How to use “Check my quote”","如何使用「Check my quote」","「Check my quote」の使い方"))
  text('watch',t("For 1 Standard, “Check my quote” opens the “Watch an address” form. Enter your public address on BSC. Choosing “Watch this address” saves it in your browser and sends it to the RPC provider. No signature needed. Address already active? Under “Lifetime offer”, choose “Review 1 Standard card” if available.","点「Check my quote」会打开「Watch an address」表单。填公开地址，无需签名。点「Watch this address」后，浏览器会保存地址并发给 RPC 服务商查询。已选地址？在「Lifetime offer」里点「Review 1 Standard card」。","「Check my quote」で「Watch an address」を開き、公開アドレスを入力します。「Watch this address」を押すと、ブラウザに保存され、RPC サービスに送信されます。署名は不要です。アドレスを設定済みなら「Lifetime offer」の「Review 1 Standard card」から確認できます。"))
  $('check').href='offer.html?lang='+linkedLocale
  text('game',finished?t('Preview first draw costs ↗','去官网看首抽费用 ↗','公式サイトで初回費用を見る ↗'):
    t('Preview without an address ↗','无需地址，先看费用 ↗','アドレスなしで費用を見る ↗'))
  text('preview-tip',finished?t('Read “Sample costs” at the top. No address needed.',
    '看页面上方的「Sample costs」，无需地址。',
    '「Sample costs」で確認。アドレス不要。'):
    t('See “Sample costs” at the top for the Keeper estimate. Gas is extra. Your eligibility is checked separately.',
    '在「Sample costs」查看 Keeper 费用。Gas 另计。是否免卡价需要单独查询。',
    '「Sample costs」でKeeperの費用を確認。ガス代は別です。カード代の免除条件は別途ご確認ください。'))
  text('guild-link',t('Check your draw on Guild ↗','在 Guild 查看首抽任务 ↗','Guildで初回の結果を確認 ↗'))
  text('guild-note',t('Already have a settled draw? Use the same wallet for 100 Celery XP. Practice and pending draws do not count. Community points have no cash value.',
    '正式抽卡已结算？用同一钱包领取 100 Celery XP。练习和未结算的抽卡不计入。社区积分无现金价值。',
    '本編でカードが確定したら、同じウォレットで100 Celery XPを受け取れます。練習や処理中の抽選は対象外です。ポイントに金銭的価値はありません。'))
  showQuestion()
  text('paid-title',t('Two first draws · actual costs','两笔首抽实付','初回の実費例'))
  text('cases',t('Receipts ↗','查看两笔费用 ↗','取引記録（英語）↗'))
  text('bloom',t('Silver Bloom','白银花朵','シルバーの花'))
  text('leaf',t('Bronze Leaf','青铜叶子','ブロンズの葉'))
  text('paid-note',t('Both paid only Keeper and gas. Your fees may vary.',
    '两笔都免了卡价，实付为 Keeper 和 Gas。费用会变。',
      'どちらもカード代は無料で、支払ったのはKeeper手数料とガス代です。金額は変動します。'))
  $('cases').href='replay.html?lang='+linkedLocale+'#fees'
  $('brand').href='./?lang='+linkedLocale
  text('agent',t('Agent guide ↗','Agent 指南 ↗','AIガイド（英語）↗'))
  text('odds',t('How do practice packs work?','练习包怎么抽？','練習パックの仕組み'))
  text('math',qualities.map((_,i)=>q(i)+' '+weights[i]+'%').join(' · '))
  text('method',t('This practice game uses Standard round 1 quality weights at BSC block 139608474. Each of the three cards is sampled independently in your browser. Each position has a 1 in 8 chance. Shared packs are fixed. Only quality and position are simulated. Nothing carries over to the live game.',
    '练习采用 BSC 区块 139608474 的 Standard 第 1 轮品质权重。三张卡在浏览器内独立抽取，每个部位概率为八分之一。分享链接里的卡组固定。仅模拟品质和部位，无法带入正式游戏。',
      'BSCのブロック139608474時点のStandard第1ラウンドの確率で、ブラウザ上で3枚を個別に抽選します。各部位は8分の1。共有パックは固定です。再現するのはレア度と部位だけで、本編には引き継げません。'))
  if(racing){
    text('odds',t('How does this challenge work?','挑战怎么玩？','遊び方'))
    text('math',t('Play up to 14 fixed packs. Finishing by pack 10 is an optional goal. If you miss, keep playing until 8/8 or pack 14.','固定 14 包。10 包集齐是额外目标，没达成就继续，集齐或开完第 14 包结束。',
      '全員同じ14パック。10パック以内の完成は追加目標です。揃うか14パック目まで続けよう。'))
    text('method',t('Only new Bronze positions count toward your set. Try to finish in as few packs as possible. Refresh to start over. No cards transfer to the live game.',
      '只有新的青铜部位可以补齐套装。用尽量少的卡包完成挑战。刷新会重新开始，练习卡无法带入正式游戏。',
      'まだ持っていないブロンズを選ぶと図鑑が埋まります。少ないパックで揃えよう。再読み込みで最初から。本編への引き継ぎはありません。'))
  }
  const hand=$('hand')
  hand.replaceChildren()
  for(let i=0;i<3;i++){
    const c=cards[i]
    const btn=document.createElement('button'),title=document.createElement('span'),img=new Image(),pos=document.createElement('b')
    btn.disabled=!c||picked!==-1
    btn.className='piece'+(!c?' back':picked===-1?'':picked===i?' picked':' muted')
    img.alt=''
    if(c){
      btn.style.setProperty('--hue',colors[c.quality])
      title.textContent=(racing?'ABC'[i]+' · ':'')+q(c.quality)
      img.src=picture(c.quality,c.position)
      pos.textContent=p(c.position)
      btn.setAttribute('aria-label',(racing?'ABC'[i]+' ':'')+name(c))
      btn.addEventListener('click',()=>pick(i))
    }else{
      title.textContent='celery.'
      img.src='leaf.svg'
      pos.textContent='?'
      btn.setAttribute('aria-hidden','true')
    }
    btn.append(title,img,pos)
    hand.append(btn)
  }
  text('tip',!round?t('Which set will you finish first?','你会先集齐哪一套？','どのレア度から揃える？'):
    picked<0?t('Tap the card you want to keep.','点一张你想留下的卡。','残したいカードを選ぼう。'):
    name(cards[picked])+(duplicate?t(' is a duplicate. Try another pack.','已收集过，再开一包吧。','は入手済み。次のパックへ！'):
    t(' added to your set!','已加入图鉴！','を図鑑に追加！')))
  if(racing && picked===-1){
    const same=matchingPicks(cards)
    if(round===1){
      text('tip',t('Silver and Gold add no points.',
        '只有青铜计分。白银和黄金都不加分。','シルバーとゴールドは0点。'))
    }else if(!same.length && !cards.some(c=>c.quality===0)){
      text('tip',t('No Bronze this time. Pick any card to move on.',
        '这包没有青铜，选任意一张继续。','今回はブロンズなし。好きな1枚を選んで進もう。'))
    }else if(same.length){
      const match=cards['ABC'.indexOf(same[0])]
      const card=name(match),bronze=match.quality===0
      text('tip',t(same.join(' & ')+' both give '+card+'. '+(bronze?'Same slot, different replay letters.':'No Bronze here. Pick any card.'),
        same.join(' 和 ')+' 都是'+card+'。'+(bronze?'图鉴中都是同一格。':'没有青铜，任选一张。'),
        same.join('と')+'はどちらも'+card+'。'+(bronze?'図鑑は同じで、記録の文字だけが変わります。':'ブロンズなし。好きな1枚を選ぼう。')))
    }
  }
  const hint=$('lookahead')
  hint.hidden=!racing||picked!==-1||(round!==2&&round!==7)
  if(hint.hidden){
    hint.open=false
    $('spoiler').open=false
  }else{
    text('nudge',t('Get a hint','看提示','手がかり'))
    text('softClue',t('You’ll see Bronze Core only once.','青铜核心只有一张。','ブロンズのコアは一度だけ。'))
    $('spoiler').hidden=round===7&&album(collection,0)[positions.indexOf('Root')]
    if(round===2){
      text('peek',t('Reveal pack 7','查看第 7 包','7パック目を見る'))
      text('clue',t('Pack 7 has Seed, Root and the only Bronze Core. Which card would you save now?',
        '第 7 包有种子、根和唯一的青铜核心。现在你留哪张？',
        '7パック目は種、根、そして一度しか出ないブロンズのコア。今どれを取る？'))
    }else{
      text('peek',t('One more clue','再看一条提示','もう一つの手がかり'))
      text('clue',t('Bronze Root comes back in pack 14.',
        '错过这次的根，就要等到第 14 包。','次に根が出るのは14パック目。'))
    }
  }
  if(racing&&picked!==-1){
    const n=raceScore(moves).filled
    const result=n===8?t('8/8!','8/8！','8/8！'):n+'/8'
    text('tip',finished?result+t(' · Live draw fees ↓',' · 正式抽卡费用 ↓',' · 本編の費用 ↓'):
      cards[picked].quality!==0?t('Kept '+name(cards[picked])+'. Bronze set unchanged.', '留下'+name(cards[picked])+'，青铜进度不变。',
      name(cards[picked])+'を選択。ブロンズの図鑑は変わりません。'):
      duplicate?t('Already collected.','已收集过。','このカードは入手済み。'):t('New Bronze piece!','收集到新青铜部位！','新しいブロンズを入手！'))
  }
  drawSet()
}

function pick(i){
  if(picked!==-1||!cards[i])return
  const handBottom=racing?$('hand').getBoundingClientRect().bottom:0
  picked=i
  if(racing)moves+='ABC'[i]
  grade=racing?0:cards[i].quality
  const next=add(collection,cards[i])
  duplicate=next.size===collection.size
  collection=next
  render()
  if(done()){
    // Keep a second tap on the last card clear of the newly visible actions.
    const gap=handBottom+6-$('open').getBoundingClientRect().top
    if(gap>0)$('open').parentElement.style.paddingTop=Math.ceil(gap)+'px'
  }
  $('open').focus({preventScroll:true})
}
function begin(s){
  cards=decode(s)||[]
  code=cards.length?s:''
  round+=cards.length?1:0
  picked=-1
  render()
}

// The URL fragment stores the pack. A normal anchor would reset the album.
$('fees').onclick=()=>{
  const offer=$('live-offer')
  offer.focus({preventScroll:true})
  offer.scrollIntoView({block:'start'})
}

$('grade').onchange=()=>{grade=Number($('grade').value);drawSet()}
$('ask-copy').onclick=async()=>{
  const field=$('ask-text')
  const prompt=field.value
  if(!prompt)return
  try{
    await navigator.clipboard.writeText(prompt)
    if(prompt===field.value)text('ask-status',t('Copied. Paste it into your chat.','已复制，粘贴给你的 Agent 即可。','コピーしました。AIに貼り付けてください。'))
  }catch{
    if(prompt!==field.value)return
    field.focus()
    field.select()
    text('ask-status',t('Copy the selected question.','请手动复制选中的提问。','選択した質問をコピーしてください。'))
  }
}
// Picking and advancing move focus to the next action. A held Enter
// must not activate that new button until the player presses again.
$('desk').addEventListener('keydown', event=>{
  if(event.repeat && event.key==='Enter' && event.target.matches('#open, #hand button')){
    event.preventDefault()
  }
})
$('open').onclick=()=>{
  if(round&&picked===-1)return
  if(racing){
    if(done()){resetGroup();moves='';collection.clear();round=0}
    begin(race[round])
    $('hand').firstElementChild.focus({preventScroll:true})
    return
  }
  begin(deal())
  history.replaceState(null,'',handURL().slice(handURL().indexOf('?')))
  $('hand').firstElementChild.focus({preventScroll:true})
}
$('language').onchange=()=>{
  locale=$('language').value
  text('ai-status','')
  const groupParam=racing&&opponentGroup&&sharedRace(location.hash)?'&group='+opponentGroup:''
  history.replaceState(null,'','?lang='+locale+(racing?'&race=14':'')+groupParam+location.hash)
  render()
}
let preparingSheet=false
$('share').onclick=async()=>{
  // Only load the poster renderer if the player asks for a completed run.
  // Earlier hands, embedded browsers and offline copies retain text sharing.
  if(done() && typeof HTMLDialogElement!=='undefined' && HTMLDialogElement.prototype.showModal){
    if(preparingSheet)return
    const finished=moves, language=locale, playGroup=group
    preparingSheet=true
    try{
      const {resultCard,shareResult}=await import('./result-card.mjs?v=2')
      if(finished!==moves || language!==locale || !done())return
      if(group!==playGroup)return
      shareResult(resultCard(finished,language,group),language)
      return
    }catch{
      if(finished!==moves || language!==locale || !done())return
    }finally{preparingSheet=false}
  }
  const chosen=picked<0?'':t('I kept '+name(cards[picked])+'. ','我留了'+name(cards[picked])+'。',
      '私が選んだのは'+name(cards[picked])+'。')
  let prompt=t('Celery Leaf Lab · free practice. No wallet or prizes. ','Celery Leaf Lab 免费练习，无需钱包，没有奖励。',
      'Celery Leaf Lab の無料練習。ウォレット不要、賞品なし。')+
    cards.map(name).join(' / ')+t('. ','。','。')+chosen+t('You need eight different positions of one quality. Which one would you keep and why?','目标是集齐同品质的八个部位。你留哪张？为什么？',
      '同じレア度の8種を集めます。どれを選ぶ？理由も聞かせて。')+'\n'+handURL()
  if(racing){
    prompt=done()?invite(moves,locale,group).text:t(
      'Celery Leaf Lab · Can you collect eight Bronze pieces in 14 packs? Free practice. No wallet or prizes.',
      'Celery Leaf Lab · 你能在 14 包内集齐青铜的八个部位吗？免费练习，无需钱包，没有奖励。',
      'Celery Leaf Lab · 14パックでブロンズ全8種を集められる？無料練習。ウォレット不要、賞品なし。')+'\n'+raceURL()
  }
  try{
    await navigator.clipboard.writeText(prompt)
    text('note',racing?t('Challenge copied!','已复制挑战！','挑戦リンクをコピーしました！'):t('Copied! Your friend gets the same three cards.','已复制！朋友会看到同样三张卡。','コピーしました！友達にも同じ3枚が出ます。'))
  }catch{
    $('manual').hidden=false
    $('manual').value=prompt
    $('manual').select()
    text('note',t('Select and copy the challenge above.','请手动复制上面的挑战。','上のテキストを選択してコピーしてください。'))
  }
}
// A visitor may have chosen the first card on the Agent page. Consume
// only a single letter, locally. A reload starts a fresh challenge.
function startWithPick(){
  const match=/^#first=([ABC])$/.exec(location.hash)
  if(!match)return false
  history.replaceState(null,'',location.pathname+location.search)
  setRival(null)
  opponentGroup=null
  if(moves)resetGroup()
  moves=''
  round=0
  collection.clear()
  begin(race[0])
  pick('ABC'.indexOf(match[1]))
  return true
}

if(racing){
  window.addEventListener('hashchange',()=>{
    if(startWithPick())return
    opponentGroup=null
    setRival(sharedRace(location.hash))
    if(new URLSearchParams(location.search).has('group')){
      const u=new URL(location.href)
      u.searchParams.delete('group')
      history.replaceState(null,'',u.pathname+u.search+u.hash)
    }
    compare()
  })
  if(!startWithPick())begin(race[0])
}else{
  window.addEventListener('hashchange',()=>{round=0;collection.clear();begin(location.hash.slice(1))})
  begin(location.hash.slice(1))
}
