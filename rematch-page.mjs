import {bloom,leaf} from './duel.mjs'
import {readStart,score,minimum,shortfall,adjust,sum} from './rematch.mjs'
import {readCard} from './rematch-card.mjs'

const $=id=>document.getElementById(id)
const fields=[0,1,2].map(i=>$('n'+i))
const names=['en','zh','pt','id']
const preferred=(new URLSearchParams(location.search).get('lang')||navigator.language).toLowerCase().split('-')[0]
let lang=names.includes(preferred)?preferred:'en'
$('language').value=lang
const t=(...translations)=>translations[names.indexOf(lang)]
const set=(key,...strings)=>$(key).textContent=t(...strings)

const words={
  free:['Free practice','免费练习','Treino grátis','Latihan gratis'],
  title:['Beat both cards','双卡挑战','Vença as duas cartas','Kalahkan dua kartu'],
  goal:['How few points can you move? Beat each rival on speed and either attack or defense. Ties don’t count.','最少挪几点能双胜？对每张卡都要赢速度，还得赢攻击或防御。平局不算赢。','Quantos pontos você precisa mover? Supere cada rival em velocidade e também em ataque ou defesa. Empate não vale.','Berapa poin paling sedikit yang perlu kamu pindah? Ungguli tiap lawan dalam kecepatan dan serangan atau pertahanan. Seri tidak dihitung.'],
  start:['Start with','起始牌','Comece com','Mulai dari'],
  bloomName:['Bloom #1','花朵 #1','Flor #1','Bunga #1'],leafName:['Leaf #2','叶片 #2','Folha #2','Daun #2'],
  opponent:['Rivals','对手','Rivais','Lawan'],
  atk:['ATK','攻击','ATQ','ATK'],def:['DEF','防御','DEF','DEF'],spd:['SPD','速度','VEL','SPD'],
  you:['You','你','Você','Kamu'],
  hint:['Boost speed','试试提速','Acelerar','Tambah SPD'],reset:['Reset','重置','Reiniciar','Ulangi'],
  send:['Share puzzle','分享题目','Compartilhar','Bagikan soal'],
  manual:['Type a stat or tap + / −. Points shift automatically. Keep all three stats above zero.','输入数字或点加减，另外两项自动调整。每项至少留 1 点。','Digite um valor ou use + / −. Os outros se ajustam. Deixe ao menos 1 ponto em cada.','Ketik angka atau ketuk + / −. Poin lain otomatis berubah. Sisakan minimal 1 di tiap atribut.'],
  play:['Turn your first draw into a puzzle','用首抽卡号给朋友出题','Crie um desafio com sua primeira carta','Buat soal dari draw pertamamu'],
  fees:['The first eligible Standard request waives one card price. In a batch, pay for the rest. You need a slot or credit and BNB for Keeper prepayment and gas. Random and nonrefundable once accepted.','符合条件的首次 Standard 抽卡免一张卡价。一次抽多张，其余照价。仍需一次额度或额外次数，并用 BNB 预付 Keeper 费和支付网络 Gas。结果随机，受理后不退款。','No primeiro sorteio Standard elegível, o preço de uma carta é zero. Se tirar várias, você paga pelas demais. Você precisa de uma tentativa ou crédito e de BNB para o adiantamento ao Keeper e o gás. Resultado aleatório, sem reembolso após aceitação.','Pada draw Standard pertama yang memenuhi syarat, harga satu kartu dibebaskan. Jika mengambil beberapa kartu sekaligus, kartu lainnya tetap berbayar. Tetap perlu satu slot atau kredit dan BNB untuk prabayar Keeper dan gas. Hasil acak, tanpa pengembalian setelah permintaan diterima.'],
  preview:['Preview first draw costs ↗','预览首抽费用 ↗','Ver custos da primeira carta ↗','Cek biaya draw pertama ↗'],
  own:['Make a puzzle from a public card #','用公开卡号出题','Crie um desafio com o nº da carta','Buat soal dari nomor kartu publik'],
  explain:['Read current stats from BNB Chain, including archived cards. This can differ from the draw snapshot. The public RPC receives the card number. Anyone can look it up.','读取 BNB Chain 上的当前属性，包括已回收卡。当前属性可能与抽到时不同。公开节点会收到卡号。谁都能查，不能证明归属。','Leia os atributos atuais na BNB Chain, inclusive de cartas recicladas. Podem diferir dos originais. O RPC público recebe o número da carta. Qualquer pessoa pode consultar.','Baca atribut terbaru dari BNB Chain, termasuk kartu daur ulang. Nilainya mungkin berbeda dari saat draw. RPC publik menerima nomor kartu. Siapa pun dapat mengeceknya.'],
  num:['Card #','卡号','Carta nº','Kartu #'],fetch:['Read stats','读取属性','Consultar','Baca atribut'],
  practice:['Free practice. No wallet, rewards or live battles. Moving points never changes a real card.','免费练习，无需钱包。没有实战或奖励，配点不会改变真卡。','Treino grátis, sem carteira, prêmios ou batalhas ao vivo. Os pontos não alteram cartas reais.','Latihan gratis tanpa dompet, hadiah atau laga langsung. Memindahkan poin tidak mengubah kartu asli.'],
  replay:['See both draws','看两次抽卡记录','Ver os dois sorteios · EN','Lihat dua draw · EN'],
  agent:['Play in chat · JSON','在对话里玩 · JSON','Jogar no chat · EN','Main di chat · EN']
}

