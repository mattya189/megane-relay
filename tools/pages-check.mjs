import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import assert from 'node:assert/strict'

const home=resolve('dist'), types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.wav':'audio/wav','.mp3':'audio/mpeg','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{
 const {pathname}=new URL(req.url,'http://localhost/')
 const file=resolve(home,pathname.slice('/megane-relay/'.length)||'index.html')
 if(!pathname.startsWith('/megane-relay/')||!file.startsWith(home+sep)){res.writeHead(404).end();return}
 try{
  const data=await readFile(file)
  res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'})
  res.end(data)
 }catch{res.writeHead(404).end()}
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:768,height:390}})
 page.setDefaultTimeout(160000)
 const errors=[],files=[]
 page.on('response',r=>{files.push(r.url());if(r.status()>=400)errors.push(r.url())})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+' '+m.text().slice(0,140))})
 const cmd=async(k,v)=>page.locator('[data-cmd='+k+']'+(v?'[data-id='+v+']':'')).first().click()
 const mode=async name=>page.locator('#ui[data-mode='+name+']').waitFor()
 const start='http://127.0.0.1:'+server.address().port+'/megane-relay/'
 await page.goto(start)
 await mode('title')
 await cmd('team');assert.equal(await page.locator('.hero-pick').count(),8);await cmd('back')
 await cmd('quests');assert.equal(await page.locator('.quest-card').count(),3)
 assert.equal(await page.evaluate(()=>typeof window.relayTest),'undefined')
 for(const [id,list] of [['boarscissor',['greatsword','flare','reaper']],['measurpent',['sniper','tama','mimic']],['bridamander',['prankster','tachi','flare']]]){
  await cmd('team');await cmd('resetTeam')
  for(const key of list)await cmd('select',key)
  await cmd('commitTeam');await cmd('deploy',id);await mode('battle')
  // Fire the retreat from idle. Quick shot has a 450ms recovery and the input buffer is 200ms.
  if(id==='measurpent'){
   await page.keyboard.press('e')
   await page.waitForFunction(()=>document.querySelector('.cycle span b')?.textContent==='玉')
  }
  await page.keyboard.press('j')
  if(id==='boarscissor')assert(!files.some(f=>f.includes('bridamander.glb')||f.includes('measurpent.glb')))
  await page.keyboard.press('Escape');await mode('pause')
  await cmd('quests');console.log('Release under subpath passed',id,list.join('→'))
 }
 await page.goto(start+'?dev=1')
 await cmd('team')
 await cmd('select','dev-sword');await cmd('commitTeam')
 await cmd('next');await cmd('deploy','dev-trial')
 await mode('battle')
 assert.equal(await page.locator('.cycle span b').first().innerText(),'試験隊員')
 await page.keyboard.down('w');await page.keyboard.down('j')
 await mode('result')
 await page.keyboard.up('w');await page.keyboard.up('j')
 assert.equal(await page.locator('.result h2').textContent(),'討伐成功')
 await cmd('retry');await mode('battle');await mode('result')
 assert.equal(await page.locator('.result h2').textContent(),'討伐失敗')
 await cmd('title');await mode('title')
 console.log('Development content selected and defeated. Retry, defeat and exit passed.')
 assert.deepEqual(errors,[])
} finally {await browser.close();server.close()}
