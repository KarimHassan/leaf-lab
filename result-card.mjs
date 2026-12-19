// Only locally finished runs can be shared. Rebuild each Bronze slot from
// the same deck as the replay. Never read the rival's hash or an address.
import {race, decode, positions} from './pack.mjs?v=5'
import {invite} from './race-invite.mjs?v=2'
import {picture} from './pack-art.mjs'
import {encode} from './vendor/uqr.mjs'

export function resultCard(picks, lang='en', group) {
  const share = invite(picks, lang, group)
  const earned = positions.map(() => false)
  for (const [i, letter] of Array.from(picks).entries()) {
    const card = decode(race[i])['ABC'.indexOf(letter)]
    if (card.quality === 0) earned[card.position] = true
  }
  const n = picks.length
  const filled = earned.filter(Boolean).length
  const t = (en,zh,ja) => lang === 'zh' ? zh : lang === 'ja' ? ja : en
  const title = filled === 8
    ? n === 10 ? t('Perfect in 10!', '10 包集齐！', '10パックで全8種！')
               : t('Full set!', '集齐了！', '全8種コンプリート！')
    : filled === 7 ? t('One short!', '只差一张！', 'あと1種！')
                   : t('Your turn!', '轮到你了！', '次はあなたの番！')
  const count = t(n+' packs', n+' 包', n+'パック')
  const parts = t(positions, ['根','茎','叶子','心','种子','花朵','冠','核心'], ['根','茎','葉','ハート','種','花','王冠','コア'])
  const slots = parts.map((label,i) => ({label, filled:earned[i]}))
  const caption = t('Scan to play the same deck', '扫码挑战同一副牌', '同じカードで挑戦')
  const rules = t('Free practice · No wallet or prizes', '免费练习 · 无需钱包，没有奖励', '無料練習 · ウォレット不要、賞品なし')
  const alt = [title, share.label, filled+'/8', count, parts.filter((_,i) => earned[i]).join(' · '), share.target, rules].join(' · ')
  return {...share, title, count, slots, filled, caption, rules, alt}
}

const dark='#12362b', board='#214e3f', cream='#fffef3', lime='#d1fa66', amber='#ffca85'

// Integer module sizes and a four-module quiet zone keep phone scans legible
// after a messaging app downsizes the image. The only payload is invite.url.
function drawCode(ctx,url,x,y) {
  const qr=encode(url,{ecc:'M',border:4})
  const scale=Math.floor(232/qr.size)
  const half=Math.floor(qr.size*scale/2)
  ctx.fillStyle='#fff'
  ctx.fillRect(x-120,y-120,240,240)
  ctx.fillStyle=dark
  qr.data.forEach((row,j)=>row.forEach((on,i)=>{
    if(on) ctx.fillRect(x-half+i*scale,y-half+j*scale,scale,scale)
  }))
}

export async function drawPoster(model, lang) {
  const canvas=document.createElement('canvas')
  canvas.width=1080
  canvas.height=1080
  const ctx=canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const face='Space,'+(lang === 'ja' ? 'SproutJP' : 'Garden')+',system-ui,sans-serif'
  const art=await Promise.all(model.slots.map(async(slot,i)=>{
    if (!slot.filled) return null
    const image=new Image()
    image.src=picture(0,i)
    await image.decode()
    return image
  }))
  await Promise.all([
    document.fonts.load('700 32px '+face, model.alt+model.caption),
    document.fonts.load('28px Pixel', 'LEAF LAB 14')
  ])
  function box(color,x,y,w,h,r=0){
    ctx.fillStyle=color
    ctx.beginPath()
    if (r && ctx.roundRect) ctx.roundRect(x,y,w,h,r)
    else ctx.rect(x,y,w,h)
    ctx.fill()
  }
  function label(content,x,y,size,width,color=cream,align='left',pixel=false) {
    ctx.textAlign=align
    ctx.textBaseline='middle'
    ctx.fillStyle=color
    ctx.font=pixel?size+'px Pixel,monospace':'700 '+size+'px '+face
    ctx.fillText(content,x,y,width)
  }
  box(dark,0,0,1080,1080)
  for (let x=16;x<1080;x+=32) for(let y=16;y<770;y+=32) box('#295440',x,y,3,3)
  label('celery.',56,69,68,245,lime)
  label('LEAF LAB  /  14',1020,69,31,510,amber,'right',true)
  label(model.title,55,184,98,687)
  box(lime,780,119,248,121,27)
  label(model.filled+'/8',904,181,80,219,dark,'center')
  ctx.imageSmoothingEnabled=false
  for (const [i,slot] of model.slots.entries()) {
    const x=52+(i%4)*248,y=277+Math.floor(i/4)*234
    const card=art[i]
    box(card?'#0c211a':'#123327',x,y+6,231,216,20)
    box(card?'#ffcd93':'#54765b',x,y,231,216,20)
    box(card?'#fff0dd':board,x+4,y+4,223,163,16)
    if (card) ctx.drawImage(card,x+36,y+6,160,160)
    else label('?',x+116,y+84,102,155,'#cff0b8','center',true)
    label(slot.label,x+116,y+189,31,210,card?dark:cream,'center')
  }
  box(cream,0,765,1080,315)
  label(model.count+' · '+model.label,54,832,44,666,dark)
  label(model.target,54,902,40,706,dark)
  label(model.rules,54,967,30,690,board)
  label('celery-web.github.io/leaf-lab',54,1022,26,684,board)
  drawCode(ctx,model.url,910,902)
  label(model.caption,910,1042,21,313,dark,'center')
  return canvas
}

