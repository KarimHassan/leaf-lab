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
function enter(nums){
  source=null
  fields.forEach((f,i)=>f.value=nums[i])
  show()
}
const moves=[0,1,2].map(i=>$('move'+i))
function renderMove(nums){
  $('move').hidden=!pair || !nums || pairScore(nums).remaining!==0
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
  if(!pair || !nums || pairScore(nums).remaining!==0)return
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
  rival=other||leaf
  const limit=rival.reduce((a,b)=>a+b)
  document.documentElement.lang=t('en','zh-CN','pt-BR','id')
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
  $('face').hidden=!!other
  txt('source',other?'Unverified':'Draw snapshot',other?'数值未经验证':'抽卡时的属性',other?'Valores sem verificação':'Atributos originais',other?'Belum diverifikasi':'Atribut awal')
  $('warning').hidden=!location.hash||!!other||!!shared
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
  txt('fees','Eligible wallets get the card price waived once on their first single Standard draw. A draw uses one slot or credit. Keeper prepayment and gas cost BNB. Accepted draws are random and nonrefundable.','符合条件的地址首次单抽 Standard 可免一次卡价。消耗一次额度或额外次数，仍需用 BNB 预付 Keeper 费用并支付网络 Gas。抽卡结果随机，受理后不可退款。','Ao tirar uma única carta Standard pela primeira vez, carteiras elegíveis não pagam o preço da carta. Você usa uma tentativa ou um crédito e precisa de BNB para adiantar a taxa do Keeper e pagar o gas da rede. A carta é aleatória. Após a aceitação do pedido, não há reembolso.','Jika dompetmu memenuhi syarat, biaya kartu bisa dibebaskan sekali saat pertama kali kamu melakukan draw Standard untuk satu kartu. Kamu tetap memakai satu slot atau satu kredit tambahan dan perlu BNB untuk membayar biaya Keeper di muka serta gas jaringan. Hasil draw acak. Setelah permintaan diterima, biaya tidak bisa dikembalikan.')
  txt('preview','Preview without an address ↗','免地址预览费用 ↗','Simular sem endereço (em inglês) ↗','Lihat contoh biaya tanpa alamat dompet (bahasa Inggris) ↗')
  txt('after','Preview a draw · Keeper and gas cost BNB ↗','预览费用 · Keeper 和 Gas 需 BNB ↗','Ver custos · Keeper e gas em BNB ↗','Cek biaya draw · Keeper dan gas dibayar dengan BNB ↗')
  txt('ladder','3v3 preview ↗','3v3 预览 ↗','Prévia 3v3 ↗','Pratinjau mode peringkat 3v3 ↗')
  txt('guild','Already drawn? Check 100 Guild XP · no cash value ↗','已抽过卡？查看 100 点公会经验 · 无现金价值 ↗','Já tirou uma carta? Confira 100 XP no Guild, sem valor em dinheiro ↗','Sudah dapat kartu dari draw? Cek 100 XP di Guild. XP tidak bernilai uang ↗')
  txt('costs','First draw costs ↓','首抽费用 ↓','Custo da 1ª carta ↓','Biaya draw pertama ↓')
  txt('mode',pair?'← One-card challenge':'Two-card challenge →',pair?'← 单卡挑战':'双卡挑战 →',pair?'← Uma carta':'Duas cartas →',pair?'← Satu kartu':'Dua kartu →')
  $('table').classList.toggle('pair',pair)
  for(const id of ['flower','silver','ba','bd','bs'])$(id).hidden=!pair
  for(const [i,id] of ['ba','bd','bs'].entries())$(id).textContent=bloom[i]
  if(pair){
    txt('title','Beat both cards','一组配点，赢两张卡','Vença as duas cartas','Kalahkan kedua kartu')
    document.title=$('title').textContent+' · Celery'
    txt('rival','Bronze Leaf + Silver Bloom','青铜叶子 + 白银花朵','Folha de Bronze + Flor de Prata','Bronze Leaf + Silver Bloom')
    txt('source','Two real draw snapshots','两次实抽的属性快照','Duas cartas reais','Dua kartu asli')
    txt('other','Leaf','叶子','Folha','Leaf')
    txt('silver','Bloom','花朵','Flor','Bloom')
    txt('challenge','Split 1,000 points. Beat each card on speed and one other stat. How much attack can you keep?','分配 1,000 点。对每张卡都要赢速度，再赢攻击或防御。你最多能保留多少攻击？','Com 1.000 pontos, supere cada carta em velocidade e em ataque ou defesa. Quanto ataque dá para manter?','Bagi 1.000 poin. Ungguli tiap kartu dalam kecepatan (SPD) dan juga dalam serangan (ATK) atau pertahanan (DEF). Berapa poin ATK yang bisa kamu pertahankan?')
    txt('gap','vs Leaf','比叶子','vs. Folha','vs Leaf')
    txt('share','Share stats','分享配点','Enviar pontos','Bagikan poin')
    txt('sample','Try a close call','试试差一点的解','Testar exemplo','Coba selisih 1 poin')
    txt('privacy','Share only these three practice stats. Anyone can replay your run. No wallet, prizes or live battles.','分享链接只带本局三项练习数值，所有人都能复盘。练习无需钱包，没有奖励，天梯尚未开放。','O link só inclui os três valores do treino. Qualquer pessoa pode tentar. Não precisa de carteira. Sem prêmios ou batalhas ao vivo.','Tautan hanya memuat tiga angka latihanmu. Siapa pun bisa mencoba lagi dengan angka itu. Latihan gratis tanpa dompet dan tanpa hadiah. Mode peringkat hanya tersedia sebagai pratinjau.')
  }
  txt('again','Challenge Leaf','挑战青铜叶子','Desafiar a Folha','Tantang Leaf')
  txt('cards','Both snapshots','两张实卡回放','Ver cartas em inglês','Lihat kedua kartu (bahasa Inggris)')
  txt('agents','Play in chat · JSON','用 AI 试玩 · JSON','Jogar no chat · JSON','Main di chat · JSON')
  $('url').setAttribute('aria-label',t('Challenge URL','挑战链接','Link do desafio','Tautan tantangan'))
  const q='?lang='+lang
  if($('new-puzzle')){
    $('new-puzzle').href='rematch.html'+q+'#lookup'
    txt('new-puzzle','Card # puzzle','用卡号出题','Usar carta nº','Pakai kartu #')
  }
  if($('rematch')){
    $('rematch').href='rematch.html'+q
    txt('rematch','How few points can you move to beat both cards?','最少挪几点能双胜？','Quantos pontos precisa mover para vencer as duas?','Berapa poin paling sedikit untuk menang atas keduanya?')
  }
  $('cards').href='replay.html?lang='+(lang==='zh'?'zh':'en')
  $('again').href='duel.html'+q
  $('mode').href='duel.html'+q+(pair?'':'&mode=pair')
  origin=shared||rival
  $('sample').hidden=pair && closeCall.every((v,i)=>origin[i]===v)
  if(lastHash!==location.hash)enter(origin)
  else show()
  lastHash=location.hash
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
  if(!yours){
    for(const id of ['oa','od','os']){$(id).textContent='–';$(id).className=''}
    txt('result','Enter whole numbers from 1 to 65535.','请输入 1 到 65535 之间的整数。','Use números inteiros de 1 a 65535.','Masukkan bilangan bulat dari 1 sampai 65535.')
    return
  }
  const {delta,ahead,behind,total}=compare(yours,rival)
  for(const [i,id]of ['oa','od','os'].entries()){
    const d=delta[i]
    $(id).textContent=(d>0?'+':'')+d
    $(id).className=d>0?'win':d<0?'loss':''
  }
  const left=rival.reduce((a,b)=>a+b)-total
  if(pair){
    const {wins,cleared}=pairScore(yours)
    const score=Number(wins[0])+Number(wins[1])
    const msg=left>0?t('Add '+left+' points.','还差 '+left+' 点。','Faltam '+left+' pontos.','Tambah '+left+' poin.'):
      left<0?t('Remove '+(-left)+' points.','多了 '+(-left)+' 点。','Retire '+(-left)+' pontos.','Kurangi '+(-left)+' poin.'):
      cleared&&yours[0]===78?t('Perfect! 78 is the most attack you can keep.','满分！最多可保留 78 点攻击。','Perfeito! 78 é o máximo de ataque possível.','Sempurna! 78 adalah nilai ATK tertinggi yang bisa kamu pertahankan.'):
      cleared?t('Both beaten! '+yours[0]+' attack left. Can a friend do better?','双卡挑战成功！保留了 '+yours[0]+' 攻击。发给朋友比一比？','Vitória dupla com '+yours[0]+' de ataque! Alguém consegue mais?','Kamu mengalahkan kedua kartu dengan '+yours[0]+' ATK! Bisakah temanmu mempertahankan lebih banyak ATK?'):
      yours[2]<=leaf[2]?t('Speed must beat 594.','速度需要超过 594。','A velocidade precisa passar de 594.','SPD harus lebih dari 594.'):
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
  $('after').hidden=!(left===0 && delta[2]>0 && ahead>=2)
  if($('rematch')) $('rematch').hidden=$('after').hidden
}
for(const f of fields)f.oninput=()=>{source=null;show()}
$('sample').onclick=()=>enter(pair?closeCall:bloom)
$('costs').onclick=()=>{ $('live').scrollIntoView(); $('preview').focus({preventScroll:true}) }
$('reset').onclick=()=>enter(origin)
$('share').onclick=async()=>{
  const vals=stats()
  if(!vals)return
  const url='https://celery-web.github.io/leaf-lab/duel.html?lang='+lang+(pair?'&mode=pair#pair=':'#stats=')+vals.join('-')
  $('url').value=url
  $('url').hidden=false
  try{
    await navigator.clipboard.writeText(url)
    if(pair)txt('notice','Link copied. A friend can change your three picks.','链接已复制，朋友可以调整你的三项配点。','Link copiado. Quem receber pode mudar os três valores.','Tautan disalin. Temanmu bisa mengubah ketiga angka ini.')
    else txt('notice','Link copied. Your stats set the new target.','链接已复制，对方将挑战你的配点。','Link copiado. Quem receber vai desafiar você.','Tautan disalin. Atributmu jadi target baru.')
  }catch{
    $('url').select()
    txt('notice','Copy the link above to challenge a friend.','复制上面的链接，邀请朋友挑战。','Copie o link acima para desafiar alguém.','Salin tautan di atas untuk menantang temanmu.')
  }
}
$('url').onclick=()=>$('url').select()
$('lang').onchange=()=>{
  lang=$('lang').value
  history.replaceState(null,'','?lang='+lang+(pair?'&mode=pair':'')+location.hash)
  render()
}
addEventListener('hashchange',render)
render()
