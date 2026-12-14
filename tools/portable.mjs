import { build } from 'vite'
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs'
import { extname } from 'node:path'
const {output}=await build({
 configFile:false,base:'./',publicDir:false,mode:'portable',
 build:{write:false,target:'es2022',modulePreload:false,cssCodeSplit:false,chunkSizeWarningLimit:1600,rollupOptions:{output:{inlineDynamicImports:true}}}
})
const js=output.find(f=>f.type==='chunk').code
let css=output.find(f=>f.fileName.endsWith('.css')).source
const html=readFileSync('index.html','utf8')
const source={}
function pack(path){
 for(const name of readdirSync('public/'+path)){
  const key=path+name,local='public/'+key
  if(statSync(local).isDirectory()){pack(key+'/');continue}
  const type={'.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.webp':'image/webp','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.html':'text/html','.txt':'text/plain'}[extname(name)]||'application/octet-stream'
  let bytes=readFileSync(local)
  if(key==='licenses/credits.html'){
   const expanded=bytes.toString().replace(/href="([a-zA-Z.\/-]+\.txt)"/g,(_,n)=>'href="data:text/plain;charset=utf-8;base64,'+readFileSync('public/licenses/'+n).toString('base64')+'"')
   bytes=Buffer.from(expanded)
  }
  if(type==='font/woff2'){
   css=css.replaceAll('/'+key,'data:font/woff2;base64,'+bytes.toString('base64'))
   continue
  }
  source[key]=[type,bytes.toString('base64')]
 }
}
pack('')
const init=`<script>
(() => {
 const cache = new Map()
 const data = ${JSON.stringify(source)}
 globalThis.relayAsset = key => {
  if(!cache.has(key)){
   if(!data[key])throw Error('Missing bundled asset '+key)
   const [type,encoded]=data[key],chunks=[]
   for(let off=0;off<encoded.length;off+=131072){
    const block=atob(encoded.slice(off,off+131072))
    const out=new Uint8Array(block.length)
    for(let i=0;i<block.length;i++)out[i]=block.charCodeAt(i)
    chunks.push(out)
   }
   cache.set(key,URL.createObjectURL(new Blob(chunks,{type})))
   delete data[key]
  }
  return cache.get(key)
 }
})()
</script>`
const portable=html.replace('</head>',()=>'<style>'+css+'</style></head>').replace(/<script type="module".*?<\/script>/,()=>init+'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
mkdirSync('portable',{recursive:true})
writeFileSync('portable/Megane-Relay.html',portable)
console.log('Megane-Relay.html',Buffer.byteLength(portable),'bytes')
