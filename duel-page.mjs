import {boardHash} from './hold.mjs'
import {picture} from './pack-art.mjs'
import {leaf,bloom,readChallenge,readPair,pairScore,parseStats,compare,canBeat,movePoint} from './duel.mjs'
const $=id=>document.getElementById(id)
const fields=['a','d','s'].map($)
const locale=(new URLSearchParams(location.search).get('lang')||navigator.language).split('-')[0].toLowerCase()
let lang=['pt','zh','id'].includes(locale)?locale:'en'
const closeCall=[79,326,595]
let rival, pair, lastHash, origin, source=null
const t=(en,zh,pt,id)=>({en,zh,pt,id})[lang]
const txt=(id,...args)=>$(id).textContent=t(...args)
const stats=()=>parseStats(fields.map(x=>x.value))
let selected=null, revision=0, message=''
const words={
 chooseCard:['Challenge the newest card on BNB Chain','挑战 BNB Chain 新发行的卡','Desafiar a carta mais recente da BNB Chain','Lawan kartu terbaru di BNB Chain'],
 newest:['Play the latest card','读取最新一张','Jogar contra a mais recente','Lawan kartu terbaru'],
 numberLabel:['Card #','卡号','Carta nº','Kartu #'],
 byNumber:['Use number','按卡号读','Usar nº','Pakai nomor'],
 publicRead:['Free public lookup, no wallet. The RPC sees the card number. Read the latest card issued by a draw or upgrade, or pick any card number. Archived cards work too. Stats can change.','免费读取公开属性，免钱包。公共 RPC 会收到卡号。最新卡可能来自抽卡或升级，也可填指定卡号，已回收的卡也能玩。属性可能变化。','Consulta pública grátis, sem carteira. O RPC vê o número. A carta mais recente pode vir de um sorteio ou de uma melhoria. Você pode usar até uma carta arquivada. Os atributos podem mudar.','Cek gratis tanpa dompet. RPC publik menerima nomor kartu. Kartu terbaru bisa berasal dari draw atau upgrade. Kartu arsip juga bisa dipakai. Atribut bisa berubah.'],
 cardTip:['Turn your card into a challenge. Even two Leaves can roll different stats. After a draw, enter the card number above and share a copy. Only the three stats go in the link.','把自己的卡变成一道题。同是叶子，属性也可能不同。抽到后可在上方输入卡号，分享的链接只带三项属性。','Até duas Folhas podem ter atributos diferentes. Após o sorteio, use o número acima e desafie alguém. O link contém só os três atributos.','Dua Leaf bisa punya atribut berbeda. Setelah draw, masukkan nomor kartu di atas dan tantang temanmu. Tautan hanya berisi tiga atribut.'],
 targetLink:['Copy rival','复制对手题目','Copiar rival','Salin lawan']
}
const labels={
 busy:['Reading from BNB Chain…','读取 BNB Chain 中…','Consultando a BNB Chain…','Membaca BNB Chain…'],
 bad:['Couldn’t read that card. Your current hand is unchanged. Try again or pick a sample.','暂时读不到这张卡。本局保留，请重试或用样卡。','Não foi possível ler a carta. Seu jogo foi mantido. Tente outra vez ou use o exemplo.','Kartu tidak terbaca. Permainan tetap sama. Coba lagi atau gunakan contoh.'],
 id:['Use a positive whole card number.','请输入正整数卡号。','Use um número inteiro positivo.','Masukkan bilangan bulat positif.'],
 archived:['Archived','已归档','Arquivada','Arsip'],
 pending:['Pending','处理中','Pendente','Diproses'],
 latest:['Latest as of block','截至区块','Mais recente até o bloco','Terbaru per blok'],
 selected:['Card at','读取区块','Carta no bloco','Kartu di blok'],
 targetCopied:['Rival copied. No card number or answer.','已复制对手属性，不含卡号和答案。','Rival copiado sem número ou resposta.','Lawan disalin tanpa nomor atau jawaban.']
}
const qualities=[
 ['Bronze','Silver','Gold','Platinum','Diamond'],['青铜','白银','黄金','铂金','钻石'],
 ['Bronze','Prata','Ouro','Platina','Diamante'],['Perunggu','Perak','Emas','Platinum','Berlian']
]
const parts=[
 ['Root','Stem','Leaf','Heart','Seed','Bloom','Crown','Core'],['根','茎','叶子','心','种子','花朵','冠','核心'],
 ['Raiz','Caule','Folha','Coração','Semente','Flor','Coroa','Núcleo'],['Akar','Batang','Daun','Hati','Benih','Bunga','Mahkota','Inti']
]
function lookupText(){
  $('cardMessage').textContent=message?t(...labels[message]):''
  $('newest').disabled=$('byNumber').disabled=message==='busy'
}
function drawTarget(){
  for(const [id,value] of Object.entries(words)) txt(id,...value)
  $('board').hidden=pair
  $('targetLink').hidden=pair
  $('cardTip').hidden=pair
  $('openBoard').hidden=!pair
  $('openBoard').href='duel.html?lang='+lang+'#board'
  txt('openBoard','Play the latest card or enter a card number','挑战最新卡或输入卡号','Jogar contra a carta mais recente ou escolher um número','Lawan kartu terbaru atau masukkan nomor kartu')
  $('source').classList.toggle('chain',!!selected)
  $('face').src='leaf.svg'
  lookupText()
  if(!selected)return
  txt('privacy','Copy rival shares the card’s stats. Share my build sends yours. Only the three numbers appear in a challenge. Practice has no prizes or live battles.','复制对手题目会分享卡面属性，分享我的配点则发送你的答案。挑战只带三个数字。练习没有奖品，天梯尚未开放。','Copiar rival envia os atributos da carta. Enviar atributos usa os seus. Só os três números são enviados. Treino sem prêmios ou batalhas ao vivo.','Salin lawan membagikan atribut kartu. Bagikan poinku mengirim poinmu. Hanya tiga angka yang dibagikan. Latihan tanpa hadiah atau pertarungan langsung.')
  const {quality,position,tier,block,id,newest,archived,pending}=selected
  const i=['en','zh','pt','id'].indexOf(lang)
  $('face').src=picture(quality,position)
  $('rival').textContent=qualities[i][quality]+(lang==='zh'?'':' ')+parts[i][position]+' #'+id+' · T'+tier
  const flag=archived?'archived':pending?'pending':''
  $('source').textContent=t(...labels[newest?'latest':'selected'])+' '+block+(newest && lang==='zh'?' 的最新卡':'')+' · BSC'+(flag?' · '+t(...labels[flag]):'')
  $('face').hidden=false
}
function stopRead(){
  revision++
  message=''
  lookupText()
}
async function challengeCard(newest){
  const rev=++revision
  message='busy'
  lookupText()
  try{
    const {readRival,readLatestCard}=await import('./rematch-card.mjs?v=2')
    if(rev!==revision)return
    const candidate=newest?await readLatestCard():await readRival($('number').value.trim())
    if(rev!==revision)return
    selected={...candidate,newest}
    $('number').value=candidate.id
    // This page is not an ownership claim. Keep the number out of URLs and history.
    history.replaceState(null,'','?lang='+lang+'#stats='+candidate.stats.join('-'))
    lastHash=undefined
    message=''
    $('board').open=false
    render()
    $('rival').focus({preventScroll:true})
    $('table').scrollIntoView({block:'nearest'})
  }catch(error){
    if(rev!==revision)return
    message=error.message==='id'?'id':'bad'
    lookupText()
  }
}
$('newest').onclick=()=>challengeCard(true)
$('picker').onsubmit=e=>{e.preventDefault();challengeCard(false)}
$('number').oninput=stopRead
$('board').ontoggle=()=>{if(!$('board').open)stopRead()}

