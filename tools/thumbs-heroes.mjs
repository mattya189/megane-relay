// Regenerate the static roster from the same rigs as combat, without loading
// a roster of animated models on the phone. Run from project root.
// CHROMIUM_PATH=/path/to/chromium node tools/thumbs-heroes.mjs [--check] [id ...]
// Pass --check to exercise standard and alternate poses without writing files.
import {existsSync,readdirSync} from 'node:fs'
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

// eye-level portraits. The anchor is the animated head joint (in metres).
const portrait={
  greatsword: {size:1.53,yaw:.16,roll:-.15,lift:.253,side:.02,pose:'swing',swing:.28},
  flare:      {size:1.24,yaw:.07,roll:-.054,lift:.24,pose:'swing',clip:'Twin',pt:.16},
  reaper:     {size:1.68,yaw:.28,roll:.12,lift:.15,pose:'idle'},
  prankster:  {size:1.69,yaw:-.28,roll:-.13,lift:.31,pose:'charge',clip:'quickDraw',pt:.41,charge:.83},
  sniper:     {size:1.39,yaw:-.62,roll:.10,lift:.22,pose:'charge',clip:'focus',pt:1.1,charge:.90},
  tama:       {size:2.13,yaw:.25,roll:-.14,lift:.05,pose:'idle'},
  mimic:      {size:1.94,yaw:-.16,roll:-.05,lift:.19,pose:'idle'},
  tachi:      {size:1.07,yaw:-.29,roll:-.079,lift:.174,pose:'swing',clip:'Moon',pt:.26},
}
async function render({createHero,THREE},id,shots,check){
  const {default:entry}=await import('/src/characters/'+id+'/index.ts')
  if(entry.dev||entry.hidden)return null
  const opt=entry.thumbnailShot??shots[id]??shots[entry.base]??{pose:'idle'}
  const {Scene,HemisphereLight,DirectionalLight,WebGLRenderer,OrthographicCamera,Vector3}=THREE
  const renderer=new WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  renderer.setSize(1024,1024)
  const scene=new Scene()
  const hemi=new HemisphereLight(0xfff3ec,0x746c9f,1.75)
  const key=new DirectionalLight(0xffe8d7,2.6)
  key.position.set(-3,5,5)
  const rim=new DirectionalLight(0x82faff,4.1)
  rim.position.set(3,1,-3)
  const crown=new DirectionalLight(0xffab77,3.1)
  crown.position.set(-3,2,-4)
  scene.add(hemi,key,rim,crown)
  const unit=await createHero(id,'standard',entry.base)
  scene.add(unit.root)
  unit.root.rotation.y=opt.yaw??0
  for(let i=0;i<15;i++)unit.pose(1/60,{x:0,z:0,yaw:0,phase:0,move:'',...opt},opt.charge??0)
  const pos=unit.root.getObjectByName('RelayPortrait')?.getWorldPosition(new Vector3())??new Vector3(0,1.82,0)
  pos.y-=opt.lift??.3
  pos.x+=opt.side??0
  const s=(opt.size??1.6)*.5
  const camera=new OrthographicCamera(-s,s,s,-s,.1,40)
  camera.position.copy(pos).add(new Vector3(0,.05,8))
  camera.lookAt(pos)
  camera.rotateZ(opt.roll??0)
  renderer.render(scene,camera)
  const url=document.createElement('canvas')
  url.width=url.height=512
  const ctx=url.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(renderer.domElement,0,0,512,512)
  const data=url.toDataURL('image/webp',.94)
  if(check){
    // Catch broken imported joints, NaNs and invisible/empty meshes before saving.
    const pixels=ctx.getImageData(0,0,512,512).data
    let coverage=0
    for(let j=3;j<pixels.length;j+=4)if(pixels[j]>16)coverage++
    if(coverage<2000)throw new Error('Empty portrait: '+id)
    for(const actor of [unit,await createHero(id,'alt',entry.base)]){
      for(const pose of ['idle','run','dodge','guard','hit','drink','charge','swing','terminal','victory','defeat']){
        for(let k=0;k<=12;k++){
          const phase=k/12
          actor.pose(1/30,{pose,phase,x:0,z:0,yaw:0,move:''},phase)
          actor.root.updateMatrixWorld(true)
          actor.root.traverse(o=>{
            if(!o.matrixWorld.elements.every(Number.isFinite))throw new Error(id+': '+pose+' '+o.name)
          })
        }
      }
      if(actor!==unit)actor.dispose()
    }
  }
  unit.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return data
}
const root=process.cwd()
const cacheDir=await mkdtemp(join(tmpdir(),'relay-thumbs-'))
const entry=resolve(root,'src/__relay-portrait.ts')
const server=await createServer({
  root,configFile:false,cacheDir,logLevel:'error',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  optimizeDeps:{include:['three','three/examples/jsm/loaders/GLTFLoader.js','three/examples/jsm/libs/meshopt_decoder.module.js','three/examples/jsm/utils/SkeletonUtils.js']},
  plugins:[{
    name:'portrait-session',
    resolveId(id){if(id==='/src/__relay-portrait.ts'||id===entry)return entry},
    load(id){if(id===entry)return "export * as THREE from 'three'; export {createHero} from './visual/hero.ts'"},
  }],
})
let browser
try {
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  const page=await browser.newPage()
  await page.route('**/__portrait',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Portraits</title>'}))
  const errors=[]
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__portrait')
  await page.evaluate(async()=>{window.__rig=await import('/src/__relay-portrait.ts')})
  const files={}
  const check=process.argv.includes('--check')
  const picked=process.argv.slice(2).filter(x=>x!=='--check')
  const ids=picked.length?picked:readdirSync('src/characters').filter(k=>existsSync('src/characters/'+k+'/index.ts'))
  for(const id of ids){
    if(!/^[a-z0-9_-]+$/.test(id))throw new Error('Invalid character id')
    const url=await page.evaluate(`(${render})(window.__rig, '${id}', ${JSON.stringify(portrait)}, ${check})`)
    if(!url)continue
    if(!url.startsWith('data:image/webp;base64,'))throw new Error('WebP encoding unavailable')
    files[id]=Buffer.from(url.split(',')[1],'base64')
  }
  if(errors.length)throw new Error(errors.join('\n'))
  await mkdir('public/thumbs',{recursive:true})
  for(const [id,bytes] of Object.entries(files)){
    if(!check)await writeFile('public/thumbs/'+id+'.webp',bytes)
    console.log(id,bytes.length)
  }
} finally {
  await browser?.close()
  await server.close()
  await rm(cacheDir,{force:true,recursive:true})
}
