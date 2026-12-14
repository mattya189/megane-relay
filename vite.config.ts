import {defineConfig} from 'vite'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

export default defineConfig({
 base:'./',
 optimizeDeps:{include:['three','three/addons/loaders/GLTFLoader.js','three/addons/utils/SkeletonUtils.js','three/addons/utils/BufferGeometryUtils.js','three/examples/jsm/libs/meshopt_decoder.module.js']},
 plugins:[{
  name:'relay-catalog',
  enforce:'pre',
  load(id){
   if(!id.replaceAll('\\','/').endsWith('/src/registry.ts'))return
   const json=execFileSync(process.execPath,['--import','tsx','--input-type=module','-e',`
    import {characters,monsters,fields,quests,terminals} from './src/registry.ts'
    const index={characters,monsters,fields,quests,terminals}
    process.stdout.write(JSON.stringify(Object.fromEntries(Object.entries(index).map(([key,table])=>[key,Object.values(table)])),(key,v)=>key==='behavior'?undefined:v))
   `],{encoding:'utf8',maxBuffer:128*1024*1024})
   return 'const snapshot='+json+';\n'+readFileSync('src/registry.browser.ts','utf8').replaceAll('RELAY_CATALOG.','snapshot.')
  }
 }],
 build:{target:'es2022',chunkSizeWarningLimit:850,rollupOptions:{output:{manualChunks(id){if(id.includes('/node_modules/three/'))return 'three'}}}}
})
