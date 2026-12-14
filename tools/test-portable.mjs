import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:812,height:375},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(70000)
 const issues=[]
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,280))})
 p.on('pageerror',m=>{issues.push(m.message);console.log(m.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('external '+r.url())})
 const html=pathToFileURL(resolve('portable/Megane-Relay.html'))
 await p.goto(html.href)
 const cmd=async key=>p.locator('[data-cmd="'+key+'"]').first().tap()
 const mode=async name=>p.locator('#ui[data-mode="'+name+'"]').waitFor()
 await mode('title');await p.waitForTimeout(1600)
 if(process.env.UI_SHOTS)await p.screenshot({path:process.env.UI_SHOTS+'/offline-title.jpg'})
 await cmd('quests');await mode('quests')
 await p.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
 assert.equal(await p.locator('.quests img').count(),3)
 for(const id of ['boarscissor','measurpent','bridamander']){
  await p.locator('[data-cmd=deploy][data-id="'+id+'"]').tap()
  await mode('battle')
  await p.locator('[data-action=attack]').tap()
  if(process.env.UI_SHOTS)await p.screenshot({path:process.env.UI_SHOTS+'/offline-'+id+'.jpg'})
  await p.locator('[data-action=pause]').tap()
  await mode('pause');await cmd('quests');await mode('quests')
  console.log('Offline launch and controls:',id)
 }
 assert.deepEqual(issues,[])
}finally{await browser.close()}