let start,source,trial,live,notice,revision=0
function fallBack(){
  const input=readStart(location.hash)
  if(input) choose(input,'shared')
  else if(location.hash==='#leaf') choose(leaf,'leaf')
  else choose(bloom,'bloom')
  $('lookup').open=location.hash==='#lookup'
  updateShare()
}
function choose(values,name,card){
  revision++
  start=values
  source=name
  live=card
  notice=null
  trial=start.slice()
  if(!shortfall(trial) && trial.includes(0)) trial=adjust(trial,0,trial[0],1)
  $('fetch').disabled=false
  $('token').value=card?.id||''
  refresh()
}
function linkHash(){
  if(source==='shared'||source==='read') return '#start='+start.join('-')
  return source==='leaf'?'#leaf':''
}
function preserveUI(hash=location.hash){
  history.replaceState(null,'','?lang='+lang+hash)
}
function refresh(){
  document.documentElement.lang={en:'en',zh:'zh-CN',pt:'pt-BR',id:'id'}[lang]
  for(const [key,translations] of Object.entries(words)) set(key,...translations)
  document.title=$('title').textContent+' · Celery Leaf Lab'
  if($('six')){
    $('six').href='six.html?lang='+(lang==='zh'?'zh':'en')+'#stats='+start.join('-')
    set('six','Score this card','用起手牌比一局','Pontuar carta (EN)','Skor kartu (EN)')
  }
  $('grow').href = 'grow.html?lang='+(lang==='zh'?'zh':'en')
  set('grow','Try T2','试升 T2','T2 em inglês','T2 (EN)')
  $('replay').href='replay.html?lang='+(lang==='zh'?'zh':'en')+(source==='leaf'?'&card=leaf':'')+'#ticket'
  for(const which of ['leaf','bloom']) $(which).setAttribute('aria-pressed',String(source===which))
  const label={
    bloom:t('Silver Bloom #1','白银花朵 #1','Flor de prata #1','Bunga perak #1'),
    leaf:t('Bronze Leaf #2','青铜叶片 #2','Folha de bronze #2','Daun perunggu #2'),
    shared:t('Shared numbers · unverified','分享配点 · 未验证','Números sem verificação','Angka belum diverifikasi'),
    read:'BSC #'+live?.id+' · '+t('Block ','区块 ','Bloco ','Blok ')+live?.block
  }[source]
  $('origin').textContent=label+' · '+start.join(' / ')
  for(let i=0;i<3;i++){
    const name=t(...words[['atk','def','spd'][i]])
    $('sub'+i).setAttribute('aria-label',t('Reduce ','减少','Reduzir ','Kurangi ')+name)
    $('add'+i).setAttribute('aria-label',t('Increase ','增加','Aumentar ','Tambah ')+name)
  }
  lookupMessage()
  render()
}
function render(){
  $('share-box').hidden=true
  const missing=shortfall(start)
  const result=score(start,trial)
  const [leafWin,bloomWin]=result?.wins||[false,false]
  $('bLabel').parentElement.classList.toggle('win',bloomWin)
  $('lLabel').parentElement.classList.toggle('win',leafWin)
  $('bLabel').textContent=bloomWin?'#1 ✓':'#1'
  $('lLabel').textContent=leafWin?'#2 ✓':'#2'
  $('hint').disabled=!!missing||trial[2]>594
  updateShare()
  fields.forEach((field,i)=>{
    field.value=trial[i]
    field.disabled=!!missing
    field.setAttribute('aria-invalid','false')
    $('sub'+i).disabled=!!missing||trial[i]<=Math.max(1,sum(start)-2*65535)
    $('add'+i).disabled=!!missing||trial[i]>=Math.min(65535,sum(start)-2)
    const diff=trial[i]-start[i]
    $('change'+i).textContent=(diff>0?'+':'')+String(diff)
    $('change'+i).className=diff>0?'up':diff<0?'down':''
    $('b'+i).classList.toggle('ahead',trial[i]>bloom[i])
    $('l'+i).classList.toggle('ahead',trial[i]>leaf[i])
  })
  $('score').parentElement.classList.toggle('done',!!result?.optimal)
  if(missing){
    set('score','No winning split','当前点数无解','Sem solução','Poin kurang')
    set('advice','You need '+missing+' more points. Try a sample above.','还差 '+missing+' 点。可以试试上面两张样卡。','Faltam '+missing+' pontos. Tente um exemplo acima.','Kurang '+missing+' poin. Coba contoh di atas.')
    return
  }
  const won=Number(leafWin)+Number(bloomWin)
  const {moved,optimal}=result
  const wins=won+'/2'
  $('score').textContent=wins+t(' wins · ',' 胜 · ',' vitórias · ',' menang · ')+
    t(moved+' moved','挪了 '+moved+' 点',moved+' movidos',moved+' dipindah')
  const extra=moved-minimum(start)
  if(optimal){
    set('advice','Minimum reached! Send a friend the same start, without your answer.','已用最少点数双胜！把起手题分享给朋友，答案会保密。','Mínimo atingido! Compartilhe o início sem revelar sua resposta.','Paling hemat! Kirim soal ini tanpa membocorkan jawaban.')
    if(source==='bloom') set('advice','Perfect! Two splits cost 208. Can you find the other one?','最优！有两种配点都只挪 208 点。还能找到另一种吗？','Perfeito! Há duas soluções com 208. Ache a outra.','Sempurna! Ada dua solusi dengan 208. Temukan yang satu lagi.')
  } else if(won===2) {
    set('advice','Both beaten! Can you move '+extra+' fewer?','双胜！还能再少挪 '+extra+' 点。','Duas vitórias! Dá para mover '+extra+' a menos?','Dua kemenangan! Bisa hemat '+extra+' poin lagi?')
  } else if(trial[2]<=594){
    set('advice','Leaf has 594 speed. Can you get past it?','叶片有 594 点速度。怎样超越它？','A Folha tem 594 de velocidade. Consegue passar?','Kecepatan Daun 594. Bisa lebih cepat?')
  } else{
    set('advice','Speed wins. Now beat Bloom on attack or defense.','速度已赢。再赢花朵的攻击或防御。','Você venceu em velocidade. Supere a Flor no ataque ou na defesa.','Kecepatan unggul. Kalahkan serangan atau pertahanan Bunga.')
  }
}

