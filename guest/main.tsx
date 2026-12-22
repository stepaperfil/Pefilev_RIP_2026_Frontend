import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {PriceFilter} from '../src/components/PriceFilter/PriceFilter'
import {defaultHost,get,isLan,list,media,type Detail,type Stage} from './api'
import {StagePagination} from '../src/components/StagePagination/StagePagination'
import './style.css'

const money=(n:number|null)=>n===null?'Цена не указана':n.toLocaleString('ru-RU')+' ₽'
const errorText=(e:unknown)=>e instanceof Error?e.message:String(e)
function App(){
 const [page,setPage]=useState(1)
 const [total,setTotal]=useState(0)
 const [host,setHost]=useState(localStorage.getItem('server')||defaultHost)
 const [address,setAddress]=useState(host)
 const [settings,setSettings]=useState(false)
 const [refresh,setRefresh]=useState(0)
 const [input,setInput]=useState('')
 const [price,setPrice]=useState('')
 const [photo,setPhoto]=useState<File|null>(null)
 const [id,setId]=useState<number>()
 const [stage,setStage]=useState<Detail>()
 const [items,setItems]=useState<Stage[]>([])
 const [error,setError]=useState('')
 const [busy,setBusy]=useState('')
 const [preview,setPreview]=useState('')
 useEffect(()=>{
   if(!photo){setPreview('');return}
   const url=URL.createObjectURL(photo);setPreview(url)
   return ()=>URL.revokeObjectURL(url)
 },[photo])
 useEffect(()=>{
   const change=()=>{setId(Number(location.hash.slice(1))||undefined);window.scrollTo(0,0)}
   change(); window.addEventListener('hashchange',change)
   return ()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{
   const ctrl=new AbortController()
   const signal=ctrl.signal
   const status=(s:string)=>{if(!signal.aborted)setBusy(s)}
   setError('');status('Загрузка…');setStage(undefined)
   async function load(){
     if(id){
       const data=await get<Detail>(host,'/feed?id='+id,signal)
       if(!signal.aborted)setStage(data)
       return
     }
     const result=await list(host,price,signal,page,!!photo)
     let rows=result.data??[]
     if(!photo && page>Math.max(1,Math.ceil(result.total/24))){
       if(!signal.aborted)setPage(Math.max(1,Math.ceil(result.total/24)))
       return
     }
     if(photo&&rows.length){
       const {search,threshold,topK}=await import('./clip')
       const scores=await search(photo,rows.map(r=>r.description_en),status)
       const score=(r:Stage)=>scores.get(r.description_en)??0
       rows=rows.filter(r=>score(r)>=threshold).sort((a,b)=>score(b)-score(a)).slice(0,topK)
     }
     if(!signal.aborted){setTotal(photo?rows.length:result.total);setItems(rows)}
   }
   load().catch(e=>{
     if(!signal.aborted)setError(e instanceof TypeError&&e.message.includes('fetch')?'Не удалось подключиться. Проверьте адрес сервера и сеть.':errorText(e))
   }).finally(()=>status(''))
   return ()=>ctrl.abort()
 },[id,price,refresh,host,photo,page])
 const reset=()=>{setPage(1);setPhoto(null);setInput('');setPrice('')}
 return <main>
  <header><a className="brand" href="#">TCO <span>Tracker</span></a>
  <button className="server" onClick={()=>setSettings(!settings)}><i/>{host}:8083</button></header>
  {settings&&<form className="settings" onSubmit={e=>{e.preventDefault();if(isLan(address)){localStorage.setItem('server',address);setPage(1);setHost(address);setRefresh(r=>r+1);setSettings(false)}}}>
   <label>IPv4 сервера <input value={address} onChange={e=>setAddress(e.target.value.trim())}/></label>
   <button disabled={!isLan(address)}>Подключить</button></form>}
  {id?<a className="back" href="#">← Все этапы</a>:<>
   <h1>Этапы жизненного цикла</h1>
   <div className="toolbar">
    <PriceFilter value={input} onChange={setInput} disabled={!!busy} onSubmit={()=>{setPage(1);setPrice(input);setRefresh(r=>r+1)}}/>
    <label className="upload"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="5" width="20" height="16" rx="4"/><circle cx="12" cy="13" r="4"/><path d="M8 5l2-3h4l2 3"/></svg>Поиск по фото
    <input type="file" disabled={!!busy} accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f){setPage(1);setPhoto(f)}e.target.value=''}}/></label>
    <button className="reload" title="Обновить данные" aria-label="Обновить данные" disabled={!!busy} onClick={()=>setRefresh(r=>r+1)}>↻</button>
   </div>
   {(price||photo)&&<div className="criteria">{preview&&<img src={preview}/>} {photo?.name} {price&&'до '+money(+price)}<button onClick={reset}>Сбросить ×</button></div>}
  </>}
  {busy?<p role="status">{busy}</p>:error?<div role="alert">{error} <button onClick={()=>setRefresh(r=>r+1)}>Повторить</button></div>:id?
   stage&&<article><img onError={e=>{if(!e.currentTarget.src.endsWith("/empty.jpg"))e.currentTarget.src="/empty.jpg"}} src={media(host,stage.image_url)} alt={stage.title}/><div>
    <small>Этап № {stage.stage_position}</small><h1>{stage.title}</h1>
    <p>{stage.description}</p><small>Цена за единицу</small><strong>{money(stage.price_per_unit)}</strong>
   </div></article>:
   <><section><span>{photo?'Похожие этапы':'Каталог'} · {total.toLocaleString("ru-RU")}</span><span>Гостевой доступ</span></section>
   {!photo&&<StagePagination page={page} totalPages={Math.ceil(total/24)} disabled={!!busy} onChange={n=>{setPage(n);window.scrollTo(0,0)}}/>}
   {!items.length?<p>Нет подходящих этапов. Измените цену или выберите другое фото.</p>:
   <div className="grid">{items.map(row=><a className="card" href={'#'+row.id} key={row.id}>
     <img onError={e=>{if(!e.currentTarget.src.endsWith("/empty.jpg"))e.currentTarget.src="/empty.jpg"}} src={media(host,row.image_url)} alt={row.title}/>
     <div><h2>{row.title}</h2><small>Цена за единицу</small><strong>{money(row.price_per_unit)}</strong><span>Подробнее ↗</span></div>
   </a>)}</div>}</>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)

