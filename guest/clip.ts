import {AutoTokenizer, AutoProcessor, CLIPTextModelWithProjection, CLIPVisionModelWithProjection, RawImage, env} from '@huggingface/transformers'
import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'

env.allowRemoteModels=false
env.allowLocalModels=true
env.localModelPath='/models/'
env.useBrowserCache=false
const wasm=env.backends.onnx.wasm!
wasm.wasmPaths=location.origin+'/'
wasm.numThreads=1

type Cache = Record<string,number[]>
const clip=createSlice({
 name:'clip',initialState:{embeddings:{} as Cache},
 reducers:{remember(state,action:PayloadAction<Cache>){Object.assign(state.embeddings,action.payload)}}
})
export const store=configureStore({reducer:{clip:clip.reducer}})
const options={dtype:'q8',device:'wasm'} as const
const load=()=>Promise.all([
 AutoTokenizer.from_pretrained('clip'),AutoProcessor.from_pretrained('clip'),
 CLIPTextModelWithProjection.from_pretrained('clip',options),
 CLIPVisionModelWithProjection.from_pretrained('clip',options),
])
let models:ReturnType<typeof load>|undefined
export const threshold=0.25
export const topK=3

export async function search(file:File, texts:string[], progress:(s:string)=>void){
 progress('Загрузка CLIP…')
 const [tokenize,process,textModel,visionModel]=await (models??=load().catch(e=>{models=undefined;throw e}))
 const missing=[...new Set(texts)].filter(t=>!store.getState().clip.embeddings[t])
 if(missing.length) progress('Анализ описаний…')
 for(let i=0;i<missing.length;i+=16){
   const batch=missing.slice(i,i+16)
   const {text_embeds}=await textModel(tokenize(batch,{padding:true,truncation:true}))
   const rows:number[][]=text_embeds.normalize(2,-1).tolist()
   store.dispatch(clip.actions.remember(Object.fromEntries(batch.map((t,j)=>[t,rows[j]]))))
 }
 progress('Поиск по фотографии…')
 const image=await RawImage.fromBlob(file)
 const {image_embeds}=await visionModel(await process(image))
 const [v]:number[][]=image_embeds.normalize(2,-1).tolist()
 const cache=store.getState().clip.embeddings
 return new Map(texts.map(t=>[t,cache[t].reduce((sum,x,j)=>sum+x*v[j],0)]))
}