// A stat edit trades with ATK first, except ATK itself trades with DEF.
function apply(index,next,base=trial){
  const updated=adjust(base,index,next,index===0?1:0)
  if(!updated) return
  trial=updated
  render()
}
let editing
fields.forEach((field,i)=>{
  $('sub'+i).onclick=()=>apply(i,trial[i]-1)
  $('add'+i).onclick=()=>apply(i,trial[i]+1)
  field.onfocus=()=>{editing=trial;field.select()}
  field.oninput=()=>{
    const value=Number(field.value)
    if(!/^[1-9][0-9]{0,4}$/.test(field.value) || value>Math.min(sum(start)-2,65535) || value<sum(start)-2*65535){
      field.setAttribute('aria-invalid','true')
      $('score').parentElement.classList.remove('done')
      set('score','Check your points','检查配点','Confira os pontos','Cek angkamu')
      const bounds=Math.max(sum(start)-2*65535,1)+' – '+Math.min(sum(start)-2,65535)
      $('advice').textContent=t('Use a whole number from ','整数范围 ','Use um inteiro entre ','Masukkan bilangan bulat ')+bounds
      return
    }
    apply(i,value,editing)
  }
  field.onblur=()=>{
    if(field.getAttribute('aria-invalid')==='true') render()
    editing=null
  }
  field.onkeydown=e=>{if(e.key==='Enter') field.blur()}
})
$('hint').onclick=()=>apply(2,595)
$('reset').onclick=()=>choose(start,source,live)
$('leaf').onclick=()=>{$('lookup').open=false;choose(leaf,'leaf');preserveUI(linkHash())}
$('bloom').onclick=()=>{$('lookup').open=false;choose(bloom,'bloom');preserveUI(linkHash())}
$('language').onchange=()=>{lang=$('language').value;preserveUI();refresh()}
function updateShare(){
  const sample=source==='leaf'||source==='bloom'
  const changedCard=$('token').value.trim()!==(live?.id||'')
  const waiting=$('lookup').open && (notice==='busy'||location.hash==='#lookup'||changedCard)
  $('send').disabled=!!shortfall(start)||waiting
  if(sample) set('send','Share sample','分享样卡','Enviar exemplo','Bagikan contoh')
  else set('send',...words.send)
  if(waiting) $('share-box').hidden=true
}
$('lookup').ontoggle=()=>{
  if(!$('lookup').open){
    // Don't replace the current puzzle if a slow read returns after the player left the form.
    revision++
    notice=null
    $('fetch').disabled=false
    $('token').value=live?.id||''
    if(location.hash==='#lookup') preserveUI(linkHash())
  }
  lookupMessage()
}
$('send').onclick=async()=>{
  const url='https://celery-web.github.io/leaf-lab/rematch.html?lang='+lang+linkHash()
  $('url').value=url
  $('share-box').hidden=false
  set('privacy','Copy the puzzle only. No answer or card ID.','复制题目，不含答案或查询卡号。','Copie o desafio sem resposta ou número consultado.','Salin soal tanpa jawaban atau nomor kartu.')
  try {
    await navigator.clipboard.writeText(url)
    if($('url').value===url) set('privacy','Puzzle copied without your answer or card ID.','已复制题目，不含答案或查询卡号。','Desafio copiado sem resposta ou número consultado.','Soal disalin tanpa jawaban atau nomor kartu.')
  }catch{if(!$('share-box').hidden) $('url').select()}
}
$('url').onclick=()=>$('url').select()
function lookupMessage(){
  const label={
    busy:t('Reading finalized block…','读取最终区块中…','Lendo o bloco finalizado…','Membaca blok final…'),
    id:t('Enter a positive card number.','请输入正整数卡号。','Digite um número positivo.','Masukkan nomor kartu positif.'),
    bad:t('Card unavailable. Check the number or try later. Your puzzle is unchanged.','读不到这张卡。请核对卡号或稍后再试。本局已保留。','Carta indisponível. Confira o número ou tente depois. A partida continua.','Kartu tidak tersedia. Cek nomor atau coba lagi nanti. Soalmu tetap sama.')
  }
  $('response').textContent=label[notice]||''
  updateShare()
}
$('read').onsubmit=async e=>{
  e.preventDefault()
  const request=++revision
  notice='busy'
  lookupMessage()
  $('fetch').disabled=true
  try{
    const card=await readCard($('token').value.trim())
    if(request!==revision) return
    choose(card.stats,'read',card)
    preserveUI(linkHash())
    $('lookup').open=false
    $('origin').scrollIntoView({block:'center'})
  }catch(err){
    if(request!==revision) return
    notice=err.message==='id'?'id':'bad'
    lookupMessage()
  }finally{
    if(request===revision) $('fetch').disabled=false
  }
}
$('token').oninput=()=>{
  revision++
  $('fetch').disabled=false
  notice=null
  lookupMessage()
}
window.addEventListener('hashchange',fallBack)
fallBack()