// The score sheet opens only after "Share run". The puzzle stays playable
// when canvas export, the Clipboard API or the native share sheet is absent.
export function shareResult(model, lang) {
  const t=(en,zh,ja)=>lang==='ja'?ja:lang==='zh'?zh:en
  const dialog=document.createElement('dialog')
  dialog.className='run-sheet'
  function add(parent,tag,text){
    const node=document.createElement(tag)
    if(text) node.textContent=text
    parent.append(node)
    return node
  }
  const header=add(dialog,'div')
  const title=add(header,'h2',t('Share your run','分享这局','結果をシェア'))
  title.id='run-heading'
  dialog.setAttribute('aria-labelledby',title.id)
  const close=add(header,'button',t('Close','关闭','閉じる'))
  close.onclick=()=>dialog.close()
  const image=add(dialog,'img')
  image.alt=model.alt
  image.hidden=true
  const ops=add(dialog,'div')
  const copy=add(ops,'button',t('Copy challenge','复制挑战','挑戦リンクをコピー'))
  const save=add(ops,'a',t('Save PNG','保存图片','画像を保存'))
  const send=add(ops,'button',t('Share image','分享图片','画像をシェア'))
  send.hidden=save.hidden=true
  const fallback=add(dialog,'textarea')
  fallback.rows=4
  fallback.readOnly=true
  fallback.hidden=true
  fallback.value=model.text
  fallback.setAttribute('aria-label',t('Challenge text','挑战文案','挑戦メッセージ'))
  const note=add(dialog,'p')
  note.setAttribute('role','status')
  const info=add(dialog,'p',t(
    'The link includes your picks. Friends can play the same deck and compare after they finish.',
    '链接里有你的选牌记录。朋友能玩同一副牌，结束后比较选法。',
    'リンクにはあなたの選択が入ります。友達も同じ順番で遊び、最後に選択を比べられます。'))
  info.className='run-info'
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(model.text)
      note.textContent=t('Challenge copied!','已复制挑战！','挑戦リンクをコピーしました！')
    }catch{
      fallback.hidden=false
      fallback.focus()
      fallback.select()
      note.textContent=t('Copy the selected text.','请复制选中的文字。','選択したテキストをコピーしてください。')
    }
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
  close.focus()
  async function render(){
    const canvas=await drawPoster(model,lang)
    if (!dialog.open) return
    const url=canvas.toDataURL('image/png')
    if (!url.startsWith('data:image/png;base64,')) throw new Error('PNG unavailable')
    image.src=url
    image.hidden=false
    const fileName='celery-'+model.filled+'-of-8.png'
    save.href=url
    save.download=fileName
    save.hidden=false
    if (!navigator.canShare || !navigator.share || !canvas.toBlob) return
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if (!blob || !dialog.open) return
    const files=[new File([blob],fileName,{type:'image/png'})]
    const payload={files,title:'Celery Leaf Lab',text:model.text}
    if (!navigator.canShare(payload)) return
    send.onclick=async()=>{
      try{ await navigator.share(payload) }
      catch(error){
        if (error.name!=='AbortError') note.textContent=t('Save the image or copy the challenge.','请保存图片或复制挑战。','画像を保存するか、リンクをコピーしてください。')
      }
    }
    send.hidden=false
  }
  render().catch(()=>{
    if(image.hidden) note.textContent=t('Image unavailable. You can still copy the challenge.','暂时无法生成图片，仍可复制挑战。','画像を作成できませんでした。リンクはコピーできます。')
  })
}