function enter(nums){
  if(message==='busy')stopRead()
  source=null
  fields.forEach((f,i)=>f.value=nums[i])
  show()
}
const moves=[0,1,2].map(i=>$('move'+i))
function renderMove(nums){
  $('move').hidden=!nums || compare(nums,rival).total!==rival.reduce((a,b)=>a+b)
  if($('move').hidden){source=null;return}
  const picking=source===null
  $('step').textContent=picking?t('Move 1 from','减 1 点','Tirar 1 de','Ambil 1 dari'):t('Give 1 to','加 1 点','Dar 1 a','Beri 1 ke')
  for(const [i,button] of moves.entries()){
    const selected=source===i
    button.disabled=picking?nums[i]<=1:!selected && nums[i]>=65535
    button.setAttribute('aria-pressed',String(selected))
    const name=$('stat'+i).textContent
    button.textContent=(selected?'− ':picking?'':'+ ')+name
    button.setAttribute('aria-label',selected?t('Cancel','取消','Cancelar','Batal'):$('step').textContent+' '+name)
  }
}
for(const [i,button] of moves.entries())button.onclick=()=>{
  const nums=stats()
  if(!nums || compare(nums,rival).total!==rival.reduce((a,b)=>a+b))return
  if(message==='busy')stopRead()
  if(source===null || source===i){
    source=source===null?i:null
    renderMove(nums)
    return
  }
  const moved=movePoint(nums,source,i)
  if(moved)enter(moved)
}
function render(){
  const shared=readPair(location.hash)
  const other=readChallenge(location.hash)
  pair=!!shared || (!other && new URLSearchParams(location.search).get('mode')==='pair')
  rival=selected?.stats||other||leaf
  const limit=rival.reduce((a,b)=>a+b)
  document.documentElement.lang=t('en','zh-CN','pt-BR','id')
  txt('club','Telegram · 18+ · Say “Leaf” to play free ↗','Telegram · 18+ · 回「叶子」免费对局 ↗',
    'Telegram · 18+ · Digite “Folha” para jogar grátis ↗','Telegram · 18+ · Ketik “Daun” untuk main gratis ↗')
  $('lang').value=lang
  $('lang').setAttribute('aria-label',t('Language','语言','Idioma','Bahasa'))
  txt('stat0','ATK','攻击','ATQ','ATK')
  txt('stat1','DEF','防御','DEF','DEF')
  txt('stat2','SPD','速度','VEL','SPD')
  txt('intro','Free practice','免费练习','Treino grátis','Latihan gratis')
  txt('title','Can you beat '+rival[2]+' speed?','速度能超过 '+rival[2]+' 吗？','Dá para passar de '+rival[2]+' de velocidade?','Bisa melampaui SPD '+rival[2]+'?')
  document.title=$('title').textContent+' · Celery'
  txt('challenge','Split '+limit+' points. Beat the rival on speed and either attack or defense. Ties earn nothing.','分配 '+limit+' 点。速度要超过对手，攻击或防御再赢一项。平局不算赢。','Distribua '+limit+' pontos. Supere o rival em velocidade e também em ataque ou defesa. Empates não contam.','Bagi '+limit.toLocaleString('id-ID')+' poin. Kalahkan lawan dalam kecepatan (SPD) dan juga dalam serangan (ATK) atau pertahanan (DEF). Seri tidak dihitung.')
  if (!canBeat(rival))txt('challenge','No winning split for this target. Compare the numbers, or challenge Leaf below.','这组数字没有获胜解。可以对比属性，也可以在下方挑战青铜叶子。','Não dá para vencer com esses valores. Compare os atributos ou desafie a Folha abaixo.','Target ini tidak bisa dikalahkan. Bandingkan angkanya atau tantang Leaf di bawah.')
  txt('rival',other?'Shared build':'Bronze Leaf #2',other?'对手配点':'青铜叶子 #2',other?'Desafio compartilhado':'Folha de Bronze nº 2',other?'Atribut yang dibagikan':'Bronze Leaf #2')
  $('face').hidden=!!other && !selected
  txt('source',other?'Unverified':'Draw snapshot',other?'数值未经验证':'抽卡时的属性',other?'Valores sem verificação':'Atributos originais',other?'Belum diverifikasi':'Atribut awal')
  $('warning').hidden=!location.hash||!!other||!!shared||location.hash==='#board'
  txt('warning','Invalid link. Showing Leaf instead.','链接无效，已换成青铜叶子。','Link inválido. Você está contra a Folha de Bronze.','Tautan tidak valid. Lawanmu sekarang Bronze Leaf.')
  for(const [i,id] of ['ra','rd','rs'].entries())$(id).textContent=rival[i]
  txt('you','You','你','Você','Kamu')
  txt('gap','Gap','差值','Dif.','Selisih')
  txt('other','Rival','对手','Rival','Lawan')
  txt('reset','Reset','重置','Reiniciar','Ulangi')
  txt('sample','Try Silver Bloom','用白银花朵试试','Usar Flor de Prata','Coba Silver Bloom')
  txt('share','Share my stats','分享我的配点','Compartilhar','Bagikan atribut')
  txt('privacy','Compare any three displayed stats or make up a build. Silver Bloom uses its draw snapshot. Share only numbers you want others to see. Unverified practice, no wallet, prizes or live battles.','可以填实卡属性，也能自由配点。白银花朵使用抽卡时的数值。分享的三个数字公开可见，未经验证。练习无需钱包，没有奖品，天梯尚未开放。','Use os atributos de uma carta ou invente os seus. Os da Flor de Prata são os originais. Os três números compartilhados são públicos e não verificados. Treino sem carteira, prêmios ou batalhas ao vivo.','Gunakan atribut kartu atau tentukan sendiri nilainya. Atribut Silver Bloom berasal dari hasil draw asli. Tiga angka yang kamu bagikan bisa dilihat siapa saja dan tidak diverifikasi. Latihan gratis tanpa dompet dan tanpa hadiah. Mode peringkat hanya tersedia sebagai pratinjau.')
  txt('live','What will your first card roll?','你的第一张实卡会有多少速度？','Como será sua primeira carta?','Seperti apa kartu pertamamu?')
  txt('fees','The first eligible Standard request waives one card price. In a batch, pay for the rest. A draw uses one slot or credit. Keeper prepayment and gas cost BNB. Accepted draws are random and nonrefundable.','符合条件的首次 Standard 抽卡免一张卡价。一次抽多张，其余照价。消耗一次额度或额外次数，仍需用 BNB 预付 Keeper 费用并支付网络 Gas。抽卡结果随机，受理后不可退款。','Na primeira compra Standard elegível, o preço de uma carta é zero. Se tirar várias, você paga pelas demais. Você usa uma tentativa ou um crédito e precisa de BNB para adiantar a taxa do Keeper e pagar o gas da rede. A carta é aleatória. Após a aceitação do pedido, não há reembolso.','Pada draw Standard pertama yang memenuhi syarat, harga satu kartu dibebaskan. Jika mengambil beberapa kartu sekaligus, kartu lainnya tetap berbayar. Kamu tetap memakai satu slot atau satu kredit tambahan dan perlu BNB untuk membayar biaya Keeper di muka serta gas jaringan. Hasil draw acak. Setelah permintaan diterima, biaya tidak bisa dikembalikan.')
  txt('preview','Preview without an address ↗','免地址预览费用 ↗','Simular sem endereço (em inglês) ↗','Lihat contoh biaya tanpa alamat dompet (bahasa Inggris) ↗')
  txt('after','Draw costs · Keeper + gas in BNB ↗','预览费用 · Keeper 和 Gas 需 BNB ↗','Ver custos · Keeper e gas em BNB ↗','Biaya draw · Keeper + gas dalam BNB ↗')
  txt('ladder','3v3 preview ↗','3v3 预览 ↗','Prévia 3v3 ↗','Pratinjau mode peringkat 3v3 ↗')
  txt('guild','Already drawn? Check 100 Guild XP · no cash value ↗','已抽过卡？查看 100 点公会经验 · 无现金价值 ↗','Já tirou uma carta? Confira 100 XP no Guild, sem valor em dinheiro ↗','Sudah dapat kartu dari draw? Cek 100 XP di Guild. XP tidak bernilai uang ↗')
  txt('costs','First draw costs ↓','首抽费用 ↓','Custo da 1ª carta ↓','Biaya draw pertama ↓')
  txt('mode',pair?'← One-card challenge':'Two-card challenge →',pair?'← 单卡挑战':'双卡挑战 →',pair?'← Uma carta':'Duas cartas →',pair?'← Satu kartu':'Dua kartu →')
  $('table').classList.toggle('pair',pair)
  for(const id of ['flower','silver','ba','bd','bs','gapBloom','fa','fd','fs'])$(id).hidden=!pair
  for(const [i,id] of ['ba','bd','bs'].entries())$(id).textContent=bloom[i]
  if(pair){
    txt('title','Beat both cards','一组配点，赢两张卡','Vença as duas cartas','Kalahkan kedua kartu')
    document.title=$('title').textContent+' · Celery'
    txt('rival','Bronze Leaf + Silver Bloom','青铜叶子 + 白银花朵','Folha de Bronze + Flor de Prata','Bronze Leaf + Silver Bloom')
    txt('source','Two real draw snapshots','两次实抽的属性快照','Duas cartas reais','Dua kartu asli')
    txt('other','Leaf','叶子','Folha','Leaf')
    txt('silver','Bloom','花朵','Flor','Bloom')
    txt('challenge','Win speed and one more stat per card. Ties don’t count. How much of your 1,000 can you keep in ATK?','分配 1,000 点。每张都要赢速度，再赢攻击或防御。平局不算赢。最多能留多少攻击？','Vença em VEL e em ATQ ou DEF contra cada carta. Empate não vale. Dos 1.000 pontos, quantos sobram em ATQ?','Menang SPD dan ATK atau DEF tiap kartu. Seri tak dihitung. Dari 1.000 poin, berapa ATK tersisa?')
    txt('gap','vs Leaf','比叶子','vs. Folha','vs Leaf')
    txt('gapBloom','vs Bloom','比花朵','vs. Flor','vs Bloom')
    txt('share','Share stats','分享配点','Enviar pontos','Bagikan poin')
    txt('sample','Try a close call','试试差一点的解','Testar exemplo','Coba selisih 1 poin')
    txt('privacy','Share only these three practice stats. Anyone can replay your run. No wallet, prizes or live battles.','分享链接只带本局三项练习数值，所有人都能复盘。练习无需钱包，没有奖励，天梯尚未开放。','O link só inclui os três valores do treino. Qualquer pessoa pode tentar. Não precisa de carteira. Sem prêmios ou batalhas ao vivo.','Tautan hanya memuat tiga angka latihanmu. Siapa pun bisa mencoba lagi dengan angka itu. Latihan gratis tanpa dompet dan tanpa hadiah. Mode peringkat hanya tersedia sebagai pratinjau.')
  }
  if(!pair && canBeat(rival)){
    txt('challenge','Start tied at '+limit+' points. Move two from one stat. Win speed and one other stat.','双方各 '+limit+' 点。从一项挪出两点，要赢速度，还要赢另一项。','Empate com '+limit+' pontos. Mova dois de um atributo. Vença em velocidade e em mais um atributo.','Seri dengan '+limit+' poin. Pindahkan dua poin dari satu atribut. Menang di SPD dan satu atribut lain.')
    txt('share','Share my build','分享我的配点','Enviar atributos','Bagikan poinku')
  }
  drawTarget()
  txt('again','Challenge Leaf','挑战青铜叶子','Desafiar a Folha','Tantang Leaf')
  txt('cards','Both snapshots','两张实卡回放','Ver cartas em inglês','Lihat kedua kartu (bahasa Inggris)')
  txt('agents','Play in chat · JSON','用 AI 试玩 · JSON','Jogar no chat · JSON','Main di chat · JSON')
  $('url').setAttribute('aria-label',t('Challenge URL','挑战链接','Link do desafio','Tautan tantangan'))
  const q='?lang='+lang
  if($('hold')){
    $('hold').href='hold.html'+q+(pair?boardHash([leaf,bloom]):'')
    txt('hold','Can you hold both wins?','挪一点还能赢吗？','Ainda vence se moverem 1 ponto?','Masih menang jika 1 poin dipindah?')
  }
  if($('six')){
    $('six').href='six.html?lang='+lang
    txt('six','Which card scores four?','哪张卡能拿 4 分？','Qual carta faz 4 pontos?','Kartu mana yang dapat 4 poin?')
  }
  if($('new-puzzle')){
    $('new-puzzle').href='rematch.html'+q+'#lookup'
    txt('new-puzzle','Card # puzzle','用卡号出题','Usar carta nº','Pakai kartu #')
  }
  if($('rematch')){
    $('rematch').href='rematch.html'+q+(pair?'':'#start='+rival.join('-'))
    if(!pair)txt('rematch','Now start with this card. How few points can beat both?','用这张卡起手，最少挪几点能双胜？','Comece com esta carta. Quantos pontos precisa mover para vencer as duas?','Mulai dengan kartu ini. Berapa poin paling sedikit untuk menang atas keduanya?')
    else txt('rematch','How few points can you move to beat both cards?','最少挪几点能双胜？','Quantos pontos precisa mover para vencer as duas?','Berapa poin paling sedikit untuk menang atas keduanya?')
  }
  $('cards').href='replay.html?lang='+(lang==='zh'?'zh':'en')
  $('again').href='duel.html'+q
  $('mode').href='duel.html'+q+(pair?'':'&mode=pair')
  origin=shared||rival
  $('sample').hidden=pair ? closeCall.every((v,i)=>origin[i]===v) : !!selected || !!other
  if(lastHash!==location.hash)enter(origin)
  else show()
  lastHash=location.hash
}
function gaps(ids,delta){
  for(const [i,id] of ids.entries()){
    const d=delta?.[i]
    $(id).textContent=d==null?'–':(d>0?'+':'')+d
    $(id).className=d>0?'win':d<0?'loss':''
  }
}
function show(){
  $('url').hidden=true
  $('notice').textContent=''
  const yours=stats()
  renderMove(yours)
  $('share').disabled=!yours
  $('result').classList.remove('success')
  $('after').hidden=true
  if($('rematch')) $('rematch').hidden=true
  const comparison=yours&&compare(yours,rival)
  gaps(['oa','od','os'],comparison?.delta)
  if(pair)gaps(['fa','fd','fs'],yours&&compare(yours,bloom).delta)
  if(!yours){
    txt('result','Enter whole numbers from 1 to 65535.','请输入 1 到 65535 之间的整数。','Use números inteiros de 1 a 65535.','Masukkan bilangan bulat dari 1 sampai 65535.')
    return
  }
  const {delta,ahead,behind,total}=comparison
  const left=rival.reduce((a,b)=>a+b)-total
  if(pair){
    const {wins,cleared}=pairScore(yours)
    const score=Number(wins[0])+Number(wins[1])
    const msg=left>0?t('Add '+left+' points.','还差 '+left+' 点。','Faltam '+left+' pontos.','Tambah '+left+' poin.'):
      left<0?t('Remove '+(-left)+' points.','多了 '+(-left)+' 点。','Retire '+(-left)+' pontos.','Kurangi '+(-left)+' poin.'):
      cleared&&yours[0]===78?t('Perfect! 78 is the most attack you can keep.','满分！最多可保留 78 点攻击。','Perfeito! 78 é o máximo de ataque possível.','Sempurna! 78 adalah nilai ATK tertinggi yang bisa kamu pertahankan.'):
      cleared?t('Both beaten! '+yours[0]+' attack left. Can a friend do better?','双卡挑战成功！保留了 '+yours[0]+' 攻击。发给朋友比一比？','Vitória dupla com '+yours[0]+' de ataque! Alguém consegue mais?','Kamu mengalahkan kedua kartu dengan '+yours[0]+' ATK! Bisakah temanmu mempertahankan lebih banyak ATK?'):
      yours[2]<=leaf[2]?t('Speed must beat 594.','速度需要超过 594。','A velocidade precisa passar de 594.','SPD harus lebih dari 594.'):
      yours[1]===bloom[1]?t('Tied on DEF with Bloom.','防御和花朵打平了。','Defesa empatada com a Flor.','DEF seri dengan Bloom.'):
      t('Beat Bloom on attack or defense too.','还需要在攻击或防御上赢过花朵。','Supere a Flor também em ataque ou defesa.','Ungguli Bloom juga dalam ATK atau DEF.')
    $('result').classList.toggle('success',cleared)
    $('after').hidden=!cleared
    if($('rematch')) $('rematch').hidden=!cleared
    $('result').textContent=(left===0?score+'/2 · ':'')+msg
    return
  }
  const result=!canBeat(rival)?t('Comparison only.','仅对比。','Só comparação.','Hanya untuk perbandingan.'):left>0?t('Add '+left+' points.','还差 '+left+' 点。','Faltam '+left+' pontos.','Tambah '+left+' poin.'):
    left<0?t('Remove '+(-left)+' points for equal totals.','减去 '+(-left)+' 点才能同分挑战。','Retire '+(-left)+' pontos para igualar o total.','Kurangi '+(-left)+' poin agar totalnya sama.'):
    delta[2]<=0?t('Boost speed to take the lead.','先把速度调到超过对手。','Aumente a velocidade para passar o rival.','Naikkan SPD hingga melampaui lawan.'):
    ahead<2?t('Now beat attack or defense too.','还需赢攻击或防御。','Agora supere também o ataque ou a defesa.','Sekarang, ungguli lawan juga dalam ATK atau DEF.'):t('You won the speed challenge!','挑战成功！','Você venceu o desafio!','Kamu menang!')
  $('result').textContent=t(total+' points · '+ahead+' ahead, '+behind+' behind. ',total+' 点 · 领先 '+ahead+' 项，落后 '+behind+' 项。',total+' pontos · Vence em '+ahead+', perde em '+behind+'. ',total+' poin · Unggul di '+ahead+' atribut, kalah di '+behind+'. ')+result
  const won=left===0 && delta[2]>0 && ahead>=2
  const moved=delta.reduce((n,d)=>n+Math.max(0,d),0)
  if(won){
    const match=moved===2
    $('result').classList.toggle('success',match)
    $('result').textContent=match?t('Two points. Perfect! Send your build for a rematch.','两点取胜！把你的配点发给朋友接招。','Vitória em dois pontos! Envie seus atributos para a revanche.','Menang dengan dua poin! Tantang temanmu dengan atribut ini.'):
      t('Won in '+moved+' points. Can you do it in two?', '挪了 '+moved+' 点，赢了！只挪两点试试？','Você venceu com '+moved+' pontos. Consegue com dois?','Menang dengan '+moved+' poin. Bisa hanya dengan dua?')
  }
  $('after').hidden=!won
  if($('rematch')) $('rematch').hidden=$('after').hidden
}
for(const f of fields)f.oninput=()=>{stopRead();source=null;show()}
$('sample').onclick=()=>enter(pair?closeCall:bloom)
$('costs').onclick=()=>{ $('live').scrollIntoView(); $('preview').focus({preventScroll:true}) }
$('reset').onclick=()=>enter(origin)
async function copy(target){
  if(message==='busy')stopRead()
  const vals=target?rival:stats()
  if(!vals)return
  const url='https://celery-web.github.io/leaf-lab/duel.html?lang='+lang+(pair?'&mode=pair#pair=':'#stats=')+vals.join('-')
  $('url').value=url
  $('url').hidden=false
  try{
    await navigator.clipboard.writeText(url)
    if($('url').hidden || $('url').value!==url)return
    if(target)txt('notice',...labels.targetCopied)
    else if(pair)txt('notice','Link copied. A friend can change your three picks.','链接已复制，朋友可以调整你的三项配点。','Link copiado. Quem receber pode mudar os três valores.','Tautan disalin. Temanmu bisa mengubah ketiga angka ini.')
    else txt('notice','Link copied. Your stats set the new target.','链接已复制，对方将挑战你的配点。','Link copiado. Quem receber vai desafiar você.','Tautan disalin. Atributmu jadi target baru.')
  }catch{
    if($('url').hidden || $('url').value!==url)return
    $('url').select()
    txt('notice','Copy the link above to challenge a friend.','复制上面的链接，邀请朋友挑战。','Copie o link acima para desafiar alguém.','Salin tautan di atas untuk menantang temanmu.')
  }
}
$('share').onclick=()=>copy(false)
$('targetLink').onclick=()=>copy(true)
$('url').onclick=()=>$('url').select()
$('lang').onchange=()=>{
  lang=$('lang').value
  history.replaceState(null,'','?lang='+lang+(pair?'&mode=pair':'')+location.hash)
  render()
}
function openHand(){
  stopRead()
  selected=null
  $('number').value=''
  lastHash=undefined
  $('board').open=location.hash==='#board'
  render()
}
addEventListener('hashchange',openHand)
openHand()
