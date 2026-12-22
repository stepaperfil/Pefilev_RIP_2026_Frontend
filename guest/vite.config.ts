import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {resolve} from 'node:path'
import {copyFileSync,mkdirSync,readdirSync} from 'node:fs'

const assets=resolve('guest/static')
const runtime=resolve('node_modules/onnxruntime-web/dist')
mkdirSync(assets,{recursive:true})
for(const file of readdirSync(runtime)){
  if(/^ort-wasm-simd-threaded(\.jsep)?\.(mjs|wasm)$/.test(file))
    copyFileSync(resolve(runtime,file),resolve(assets,file))
}
export default defineConfig({
  root:'guest',publicDir:assets,plugins:[react()],
  build:{outDir:'../dist-guest',emptyOutDir:true,target:'es2022'},
  server:{host:'127.0.0.1',port:1420,strictPort:true},
  preview:{host:'127.0.0.1',port:1420,strictPort:true},
})
