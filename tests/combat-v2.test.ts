import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/core/battle'
import {characters,monsters} from '../src/registry'
import {emptyInput} from '../src/core/team'
import {reducePosture} from '../src/core/impact'
import {Save} from '../src/save'
import {distance} from '../src/core/math'
import type {Action,Hit} from '../src/types'
const roster=Object.values(characters).filter(c=>!c.dev)
const room=(hero='greatsword',points=0,monster='boarscissor')=>{
 const team=[hero,...roster.map(c=>c.id).filter(id=>id!==hero).slice(0,2)]
 const g=new Battle({team,monster,training:true,points,enemyOff:true,fixedEnemyHp:true,seed:42})
 g.s.p.z=1.2
 return g
}
const press=(g:Battle,...pressed:Action[])=>g.step({...emptyInput(),pressed})
function ticks(g:Battle,n:number){for(let i=0;i<n;i++)g.step()}
const hurt=(g:Battle,cast:string,persistent=false)=>g.hurt({id:g.uid(),name:'contact',cast,origin:g.s.b,damage:30,persistent})
const hit=(g:Battle,opts:Partial<Hit>={})=>g.hit({id:g.uid(),owner:g.s.p.id,turn:g.s.turn,name:'test',exact:true,gain:0,damage:100,...opts})

for(const c of roster){
 test(c.id+' / zero points, immediate perfect dodge and one unique counter',()=>{
   const g=room(c.id),s=g.s
   press(g,'dodge')
   assert.equal(hurt(g,'combo'),false)
   hurt(g,'combo');hurt(g,'second')
   assert.equal(s.evades,1);assert.equal(s.points,50);assert.equal(s.slow,.25)
   press(g,'attack');assert.equal(s.p.move,c.relay.counter.name)
   ticks(g,85)
   assert.equal(s.counters,1)
   assert.ok(s.log.some(l=>l.kind==='damage'&&l.name===c.relay.counter.name))
   assert.ok(s.pointsGained>50)
   press(g,'dodge');hurt(g,'combo')
   assert.equal(s.evades,1)
 })
 test(c.id+' / entry casts once, does not manufacture energy or extra turns',()=>{
   const g=room(c.id,1000),{s}=g
   press(g,'swap1');ticks(g,95)
   g.spend(145,'a');g.spend(155,'b')
   assert.equal(s.terminalCount,0)
   press(g,'swap1')
   assert.equal(s.p.id,c.id);assert.equal(s.p.move,c.relay.entry.name)
   assert.equal(s.chargeSpent,0);assert.equal(s.switchCd,1.5)
   ticks(g,210)
   const events=s.log.filter(l=>l.kind==='damage'&&l.name===c.relay.entry.name)
   assert.equal(events.length,c.id==='tama'?5:c.relay.entry.hits)
   assert.equal(s.points,700);assert.equal(s.terminalCount,1);assert.equal(s.turn,2)
   assert.equal(s.p.invincible,0)
 })
 test(c.id+' / live attack connects in the gold window, just guard stays separate',()=>{
   const g=room(c.id),{s}=g
   g.boss.force('tusk')
   while(!s.b.parry?.open&&s.time<1)g.step()
   assert.ok(s.b.parry?.open)
   press(g,'attack')
   ticks(g,34)
   assert.equal(s.parries,1)
   assert.equal(s.b.parry,undefined);assert.equal(s.b.stage,'stagger')
   assert.equal(s.p.hp,130)
   assert.equal(s.log.filter(l=>l.kind==='gain'&&l.name==='攻撃パリィ'&&l.value===80).length,1)
   assert.equal(s.b.posture,monsters.boarscissor.resolve.max-39)
   const guard=room(c.id)
   press(guard,'guard');hurt(guard,'a')
   assert.equal(guard.s.parries,0)
   assert.equal(guard.s.points,c.id==='mimic'?60:36)
   assert.equal(guard.s.b.posture,monsters.boarscissor.resolve.max-13)
 })
}

