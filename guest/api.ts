export type Stage={id:number;title:string;description_en:string;image_url:string;price_per_unit:number|null;likes_count:number}
export type Detail=Stage & {description:string;stage_position:number;video_url:string}
export const defaultHost='192.168.0.198'
export function isLan(host:string){
 const a=host.split('.')
 if(a.length!==4||!a.every(x=>/^(0|[1-9]\d{0,2})$/.test(x)&&Number(x)<=255))return false
 return a[0]==='10'||(a[0]==='192'&&a[1]==='168')||(a[0]==='172'&&+a[1]>=16&&+a[1]<=31)
}
export async function get<T>(host:string,path:string,signal:AbortSignal):Promise<T>{
 if(!isLan(host))throw Error('Введите IPv4 локальной сети')
 const r=await fetch('http://'+host+':8083/api/life_cycle_stages'+path,{signal:AbortSignal.any([signal,AbortSignal.timeout(10000)]),cache:'no-store'})
 if(!r.ok)throw Error('Сервер вернул код '+r.status)
 return r.json()
}
export async function list(host:string,price:string,signal:AbortSignal,page:number,clip:boolean){
 const params=new URLSearchParams({page:String(page),limit:'24'})
 if(price)params.set('max_price_per_unit',price)
 if(clip)params.set('clip','true')
 return get<{data:Stage[];total:number}>(host,'?'+params,signal)
}
export function media(host:string,url:string){
 if(!url)return '/empty.jpg'
 return 'http://'+host+':9000'+new URL(url,'http://'+host).pathname
}
