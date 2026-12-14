import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/core/battle'
import {skillView} from '../src/core/player'
import {emptyInput} from '../src/core/team'
import {characters} from '../src/registry'
import type {Action} from '../src/types'

/** Real fixed-step controller, real inactive boar and the normal relay pipeline.
 * Keep the target alive for complete damage timelines including all post-switch ticks. */
function room(id:string,points=500,distance=3,team=[id,...['greatsword','flare','tachi'].filter(other=>id!==other).slice(0,2)]){
  const g=new Battle({monster:'boarscissor',team,training:true,points,enemyOff:true,fixedEnemyHp:true,seed:6})
  const s=g.s,p=s.p
  p.z=s.b.z+distance
  const tick=(frames=1,key?:Action,held:Action[]=[])=>{
    for(let i=0;i<frames;i++)g.step({...emptyInput(),pressed:key&&i===0?[key]:[],held})
  }
  const hit=(id=g.uid())=>g.hurt({id,damage:40,name:'テスト',origin:s.b})
  const press=(k:Action,n=1)=>tick(n,k)
  const hold=(k:Action,n:number)=>tick(n,k,[k])
  const damage=()=>s.log.filter(e=>e.kind==='damage'&&e.owner===id)
  const total=(name:string)=>damage().filter(e=>e.name===name).reduce((sum,e)=>sum+e.value,0)
  return {g,s,p,tick,press,hold,hit,damage,total}
}
const ids=['greatsword','flare','reaper','sniper','prankster','tama','mimic','tachi']
test('all 8 basic attacks pay once on confirmed damage with their own multiplier',()=>{
  for(const id of ids){
    const {s,press,damage}=room(id,0)
    press('attack',62)
    assert.equal(damage().length,1,id)
    assert.equal(s.points,Math.round(damage()[0].value*characters[id].gain),id)
    assert.equal(s.turn,0)
  }
})
test('all short-range basics and projectiles miss outside their reach',()=>{
  for(const id of ids.filter(k=>k!=='sniper')){
    const {s,press}=room(id,0,19)
    press('attack',120)
    assert.equal(s.points,0,id)
    assert.equal(s.totals[id],0,id)
  }
})
test('greatsword staged payments only at .52 and 1.12 s, then 250/s, no refund on interruption',()=>{
  const {s,tick,hold,hit}=room('greatsword',1000)
  hold('main',32)
  assert.equal(s.points,1000)
  tick(1,undefined,['main'])
  assert.equal(s.points,850)
  tick(35,undefined,['main'])
  assert.equal(s.points,850)
  tick(1,undefined,['main'])
  assert.equal(s.points,697)
  tick(60,undefined,['main'])
  assert.equal(s.points,447)
  hit()
  tick(80)
  assert.equal(s.points,447);assert.equal(s.turn,0);assert.equal(s.totals.greatsword,0)
})
test('greatsword exhausts and releases exactly once at every resource boundary',()=>{
  for(const n of [1,99,100,149,150,151,299,300,301,1000]){
    const {s,hold,tick,damage}=room('greatsword',n)
    if(n<=100)hold('main',1)
    else hold('main',n===1000?240:90)
    tick(70)
    assert.equal(s.turn,0,String(n))
    assert.equal(s.pointsSpent,n<100?0:n)
    assert.equal(s.terminalCount,0)
    assert.equal(damage().filter(e=>e.name.endsWith('溜め斬り')).length,n<100?0:1)
  }
})
test('flare tiers, delayed release and a committed cast survives hitstun',()=>{
  for(const [n,spent,move] of [[249,0,''],[250,250,'フレアⅠ'],[399,399,'フレアⅠ'],[400,400,'フレアⅡ'],[999,400,'フレアⅡ'],[1000,1000,'フレアⅢ']] as const){
    const {s,p,press,hit,tick,total}=room('flare',n)
    press('main')
    assert.equal(s.points,n-spent)
    assert.equal(p.move,move)
    if(n===1000){
      hit();assert.equal(p.hp,90)
      tick(65)
      assert.equal(s.turn,0)
      assert.equal(total(move),0)
    }
    tick(145)
    if(spent)assert.ok(total(move)>0)
    assert.equal(s.terminalCount,0);assert.equal(s.chargeSpent,spent)
  }
})
test('flare follow-up routes and two separate fireballs',()=>{
  for(const [key,clip,hits] of [['main','Quick2',1],['third','Twin',2],['sub','Cross',1]] as const){
    const {p,press,tick,damage}=room('flare')
    press('attack',34)
    press(key)
    assert.equal(p.clip,clip)
    tick(70)
    assert.equal(damage().filter(e=>e.name!=='魔弾').length,hits)
  }
})
test('reaper tap, .3s hold, blood cost / health floor, shadow and linked mark',()=>{
  const {s,p,press,hold,tick,total}=room('reaper',0)
  p.hp=13;press('sub')
  assert.equal(s.points,0)
  p.hp=110;press('sub')
  assert.equal(s.points,150);assert.equal(p.hp,97)
  press('sub');assert.equal(s.points,150)
  hold('attack',22);tick(62)
  assert.ok(total('魂啜り')>0);assert.ok(p.hp>97)
  press('dodge',38);p.z=1
  press('attack',37);assert.ok(total('影刈り')>0)
  press('third',45);assert.ok(total('影縫い')>0)
  assert.ok(s.mark>7);assert.equal(s.pointsSpent,100)
  press('third',40)
  assert.ok(total('刻印回収')>0);assert.equal(s.mark,0)
})
test('reaper spends actual remaining cost, mark persists to next owner',()=>{
  const {s,press,tick,total}=room('reaper',600)
  press('third',40)
  const left=s.points
  press('main',84)
  assert.equal(total('死線断ち'),left)
  assert.equal(s.turn,0);press('swap1');assert.equal(s.turn,1);assert.ok(s.mark>0)
  const inherited=s.terminals[0]
  assert.equal(inherited.spent,left+100)
  tick(18);press('attack',35);tick(4)
  const slash=s.log.find(l=>l.name==='縦斬り'&&l.kind==='damage')!
  assert.equal(s.points,Math.round(slash.value*1.5))
})
test('prankster uses 5 independently traced pellets, plant multiplies one volley only',()=>{
  const {s,press,damage,hold,tick}=room('prankster')
  press('third',30)
  assert.equal(damage().length,5)
  press('sub',40)
  assert.equal(s.pointsSpent,100)
  const before=s.points
  hold('main',59);tick(55)
  const boosted=damage().at(-1)!
  assert.equal(boosted.name,'爆竹大爆発')
  assert.equal(s.points,Math.min(1000,before+Math.min(245,Math.round(boosted.value*1.1*1.8*1.5))))
  press('attack',40)
  assert.equal(damage().at(-1)!.name,'パチンコ')
})
test('sniper maximum charge uses elapsed time, reload and per-character cooldown persist',()=>{
  const {s,hold,tick,press,total}=room('sniper',800,7)
  hold('main',91)
  assert.equal(s.pointsSpent,250)
  tick(90,undefined,['main'])
  assert.equal(s.pointsSpent,500)
  tick(45)
  assert.ok(total('見極めショット')>0)
  assert.equal(skillView(s,'main').name,'再装填')
  press('main',46)
  assert.ok(skillView(s,'main').disabled)
  tick(170)
  assert.equal(skillView(s,'main').disabled,false)
})
test('sniper analysis transfers and planned retreat never arms a terminal',()=>{
  const {s,press,g}=room('sniper',600,3)
  press('third',25);press('sub')
  assert.equal(s.points,850);assert.equal(s.turn,0);press('swap1',16)
  assert.equal(s.turn,1);assert.equal(s.terminalCount,0);assert.ok(s.analysis>7)
  press('attack',40)
  assert.equal(s.points,850+Math.round(s.totals.greatsword*1.5))
  assert.ok(g.player.slots.get('sniper')!.ready.sub-s.time>14)
})
test('sniper low-charge exhaustion completes a shot even on a rolled miss',()=>{
  const {s,p,hold,tick}=room('sniper',250,7)
  hold('main',92)
  assert.equal(p.move,'見極めショット');assert.equal(s.chargeSpent,250);assert.equal(s.points,0)
  tick(45)
  assert.equal(s.turn,0);assert.equal(s.points,0);assert.equal(s.terminalCount,0)
})
test('tama field pays once upfront and excludes poison from gain',()=>{
  const {s,hold,tick,damage,total}=room('tama',500)
  hold('main',45);tick(309)
  const poison=total('劇毒')
  assert.equal(damage().filter(e=>e.name==='劇毒').length,9)
  assert.ok(total('劇毒爆発')>0)
  assert.ok(poison>0);assert.equal(s.pointsSpent,200)
  assert.equal(s.points,300)
})
test('early tama collapse cannot repay or repeat',()=>{
  const {s,hold,tick,press,total}=room('tama',200)
  hold('main',45);tick(65)
  press('third',90)
  assert.ok(total('劇毒大凝縮')>0)
  assert.equal(s.turn,0);assert.equal(s.pointsSpent,200)
  tick(260);assert.equal(total('劇毒爆発'),0)
})
test('mimic just guard and deduplication, guard window and follow-ups',()=>{
  const {s,p,hold,hit,tick,press,total}=room('mimic',0)
  hold('guard',57)
  hit('same');hit('same')
  assert.equal(s.points,60);assert.equal(p.hp,125);assert.equal(p.stamina,90)
  tick();press('third',42)
  assert.ok(total('怨返し')>0)
})
test('mimic cycles green / blue / purple; volley cap, summon costs and no generation',()=>{
  for(const [n,spent] of [[99,0,0],[100,100,1],[199,199,1],[200,200,1],[599,599,1],[600,500,0]]){
    const {s,hold,tick,damage,p}=room('mimic',n)
    p.hp=60;hold('main',82);tick(90)
    assert.equal(s.turn,0,String(n))
    assert.equal(s.pointsSpent,spent);assert.equal(s.pointsGained,0)
    if(n>=100){ assert.ok(p.hp>60);assert.ok(damage().some(e=>e.name==='メガネ様・緑')) }
    if(n>=599){
      assert.ok(damage().some(e=>e.name==='メガネ様・青'))
      assert.ok(damage().some(e=>e.name==='メガネ様・毒'))
    }
  }
})
test('tachi Moon uses 3 hits, correct costs, and counter route',()=>{
  for(const [n,paid] of [[199,0],[200,200],[399,399],[400,200],[1000,200]]){
    const {s,press,damage}=room('tachi',n)
    press('main',72)
    assert.equal(s.pointsSpent,paid)
    assert.equal(damage().filter(e=>e.name==='断月斬').length,paid?3:0)
  }
  const {s,press,hit,total,tick}=room('tachi')
  press('sub',8);hit()
  assert.equal(s.p.hp,130)
  tick(6);press('main',68)
  assert.ok(total('見切り斬り')>0);assert.ok(total('返し断月斬')>0)
})
test('guard, dodge, potion, 200ms input reservation and greatsword counter',()=>{
  const {s,press,tick,hold,hit,p,total}=room('greatsword')
  hold('guard',22);hit();assert.equal(p.hp,120);assert.equal(p.stamina,60)
  tick(22);press('dodge',4);hit();assert.equal(p.hp,120)
  tick(37);p.z=1;press('third',14);hit();tick(42)
  assert.ok(total('反撃斬り')>0)
  press('potion',94);assert.equal(p.hp,130);assert.equal(p.potions,4)
  press('attack',34);press('attack',55)
  assert.ok(total('横薙ぎ')>0)
  assert.equal(s.turn,0)
})
test('firecracker payment caps the 1.5x surcharge, and a 0-cost move stays free',async()=>{
  const {firecrackerCost}=await import('../src/characters/policies')
  assert.equal(firecrackerCost(160,100,true),150)
  assert.equal(firecrackerCost(117,100,true),117)
  assert.equal(firecrackerCost(117,100,false),100)
  assert.equal(firecrackerCost(99,100,true),0)
  assert.equal(firecrackerCost(1000,0,true),0)
})
test('prankster holds a single plant without forced handoff; tap keeps its fixed price',()=>{
  for(const initial of [99,100,121,399,1000]){
    const {s,hold}=room('prankster',initial)
    hold('sub',150)
    assert.equal(s.pointsSpent,initial<100?0:initial)
    assert.equal(s.terminalCount,0)
    assert.equal(s.turn,0)
  }
  const {s,hold,tick,press}=room('prankster',1000)
  hold('sub',24)
  assert.equal(s.pointsSpent,100)
  tick(1,undefined,['sub'])
  assert.equal(s.pointsSpent,200)
  tick(12,undefined,['sub'])
  assert.equal(s.pointsSpent,300)
  tick(30);press('attack',30)
  assert.equal(s.log.filter(e=>e.kind==='damage'&&e.name==='爆竹起爆').length,1)
  assert.equal(s.pointsSpent,300)
  const tapped=room('prankster',145)
  tapped.press('sub',90)
  assert.equal(tapped.s.points,45)
})