test('all configured golden windows open only on eligible windups, including muted cues',()=>{
 for(const m of Object.values(monsters).filter(m=>!m.dev)){
  const g=room('sniper',0,m.id)
  const {s}=g,events:string[]=[];s.options.infiniteHp=true
  g.onSound=id=>events.push(id)
  for(const move of m.attacks){
   g.boss.force(move.id)
   let open=0,seen=false
   events.length=0
   while(s.b.stage==='windup'){
    g.step()
    seen ||= !!s.b.parry
    if(s.b.parry?.open)open++
   }
   const allowed=m.resolve.parry.includes(move.id)
   assert.equal(seen,allowed,move.id)
   assert.ok(Math.abs(open/60-(allowed?m.resolve.window:0))<.018)
   assert.equal(s.b.parry,undefined)
   assert.equal(events.filter(id=>id==='parry-cue').length,allowed?1:0)
  }
  s.controls.cue=false;events.length=0;g.boss.force(m.resolve.parry[0]);ticks(g,95)
  assert.ok(!events.includes('parry-cue'))
 }
})
test('no deflect from beyond parry range, lingering fire, or spent hits in a volley',()=>{
 const g=room('sniper')
 g.s.p.z=17;g.boss.force('tusk');ticks(g,30);press(g,'attack')
 assert.equal(g.s.parries,0)
 const e=room()
 press(e,'dodge');hurt(e,'fire',true);assert.equal(e.s.points,0)
 ticks(e,14);hurt(e,'late');assert.equal(e.s.points,0)
 const b=room()
 for(let i=0;i<15;i++)hit(b,{cast:'one',gain:2,flow:{gainCap:125,posture:6}})
 assert.equal(b.s.points,125);assert.equal(b.s.b.posture,monsters.boarscissor.resolve.max-6)
})
test('buffered flare shot survives quick relay and deals damage once with the original owner',()=>{
 const g=room('flare',0),{s}=g
 s.p.z=5.7
 press(g,'attack');ticks(g,4);press(g,'swap1')
 assert.equal(s.turn,0)
 ticks(g,11)
 assert.equal(s.turn,1);assert.equal(s.quickCount,1);assert.ok(s.echo)
 assert.equal(s.totals.flare,0);assert.equal(s.points,0)
 press(g,'attack');assert.equal(s.p.move,'縦斬り')
 ticks(g,70)
 assert.equal(s.log.filter(l=>l.kind==='damage'&&l.owner==='flare').length,1)
 assert.equal(s.echo,undefined);assert.equal(s.points,s.totals.greatsword)
 assert.ok(!s.log.some(l=>l.kind==='gain'&&l.owner==='flare'))
})
test('quick plus enhanced retains one original cast, one terminal, one opener',()=>{
 const g=room('flare',1000),s=g.s
 press(g,'main');ticks(g,56);press(g,'swap2');ticks(g,16)
 assert.equal(s.quickCount,1);assert.equal(s.terminalCount,1);assert.equal(s.points,0)
 assert.equal(s.p.id,'mimic')
 ticks(g,135)
 for(const name of ['フレアⅢ','終焉大火球','捕食跳躍'])
  assert.equal(s.log.filter(e=>e.kind==='damage'&&e.name===name).length,1,name)
 assert.equal(s.chargeSpent,0);assert.equal(s.points,0)
})
test('too early input expires and heavy startup cannot be rolled or swapped away',()=>{
 const g=room('flare',1000)
 press(g,'main');press(g,'swap1','dodge');ticks(g,82)
 assert.equal(g.s.turn,0);assert.equal(g.s.p.pose,'skill')
 press(g,'guard');ticks(g,6);assert.equal(g.s.p.pose,'guard')
})
test('field remains after manual relay, one cost, no repeated poison payouts',()=>{
 const g=room('tama',240),s=g.s
 for(let i=0;i<46;i++)g.step({...emptyInput(),pressed:i?[]:['main'],held:['main']})
 press(g,'swap2');ticks(g,340)
 assert.equal(s.points,40);assert.equal(s.pointsGained,0)
 assert.equal(s.log.filter(l=>l.kind==='damage'&&l.name==='劇毒').length,9)
 assert.equal(s.log.filter(l=>l.kind==='damage'&&l.name==='劇毒爆発').length,1)
})
test('held switch and mash do not refresh cooldowns or grant invulnerability',()=>{
 const g=room('greatsword')
 press(g,'sub');ticks(g,38)
 press(g,'swap2');assert.equal(g.s.index,2)
 for(let i=0;i<360;i++){
   press(g,'swap1','swap2');assert.equal(g.s.p.invincible,0)
   if(i===89){assert.equal(g.s.index,0);assert.ok(g.s.p.cd.sub>2)}
 }
 assert.equal(g.s.turn,5);assert.equal(g.s.pointsSpent,0);assert.equal(g.s.tripleCount,0)
 assert.ok(hurt(g,'test'))
})
test('hitstop buffers tap and preserves time, position, facing and lock on a normal relay',()=>{
 const g=room(),s=g.s
 s.lock=false;s.yaw=1.2;s.p.yaw=2.4;s.stop=.08
 g.advance({...emptyInput(),pressed:['swap2']})
 assert.equal(s.turn,0)
 for(let i=0;i<6;i++)g.advance()
 assert.equal(s.turn,1);assert.equal(s.index,2)
 assert.equal(s.lock,false);assert.equal(s.yaw,1.2);assert.equal(s.p.yaw,2.4)
 assert.equal(s.p.z,1.2);assert.ok(s.elapsed>s.time)
})
test('limited approach only for melee, no automatic step into a telegraph',()=>{
 for(const [hero,on] of [['greatsword',true],['greatsword',false],['flare',true]] as const){
  const g=room(hero)
  g.s.controls.approach=on;g.s.p.z=4.15
  press(g,'attack');ticks(g,10)
  if(hero==='greatsword'&&on)assert.ok(g.s.p.z<3)
  else assert.ok(Math.abs(g.s.p.z-4.15)<.01)
 }
 const g=room('tachi',1000)
 press(g,'swap1');ticks(g,96);g.spend(300,'test');g.boss.force('slam')
 const start={...g.s.p}
 press(g,'swap1');ticks(g,15);assert.equal(distance(g.s.p,start),0)
})
test('4s collapse restores full gauge, suppresses AI and cannot be extended by hits',()=>{
 for(const id of ['boarscissor','measurpent','bridamander']){
  const g=room('tachi',0,id),{s}=g,m=monsters[id]
  g.boss.force(m.resolve.parry[0]);ticks(g,3)
  reducePosture(g,m.resolve.max);assert.equal(s.b.down,4)
  assert.equal(hit(g),115)
  for(let i=0;i<239;i++){g.step();reducePosture(g,999);assert.equal(s.b.stage,'down')}
  assert.equal(s.p.hp,130)
  ticks(g,2);assert.equal(s.b.down,0)
  assert.equal(s.b.posture,m.resolve.max);assert.equal(hit(g),100)
  reducePosture(g,999);assert.equal(s.b.posture,m.resolve.max)
  ticks(g,60*m.resolve.resist+1);reducePosture(g,999);assert.equal(s.downs,2)
 }
 const g=room('sniper',0,'bridamander')
 g.boss.force('black');reducePosture(g,999);assert.equal(g.s.downs,0)
 ticks(g,150);assert.ok(g.s.b.black)
})
test('v1 records persist verbatim and v2 top five sort by elapsed time, no drills or dev mixing',()=>{
 const old=JSON.stringify({team:['sniper','tama','mimic'],skins:{tama:'alt'},best:{boarscissor:22},volume:.3})
 const db=new Map([['megane-relay.v1',old]])
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>db.get(k),setItem:(k:string,v:string)=>db.set(k,v)}})
 const save=new Save(roster)
 assert.equal(save.value.best.boarscissor,undefined)
 assert.equal(save.value.legacy.boarscissor,22)
 assert.equal(save.value.skins.tama,'alt');assert.equal(save.value.team[0],'sniper')
 const g=room();g.s.outcome='win';g.s.elapsed=2
 assert.equal(save.record('boarscissor',g.s),false)
 g.s.options.training=false
 save.value.controls.simple=true
 for(const t of [81,52,60,42,74,48]){g.s.elapsed=t;save.record('boarscissor',g.s)}
 const migrated=new Save(roster)
 assert.deepEqual(migrated.value.ranks.boarscissor.map(r=>r.time),[42,48,52,60,74])
 assert.equal(migrated.value.best.boarscissor,42)
 assert.equal(migrated.value.controls.simple,true)
 assert.equal(new Save(roster,true).value.best.boarscissor,undefined)
 assert.equal(db.get('megane-relay.v1'),old)
})
