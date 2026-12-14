import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/core/battle'
import {characters,monsters,terminals,quests} from '../src/registry'
import {defaults,emptyInput} from '../src/core/team'
import type {Action,Hit} from '../src/types'
const roster=Object.values(characters).filter(c=>!c.dev&&!c.hidden).map(c=>c.id)
const practice=(id='greatsword',points=1000)=>{
 const team=[id,...roster.filter(k=>k!==id).slice(0,2)]
 const b=new Battle({...defaults,team,training:true,fixedEnemyHp:true,enemyOff:true,points,seed:87})
 b.s.p.z=1.15;return b
}
const run=(b:Battle,ticks:number,key?:Action,hold=0)=>{
 for(let i=0;i<ticks&&!b.s.outcome;i++)b.step({...emptyInput(),held:key&&i<hold?[key]:[],pressed:key&&!i?[key]:[]})
}
const event=(b:Battle,props:Partial<Hit>={}):Hit=>({owner:b.s.p.id,turn:b.s.turn,name:'test',id:b.uid(),damage:100,gain:1,exact:true,...props})
test('336 ordered teams consume a real skill in every slot, preserve states, and return to A',()=>{
 assert.equal(roster.length,8)
 let count=0
 for(const a of roster)for(const b of roster)for(const c of roster){
  const team=[a,b,c]
  if(new Set(team).size!==3)continue
  const game=new Battle({...defaults,team,training:true,fixedEnemyHp:true,enemyOff:true,points:0,infiniteStamina:true,seed:55})
  const s=game.s
  s.p.potions=2
  run(game,4);assert.equal(s.turn,0)
  for(let k=0;k<3;k++){
   const hero=team[k]
   assert.equal(s.p.id,hero)
   // Reload just enough points via the grant service. The actual input, kit,
   // hit frames, cooldown and terminal use the same fixed steps as the browser.
   game.gain(1000,'setup')
   s.p.z=3.4;s.p.x=0;s.p.yaw=Math.PI
   s.analysis=8; s.contract=1.1
   const key=hero==='prankster'?'sub':'main'
   const desc=team.join('>')+' '+hero
   const start=s.pointsSpent
   run(game,155,key,hero==='prankster'?40:80)
   assert.equal(s.turn,k,desc)
   assert.ok(s.pointsSpent>start,desc)
   if(s.chargeSpent<300)game.spend(300-s.chargeSpent,'setup')
   const left=s.points
   run(game,1,k===1?'swap2':'swap1')
   assert.equal(s.turn,k+1,desc+' '+JSON.stringify(s.log.slice(-3)))
   assert.equal(s.p.id,team[(k+1)%3])
   assert.ok(s.analysis>0)
   assert.equal(s.terminalCount,k+1)
   assert.equal(s.switchCd,1.5)
   assert.equal(s.p.invincible,0)
   assert.equal(s.points,left);assert.equal(s.p.potions,2)
   assert.equal(s.chargeSpent,0);assert.equal(s.p.move,characters[s.p.id].relay.entry.name)
   run(game,241)
   assert.equal(s.terminals.length,0)
   assert.equal(s.turn,k+1)
  }
  assert.equal(s.index,0)
  count++
 }
 assert.equal(count,336)
})
test('zero balance permits combat, cooldown and held inputs never force a switch',()=>{
 const b=practice(),s=b.s
 assert.equal(s.points,1000);assert.equal(s.p.hp,130);assert.equal(s.p.potions,5)
 b.spend(4000,'finish');run(b,160)
 assert.equal(s.turn,0);assert.equal(s.chargeSpent,1000)
 run(b,55,'attack');assert.ok(s.points>0)
 run(b,1,'swap2')
 assert.equal(s.index,2);assert.equal(s.terminalCount,1)
 const n=s.points
 b.hit(event(b,{turn:0,owner:s.team[0]}));assert.equal(s.points,n)
 run(b,180, 'swap1',180);assert.equal(s.turn,1)
})
test('real damage, shield and overkill set rewards. No duplicate or terminal farming',()=>{
 const b=practice('greatsword',0)
 b.s.b.shield=2
 const h=event(b,{gain:1.4})
 assert.equal(b.hit(h),60)
 assert.equal(b.hit(h),0);assert.equal(b.s.points,84)
 b.hit(event(b,{terminal:true}));b.hit(event(b,{damage:0}));assert.equal(b.s.points,84)
 b.s.b.hp=7;b.hit(event(b));assert.equal(b.s.points,91)
 b.gain(2200,'full');assert.equal(b.s.points,1000)
 assert.throws(()=>new Battle({...defaults,team:['flare','flare','sniper']}))
})
test('all terminal effects, exact caps and cleanup including lethal self damage',()=>{
 for(const [id,max] of Object.entries({flare:260,greatsword:300,tachi:280,mimic:360,tama:420,reaper:600,sniper:25,prankster:0})){
  const b=practice(id),s=b.s;b.spend(1000,'finish');run(b,1,'swap1')
  assert.equal(s.terminals.length,1);assert.equal(s.terminals[0].spent,1000)
  assert.equal(s.terminals[0].name,terminals[id].name)
  run(b,245)
  assert.equal(s.totals[id],max,id);assert.equal(s.points,0)
  assert.equal(s.terminals.length,0)
  if(id==='tama')assert.equal(s.p.hp,123.5)
 }
 const b=practice('tama')
 b.s.p.hp=6.5;b.spend(1000,'finish');run(b,52,'swap1')
 assert.equal(b.s.outcome,'lose');assert.equal(b.s.terminals.length,0)
})
test('flash resistance, non-recursive chain detonations and marked analysis',()=>{
 const b=practice('prankster')
 b.drill('terminal','prankster');run(b,32);assert.ok(b.s.b.stun>2.4)
 run(b,165);b.drill('terminal','prankster');run(b,33);assert.ok(b.s.b.stun>1&&b.s.b.stun<1.3)
 const r=practice('sniper',100)
 r.spend(100,'shoot');run(r,1,'swap1');r.drill('terminal','sniper');run(r,13);assert.equal(r.s.stacks,8)
 r.s.mark=8;r.s.analysis=8;r.hit(event(r));assert.equal(r.s.points,225)
 assert.equal(r.s.stacks,7);assert.equal(r.s.totals.sniper,25)
 r.hit(event(r));assert.equal(r.s.stacks,7)
 for(let i=0;i<12;i++){run(r,22);r.hit(event(r))}
 assert.equal(r.s.stacks,0);assert.equal(r.s.totals.sniper,200)
})
test('three unique contributors in any order, no switch-only rewards, rolling expiry and cooldown',()=>{
 const b=practice('greatsword',0),s=b.s,cues:string[]=[]
 b.onSound=id=>{if(id.startsWith('relay-'))cues.push(id)}
 for(let i=0;i<6;i++)run(b,92,i%2?'swap1':'swap2')
 assert.equal(s.tripleCount,0);assert.equal(s.points,0)
 for(const key of ['swap2','swap2','swap1'] as const){
   b.hit(event(b));run(b,92,key)
 }
 assert.equal(s.log.filter(e=>e.name==='トリプルリレー'&&e.kind==='damage').length,1)
 assert.equal(s.tripleCount,1);assert.equal(s.points,450)
 assert.deepEqual(cues,['relay-1','relay-2','relay-3'])
 b.hit(event(b));assert.equal(s.link,0)
 run(b,1200);b.hit(event(b));assert.equal(s.link,1)
 run(b,905);assert.equal(s.link,0)
})
test('only practice options change resources, and fixed points never auto-chain',()=>{
 const g=new Battle({...defaults,points:0,enemyOff:true,noCd:true})
 assert.equal(g.s.points,1000);assert.equal(g.s.options.enemyOff,undefined)
 const b=practice();b.s.options.fixedPoints=true;b.spend(1000,'fixed');run(b,4)
 assert.equal(b.s.points,1000);assert.equal(b.s.turn,0)
})
test('extra dev registry entries can compose, cast, dispatch and win without modifying the engine',()=>{
 const q=quests['dev-trial'],team=['dev-sword','flare','tachi']
 assert.ok(monsters[q.monster].dev)
 const b=new Battle({team,monster:q.monster,field:q.field,seed:21,training:true,points:300,enemyOff:true,fixedEnemyHp:true})
 b.s.p.z=1.15;run(b,150,'main',80);run(b,40,'swap1');assert.equal(b.s.p.id,'flare')
 assert.ok(b.s.log.some(e=>e.name==='試験・残光波'&&e.kind==='damage'))
 b.s.options.fixedEnemyHp=false;run(b,700,'attack',700);assert.equal(b.s.outcome,'win')
})
