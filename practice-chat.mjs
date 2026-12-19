// Plain text works in chats that cannot open links. Never interpolate free-form
// fields or the page URL. Only public rival / card numbers belong in the prompt.
import {validBoard,validStatLine} from './hold.mjs?v=2'

const languages=['en','zh','pt','id']
const words={
  prompt:['Copy for chat','复制到聊天','Copiar para o chat','Salin untuk obrolan'],
  show:['See text','查看原文','Ver texto','Lihat teks'],
  hide:['Hide text','收起原文','Ocultar','Tutup'],
  success:['Copied. Paste into a new chat to play.','已复制，粘贴到新对话就能玩。','Copiado. Cole em uma conversa para jogar.','Tersalin. Tempel di obrolan baru untuk bermain.'],
  manual:['Select and copy the text below.','请手动复制下面的文字。','Selecione o texto e copie.','Pilih dan salin teks ini.'],
  intro:[
    'Host a free Celery practice game in English. Play in this chat only. No tools or wallet. Stats in order are attack/defense/speed.',
    '请用中文主持一局免费的 Celery 练习。只在聊天里玩，不调用工具或钱包。数值依次为攻击/防御/速度。',
    'Conduza um treino grátis de Celery em português do Brasil. Jogue só no chat, sem ferramentas ou carteira. Os números indicam ataque/defesa/velocidade.',
    'Pandu latihan Celery gratis dalam bahasa Indonesia. Main di obrolan ini saja, tanpa alat atau dompet. Urutan angka adalah serangan/pertahanan/kecepatan.'
  ],
  opponents:['Rivals','对手','Rivais','Lawan'],
  six:[
    'Show both rivals and just one hand at a time. Wait for my A, B or C before scoring. Compare each stat of my pick with each rival. Each strict win scores 1, ties score 0. Show the six comparisons and my running total. Let me finish all three hands before giving the best picks.',
    '每次只展示两张对手卡和一手牌，等我选 A、B 或 C 后再判分。所选卡的三项属性分别与两位对手比较。每项严格领先得 1 分，打平得 0 分。展示六次比较及累计分。三手都选完再公布最佳选择。',
    'Mostre as duas rivais e uma mão por vez. Espere minha escolha A, B ou C. Compare os três atributos da minha carta com os de cada rival. Cada vitória vale 1 ponto, empate vale 0. Mostre as seis comparações e a soma acumulada. Só revele as melhores escolhas depois das três mãos.',
    'Tampilkan dua lawan dan satu ronde saja tiap giliran. Tunggu saya memilih A, B, atau C. Bandingkan tiap atribut kartu saya dengan kedua lawan. Tiap kemenangan bernilai 1, seri bernilai 0. Tampilkan enam perbandingan dan skor total. Beri tahu pilihan terbaik setelah tiga ronde.'
  ],
  one:[
    'Show my card and both rivals. Let me guess my score out of six first. Compare my three stats with each rival. Each strict win scores 1 and ties score 0. Show all six comparisons after my guess.',
    '列出我的卡和两张对手卡，先等我猜能得几分，满分 6 分。再逐项比较我的三项属性与两位对手，严格领先得 1 分，平局 0 分。猜完再公布六次比较和总分。',
    'Mostre minha carta e as duas rivais. Espere meu palpite de 0 a 6. Compare os três atributos da minha carta com cada rival. Cada vitória vale 1 ponto e cada empate vale 0. Só mostre as seis comparações depois do palpite.',
    'Tampilkan kartu saya dan dua lawan. Tunggu saya menebak skor dari 0 sampai 6. Bandingkan tiap atribut saya dengan kedua lawan. Tiap kemenangan bernilai 1, seri bernilai 0. Tampilkan keenam perbandingan setelah tebakan saya.'
  ],
  card:['My card','我的卡','Minha carta','Kartu saya'],
  hold:[
    'Show both rivals. Ask me to split exactly 1000 points into three positive integers or call it impossible. Maximize my starting attack. Against each rival I must beat speed and either attack or defense. Ties lose. Test before and after every legal move of 1 point between two of MY stats, always starting fresh and keeping each positive. Wait for my try. If it fails, show one reason and offer a retry. Give the best split only if I ask.',
    '展示两张对手卡，让我把 1000 点分成三个正整数，也可以猜无解。目标是保留最高初始攻击。对每位对手都要赢速度，再赢攻击或防御。打平不算赢。初始和每一种合法挪点后都必须赢。每次从我的原始配点重新出发，从我的一项挪 1 点到另一项，均须为正。等我先答，输了只解释一个原因，让我再试。我要求时才给最优解。',
    'Mostre as duas rivais. Peça que eu divida 1000 pontos em três inteiros positivos ou diga que é impossível. Quero o maior ataque inicial. Contra cada rival preciso vencer em velocidade e em ataque ou defesa. Empate não vale. Teste antes e depois de cada transferência válida de 1 ponto entre dois atributos meus, mantendo todos positivos. Recomece da divisão original a cada teste. Espere minha resposta. Se eu perder, mostre uma falha e deixe tentar de novo. Só revele a melhor divisão se eu pedir.',
    'Tampilkan kedua lawan. Minta saya membagi 1000 poin menjadi tiga bilangan bulat positif atau bilang mustahil. Target saya serangan awal tertinggi. Saya harus menang dalam kecepatan serta serangan atau pertahanan melawan masing-masing lawan. Seri tidak menang. Uji sebelum dan sesudah setiap pemindahan 1 poin antaratribut saya. Selalu mulai dari pembagian awal dan jaga semua angka tetap positif. Tunggu jawaban saya. Jika gagal, tunjukkan satu alasan dan beri kesempatan lagi. Beri solusi terbaik hanya jika diminta.'
  ],
  end:[
    'After the game, offer an optional cost check. An eligible first Standard draw waives one card price and requires a slot or credit. Keeper and gas cost BNB. Accepted draws are random and nonrefundable. Show this link only. Do not open it.',
    '结束后可附本人查价入口。首次 Standard 抽卡符合条件时免一张卡价，需要额度或额外次数。Keeper 和 Gas 仍需 BNB，抽卡随机，受理后不可退款。只显示链接，不打开。',
    'No fim, ofereça a consulta de custos. No primeiro sorteio Standard elegível, uma carta tem isenção de preço e é preciso ter uma chance ou crédito. Keeper e gás custam BNB. Sorteios aleatórios, sem reembolso após a aceitação. Só mostre o link, sem abrir.',
    'Setelah selesai, tawarkan cek biaya. Pada undian Standard pertama yang memenuhi syarat, harga satu kartu dibebaskan dan perlu jatah atau kredit. Keeper dan gas tetap memerlukan BNB. Hasil acak, tanpa pengembalian setelah permintaan diterima. Tampilkan tautan saja, jangan buka.'
  ]
}
const label=(lang,key)=>words[key][languages.indexOf(lang)]||words[key][0]
const line=stats=>stats.join('/')
const quote='https://app.celery.trade/draw#lifetime-reward'
export function practiceText(lang,{rivals,hands,card}){
  if(!validBoard(rivals))throw RangeError('invalid rivals')
  const t=k=>label(lang,k)
  const rows=[t('intro'),t('opponents')+' · '+rivals.map(line).join(' | ')]
  if(card){
    if(!validStatLine(card))throw RangeError('invalid card')
    rows.push(t('one'),t('card')+' · '+line(card))
  }else if(hands){
    rows.push(t('six'))
    // These are the fixed dealt hands, never the user's picks or the answer key.
    hands.forEach((hand,i)=>{
      const items=hand.map(({stats},k)=>{
        if(!validStatLine(stats))throw RangeError('invalid hand')
        return 'ABC'[k]+' '+line(stats)
      })
      rows.push((i+1)+'. '+items.join('   '))
    })
  }else rows.push(t('hold'))
  rows.push(t('end'),quote)
  return rows.join('\n')
}

export function updateChat(lang,game){
  const copy=document.getElementById('prompt')
  if(!copy)return
  const see=document.getElementById('showText')
  const area=document.getElementById('fullText')
  const info=document.getElementById('chatStatus')
  const t=k=>label(lang,k)
  const prompt=practiceText(lang,game)
  const toggle=open=>{
    area.hidden=!open
    see.setAttribute('aria-expanded',String(open))
    see.textContent=t(open?'hide':'show')
  }
  toggle(false)
  copy.textContent=t('prompt')
  info.textContent=''
  area.value=prompt
  area.setAttribute('aria-label',t('show'))
  see.onclick=()=>toggle(area.hidden)
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(prompt)
      if(area.value===prompt)info.textContent=t('success')
    }catch{
      if(area.value!==prompt)return
      toggle(true)
      info.textContent=t('manual')
      area.focus()
      area.select()
    }
  }
}
