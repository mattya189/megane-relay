// Software WebGL regression probe. Does not estimate device GPU performance.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
let browser
try {
 await server.listen()
 const executablePath=[process.env.CHROMIUM_PATH,chromium.executablePath(),'/usr/bin/chromium'].find(f=>f&&existsSync(f))
 browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const page=await browser.newPage({viewport:{width:812,height:375},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(90000)
 const errors=[],requests=[],faces=[]
 page.on('request',r=>{if(/\.glb(\?|$)/.test(r.url()))requests.push(r.url())})
 page.on('request',r=>{if(r.url().includes('/thumbs/'))faces.push(r.url())})
 page.on('pageerror',e=>errors.push(e.message))
 const cdp=await page.context().newCDPSession(page)
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.relayTest)
 await page.evaluate(()=>{
  const {ui,view}=window.relayTest
  view.qualityMode('low')
  ui.launch({team:['flare','greatsword','tachi'],monster:'boarscissor',training:true,
   fixedEnemyHp:true,infiniteHp:true,enemyOff:true,seed:8})
 })
 await page.waitForFunction(()=>window.relayTest.game)
 const assetCount=requests.length,portraitCount=faces.length
 const ready=await page.evaluate(()=>{
  const images=[...document.querySelectorAll('#hud .thumb')]
  window.battleImages=images
  return images.length===3&&images.every(i=>i.complete&&i.naturalWidth>0)
 })
 assert.ok(ready,'All portraits must be ready before play')
 // Force a downscale and an upscale while the game is paused, then read pixels
 // synchronously in the same frame. A resize after rendering erases the scene.
 const changes=await page.evaluate(()=>{
  const {game,ui,view}=window.relayTest
  ui.hooks.pause(true)
  view.qualityMode('auto')
  view.draw(0,game.s)
  const gl=view.renderer.getContext()
  const rows=[15,15,15,15,75].map(fps=>{
   const old=gl.drawingBufferWidth
   view.metrics.fps=fps;view.duration=.84
   view.draw(.05,game.s)
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const pixels=new Uint8Array(16*16*4)
   gl.readPixels(w>>1,h>>1,16,16,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   return [old,w,pixels.some((v,i)=>i%4!==3&&v>0)]
  })
  view.qualityMode('low')
  view.draw(0,game.s)
  ui.hooks.pause(false)
  return rows
 })
 console.log('Automatic resolution transitions',changes)
 assert.ok(changes.every(([old,w,drawn])=>drawn&&w!==old),'Every resized frame must contain scene pixels')
 const fps=await page.evaluate(async()=>{
  const {game,ui,view}=window.relayTest
  game.s.p.z=1.25
  const frames=[]
  for(let i=0;i<36;i++){
   const now=await new Promise(resolve=>requestAnimationFrame(resolve))
   if(i>=5)frames.push(now)
   if(i%6===0)game.step({x:0,z:0,look:0,held:[],pressed:[i%12?'attack':'swap2']})
  }
  ui.hooks.pause(true)
  const gl=view.renderer.getContext()
  const renderer=gl.getExtension('WEBGL_debug_renderer_info')
  return {frames:frames.length-1,fps:30000/(frames.at(-1)-frames[0]),
    renderer:renderer?gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL):'WebGL',
    calls:view.metrics.calls,triangles:view.metrics.triangles}
 })
 console.log(fps)
 const swaps=async n=>page.evaluate(n=>{
  const {game:g,ui,view}=window.relayTest,s=g.s
  const start=s.turn
  for(let i=0;i<n;i++){
   for(let j=0;j<110;j++)g.step()
   g.step({x:0,z:0,look:0,held:[],pressed:[s.index===1?'swap2':'swap1']})
   ui.update(s,view.metrics)
   view.draw(1/60,s)
   g.step({x:0,z:0,look:0,held:[],pressed:['attack']})
   for(let j=0;j<12;j++)g.step()
   view.draw(1/60,s)
  }
  return s.turn-start
 },n)
 async function measure(){
  await cdp.send('HeapProfiler.collectGarbage')
  const heap=await cdp.send('Runtime.getHeapUsage')
  const info=await page.evaluate(()=>{
   const {game,view}=window.relayTest
   return {...view.renderer.info.memory,programs:view.renderer.info.programs.length,actors:view.heroes.size+view.extra.size,effects:game.s.effects.length}
  })
  return {...info,heapMiB:+(heap.usedSize/1048576).toFixed(2)}
 }
 assert.equal(await swaps(9),9)
 const before=await measure()
 assert.equal(await swaps(60),60)
 const after=await measure()
 console.log({before,after,requestsAfterReady:requests.length-assetCount,portraitReloads:faces.length-portraitCount})
 assert.equal(faces.length,portraitCount)
 assert.ok(await page.evaluate(()=>window.battleImages.every(i=>i.isConnected&&i.naturalWidth>0)))
 assert.equal(requests.length,assetCount)
 assert.equal(after.actors,before.actors)
 assert.ok(after.heapMiB<before.heapMiB+5)
 assert.ok(after.geometries<=before.geometries+3&&after.textures<=before.textures+3)
 await page.evaluate(()=>{
  const {game:g,view,ui}=window.relayTest,s=g.s
  for(let i=0;i<660;i++)g.step()
  s.p.z=1.25;s.p.x=0
  g.drill('attack','tusk')
  for(let i=0;i<60&&!s.b.parry?.open;i++)g.step()
  if(!s.b.parry?.open)throw Error('Missing parry ring')
  ui.update(s,view.metrics);view.draw(.2,s)
 })
 if(process.env.UI_SHOTS)await page.screenshot({path:process.env.UI_SHOTS+'/ring.png'})
 assert.deepEqual(errors,[])
} finally {await browser?.close();await server.close()}
