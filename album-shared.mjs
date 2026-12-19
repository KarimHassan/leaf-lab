import {positions,zh,validate} from './album.mjs'
export const $=id=>document.getElementById(id)
export const say=(id,value)=>{$(id).textContent=value}
const params=new URLSearchParams(location.search)
export let language=(params.get('lang')||navigator.language).toLowerCase().startsWith('zh')?'zh':'en'
export const t=(a,b)=>language==='zh'?b:a
export const title=i=>t(positions[i],zh[i])
export function stamp(seconds){
  const date=new Date((seconds+(language==='zh'?28800:0))*1000)
  const d=date.toISOString()
  return t(d.slice(5,10)+' '+d.slice(11,16)+' UTC',d.slice(5,7)+' 月 '+d.slice(8,10)+' 日 '+d.slice(11,16)+' 北京时间')
}
export function bindLanguage(render){
  const sync=()=>{
    document.documentElement.lang=language==='zh'?'zh-CN':'en'
    $('language').value=language
    $('language').setAttribute('aria-label',t('Language','语言'))
    render()
  }
  $('language').onchange=()=>{
    language=$('language').value
    history.replaceState(null,'',location.pathname+'?lang='+language+location.hash)
    sync()
  }
  sync()
}

export async function snapshot(){
  const r=await fetch('./album-board.json',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error('Snapshot unavailable')
  return validate(await r.json())
}
