// Test the running game (including the real WebGL renderer) in an isolated
// Chromium profile. The production bundle contains none of the probe code.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

const shots=process.env.UI_SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const executablePath=process.env.CHROMIUM_PATH || [chromium.executablePath(),'/usr/bin/chromium','/usr/bin/google-chrome'].find(f=>existsSync(f))
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({executablePath,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  page.setDefaultTimeout(90000)
  const errors=[]
  page.on('pageerror',error=>{ errors.push(error.message);console.error(error.message) })
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const cmd=(name,id)=>page.locator('[data-cmd="'+name+'"]'+(id?'[data-id="'+id+'"]':'')).first().click()
  const mode=async name=>{
    await page.locator('#ui[data-mode="'+name+'"]').waitFor({state:'attached'})
  }
  const check=async name=>{
    const failures=await page.evaluate(async()=>{
      await document.fonts.ready
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      await Promise.all([...document.querySelectorAll('#menu:not([hidden]) img')].map(n=>n.decode()))
      const bad=[]
      const hud=document.querySelector('#hud:not([hidden])')
      const surface=hud||document.querySelector('#menu')
      const all=[...surface.querySelectorAll('button,select,input')]
      if(surface.scrollWidth>surface.clientWidth+2||surface.scrollHeight>surface.clientHeight+2)bad.push('overflow '+[surface.clientWidth,surface.clientHeight,surface.scrollWidth,surface.scrollHeight]+ ' '+[...surface.children].filter(el=>el.offsetLeft+el.offsetWidth>surface.clientWidth+1||el.offsetTop+el.offsetHeight>surface.clientHeight+1).map(el=>el.className))
      for (const el of all) {
        if(!el.offsetWidth || el.disabled || getComputedStyle(el).pointerEvents==='none')continue
        const box=el.getBoundingClientRect()
        const receiver=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)
        if(!el.contains(receiver))bad.push((el.dataset.cmd||el.name||el.dataset.action)+' covered by '+receiver?.className)
        if(box.left<-.5||box.top<-.5||box.right>innerWidth+.5||box.bottom>innerHeight+.5)bad.push(el.dataset.cmd+' outside viewport')
      }
      return bad
    })
    assert.deepEqual(failures,[],name+' '+failures.join(', '))
    if(shots)await page.screenshot({path:join(shots,name+'.png')})
  }
  await page.addInitScript(()=>localStorage.setItem('megane-relay.v1',JSON.stringify({best:{boarscissor:42.27},volume:.52})))
  await page.goto(server.resolvedUrls.local[0])
  await mode('title')
  await page.waitForFunction(()=>window.relayTest.view.metrics.calls>0)
  await check('title')
  await cmd('team');await check('team')
  await cmd('resetTeam')
  for(const id of ['tachi','greatsword','flare'])await cmd('select',id)
  await cmd('swap','0')
  await cmd('commitTeam')
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('megane-relay.v2')))
  assert.deepEqual(saved.team,['greatsword','tachi','flare'])
  await check('quests')
  await cmd('records');await check('records')
  assert.match(await page.locator('.record-grid article p').first().textContent(),/42.27/)
  await cmd('back')
  await cmd('info','boarscissor')
  await check('detail')
  assert.ok(await page.locator('.skill-list section').count()>=10)
  await cmd('back');await cmd('back');await cmd('settings')
  await page.selectOption('select[name=quality]','low')
  await check('settings')
  await cmd('settingsTab','1');await check('settings-fight')
  await cmd('settingsTab','2');await cmd('arrange');await check('arrange')
  const oldButton=await page.locator('#menu [data-action=guard]').boundingBox()
  await page.mouse.move(oldButton.x+15,oldButton.y+15);await page.mouse.down()
  await page.mouse.move(530,520,{steps:5});await page.mouse.up()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('megane-relay.v2')).controls.positions.guard)
  await cmd('resetPad');await cmd('back');await cmd('back')
  await cmd('book')
  await check('heroes')
  await cmd('infoHero','tachi')
  await page.selectOption('select[name=skin]','alt')
  await cmd('back');await cmd('bosses');await check('bosses')
  await cmd('back');await cmd('train');await check('training')
  await page.fill('input[name=points]','260')
  for(const [width,height] of [[568,320],[375,812],[812,375]]){
    await page.setViewportSize({width,height})
    await check('training-'+width)
    await cmd('team');await check('team-'+width)
    await cmd('back')
  }
  console.log('Menu, team order, settings, gallery, mobile and rotated layouts passed')
  const session=await page.context().newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
  await cmd('drillStart');await mode('battle')
  await check('training-battle')
  for(const [width,height] of [[568,320],[375,812],[667,375],[812,375]]){
    await page.setViewportSize({width,height});await check('fight-'+width)
  }
  assert.equal(await page.evaluate(()=>window.relayTest.game.s.points),260)
  const point=async(selector,id)=>{
    const b=await page.locator(selector).boundingBox()
    return {id,x:b.x+b.width*.5,y:b.y+b.height*.5}
  }
  const stick=await point('.stick',1),attack=await point('[data-action=attack]',2)
  const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',[stick])
  stick.y-=42
  await touch('touchMove',[stick])
  await touch('touchStart',[stick,attack])
  await page.waitForFunction(()=>window.relayTest.game.s.p.z<7.4)
  assert.ok(await page.locator('[data-action=attack].held').count())
  await touch('touchEnd',[])
  await page.waitForFunction(()=>!document.querySelector('.held,.steering'))
  await page.waitForFunction(()=>window.relayTest.game.s.p.canSwitch)
  const swap=await point('[data-action=swap2]',3)
  await touch('touchStart',[swap]);await touch('touchEnd',[])
  await page.waitForFunction(()=>window.relayTest.game.s.index===2)
  assert.equal(await page.locator('.cycle b').innerText(),'フレア')
  await page.waitForFunction(()=>!window.relayTest.game.s.switchCd)
  await page.keyboard.press('1')
  await page.waitForFunction(()=>window.relayTest.game.s.index===0)
  await page.keyboard.press('q')
  await page.waitForFunction(()=>!window.relayTest.game.s.lock)
  await page.keyboard.press('Escape');await mode('pause');await check('pause')
  await cmd('resume');await mode('battle')
  await cmd('debug')
  await page.waitForFunction(()=>document.querySelector('.drill pre').textContent.includes('FPS'))
  if(shots)await page.screenshot({path:join(shots,'debug.png')})
  await cmd('terminal')
  await page.waitForFunction(()=>window.relayTest.game.s.terminalCount>0)
  await cmd('debug');await cmd('attack')
  await page.waitForFunction(()=>window.relayTest.game.s.b.attack!=='')
  await page.locator('[data-action=pause]').click()
  await mode('pause');await cmd('train');await cmd('back');await cmd('quests');await check('quests-mobile')
  await cmd('tutorial');await mode('battle');await check('tutorial')
  await page.keyboard.down('j')
  await page.waitForFunction(()=>window.relayTest.game.s.tutorial===2)
  await page.keyboard.up('j')
  await page.waitForFunction(()=>window.relayTest.game.s.p.canSwitch)
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>window.relayTest.game.s.tutorial===3)
  await page.waitForFunction(()=>window.relayTest.game.s.p.canSwitch)
  await page.keyboard.press('2')
  await page.waitForFunction(()=>window.relayTest.game.s.tutorial===4)
  await page.keyboard.press('k')
  await page.waitForFunction(()=>window.relayTest.game.s.tutorial===5)
  await check('enhanced')
  assert.equal(await page.locator('.swap-face.charged').count(),2)
  await page.waitForSelector('.swap-face.charged:not(.cooling):not(.waiting)')
  await page.waitForFunction(()=>window.relayTest.game.s.p.canSwitch&&!window.relayTest.game.s.switchCd)
  await page.keyboard.press('1')
  await page.waitForFunction(()=>window.relayTest.game.s.tutorial===6)
  for(let i=0;i<3;i++)await cmd('nextLesson')
  await page.waitForFunction(()=>window.relayTest.game.s.tutorial===9)
  await check('lesson-complete')
  await cmd('skip');await mode('quests')
  await cmd('tutorial');await mode('battle');await cmd('skip');await mode('quests')
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('megane-relay.v2')).best),{})
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('megane-relay.v1')).best.boarscissor),42.27)
  await cmd('back');await cmd('settings');await check('settings-mobile')
  await cmd('settingsTab','2');await check('settings-buttons')
  await cmd('arrange');await check('arrange')
  const icon=page.locator('#menu [data-action=potion]')
  const at=await icon.boundingBox()
  await page.mouse.move(at.x+at.width/2,at.y+at.height/2)
  await page.mouse.down();await page.mouse.move(240,295,{steps:4});await page.mouse.up()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('megane-relay.v2')).controls.positions.potion)
  await cmd('back')
  await cmd('settingsTab','1');await check('settings-fight-mobile')
  await page.selectOption('select[name=simple]','1')
  await cmd('back');await page.reload();await mode('title');await cmd('train')
  await cmd('drillStart');await mode('battle')
  assert.equal(await page.locator('.swap-face:visible').count(),1)
  for(const index of [1,2,0]){
    await page.waitForFunction(()=>!window.relayTest.game.s.switchCd)
    await page.keyboard.press('1')
    await page.waitForFunction(i=>window.relayTest.game.s.index===i,index)
  }
  await check('simple')
  assert.deepEqual(errors,[])
  console.log('Multitouch movement + attack, keyboard, pause, drill triggers, tutorial skip and save isolation passed')
}finally{
  await browser?.close()
  await server.close()
}
