import {test} from 'node:test'
import assert from 'node:assert/strict'
import type {Game,State,Hurt} from '../src/types'
import {BossController} from '../src/monsters/controller'
import {fields,monsters} from '../src/registry'
import {distance} from '../src/core/math'

const bosses=['boarscissor','measurpent','bridamander']
const dt=1/60

/** Isolate the boss clock. Record contacts before hunter guard and invincibility.
 * This test exercises the actual content definitions, movement and hit geometry.
 */
function encounter(id:string,d=5,enemyOff=true) {
  const m=monsters[id],field=fields[m.field]
  const s={
    b:{id,hp:m.hp,maxHp:m.hp,parts:[],x:0,z:0,yaw:0,hit:0,stun:0,black:false},
    p:{x:0,z:d},turn:0,time:0,field,options:{enemyOff},contract:0,contractWarning:false,outcome:'',
  } as unknown as State
  const contacts:Hurt[]=[]
  const fx=new Set<string>()
  let seed=3169,serial=0
  const g:Game={
    s,uid:()=>String(++serial),rng:()=>((seed=(1664525*seed+1013904223)>>>0)/2**32),
    hit:()=>0,spend:()=>0,gain:()=>{},sound:()=>{},info:()=>{},
    fx:e=>{fx.add(e.kind);assert.ok([e.x,e.z,e.radius,e.life].every(Number.isFinite))},
    hurt:h=>{contacts.push(h);return true}
  }
  const ai=new BossController(g)
  const step=(n=1)=>{
    for(let i=0;i<n;i++){
      s.time+=dt;ai.update(dt)
      const b=s.b
      assert.ok(b.parts.length>0)
      assert.ok(b.parts.every(p=>p.r>0&&Number.isFinite(p.x+p.z)))
      assert.ok(b.phase>=0&&b.phase<=1)
    }
  }
  return {s,ai,step,contacts,fx}
}

for(const id of bosses){
  for(const attack of monsters[id].attacks)test(id+' / '+attack.name+' resolves, resets and respects event IDs',()=>{
    let peak=0
    for(const range of [2.72,4.25,6.1,8.22,13.5]){
      const {s,ai,contacts,step,fx}=encounter(id,range)
      const b=s.b
      ai.force(attack.id)
      assert.equal(b.stage,'windup')
      step(Math.floor(attack.windup*60)-1)
      assert.equal(contacts.length,0)
      step(4)
      assert.equal(b.stage,'active')
      if(attack.id==='vow')assert.ok(s.contract>9.9)
      if(attack.id==='shield')assert.ok(b.shield>2.4&&b.shield<=2.5)
      if(attack.id==='black')assert.ok(b.black)
      step(Math.ceil(60*(attack.active+attack.recovery)) + 6)
      assert.equal(b.stage,'idle')
      assert.equal(b.shield,0)
      assert.equal(b.attack,'')
      assert.equal(new Set(contacts.map(h=>h.id)).size,contacts.length)
      const hits=contacts.filter(h=>h.name===attack.name)
      assert.ok(hits.length<=(attack.id==='triple'?3:attack.id==='combo'?2:1))
      if(hits.length){
        if(attack.id==='vow')assert.ok(hits.every(h=>h.damage===6))
        else if(attack.id==='combo'&&hits[0].id.endsWith('-claw'))assert.equal(hits[0].damage,30)
        else assert.equal(hits[0].damage,attack.damage)
        if(attack.id==='grab')assert.equal(hits[0].grab,true)
        if(attack.id==='combo'&&hits.length===2)assert.equal(hits[1].damage,30)
      }
      if(attack.damage)assert.ok(fx.has('warn')||fx.has('line')||fx.has('ring'))
      peak=Math.max(peak,hits.length)
    }
    if(attack.damage)assert.equal(peak,attack.id==='triple'?3:attack.id==='combo'?2:1,'Attack must be able to connect')
  })
  test(id+' AI follows moving targets, keeps boundaries and stops on defeat',()=>{
    const {s,step,contacts}=encounter(id,11,false)
    const b=s.b, moves=new Set<string>()
    let last=0, longest=0
    for(let i=0;i<60*165;i++){
      // A player mixes lateral runs with pauses to attack instead of an
      // omniscient target circling the arena continuously at sprint speed.
      const t=Math.floor(s.time/15)*9+Math.min(9,s.time%15)
      const angle=.17*t,r=(s.field.radius-1)*(.57+.41*Math.sin(.41*t))
      s.p.x=Math.cos(angle)*r;s.p.z=Math.sin(angle)*r
      if(i%600===0)s.turn++
      if(i===60*61)b.hp=b.maxHp*.48
      if(i%95===0)b.hit=.16
      step()
      const span=s.field.square?Math.max(Math.abs(b.x),Math.abs(b.z)):Math.hypot(b.x,b.z)
      assert.ok(span<=s.field.radius-monsters[id].radius+.001)
      if(b.attack){
        moves.add(b.attack)
        longest=Math.max(longest,s.time-last)
        last=s.time
      }
      if(b.hp>b.maxHp/2){assert.ok(!b.black);assert.notEqual(b.attack,'limit')}
    }
    assert.ok(contacts.length>0)
    assert.ok(moves.size>=5,JSON.stringify([...moves]))
    assert.ok(longest<10)
    if(id==='bridamander')assert.ok(b.black&&moves.has('finale'))
    if(id==='measurpent')assert.ok(moves.has('limit'))
    b.hp=0
    const count=contacts.length
    step(180)
    assert.equal(contacts.length,count)
    assert.equal(b.stage,'dead')
  })
}
test('伸縮測定 / head and centreline follow Reach and retract without stale hurtboxes',()=>{
  const {s,ai,step}=encounter('measurpent',15)
  const b=s.b
  const far=()=>Math.max(...b.parts.map(p=>distance(b,p)+p.r))
  assert.ok(far()<4.2)
  ai.force('hammer')
  step(82)
  assert.ok(far()>15)
  for(let j=1;j<=22;j++)assert.ok(distance(b.parts[j],b.parts[j-1])<1.1)
  step(148)
  assert.ok(far()<4.2)
})
test('Flash interrupts a committed strike. No residual hit on a stunned boss.',()=>{
  const {s,ai,step,contacts}=encounter('boarscissor',3)
  ai.force('slam')
  step(70)
  s.b.stun=2.5
  step(130)
  assert.ok(s.b.stun>0&&s.b.stun<.4)
  step(60)
  assert.equal(s.b.stun,0)
  assert.equal(contacts.length,0)
})
test('永焔の婚約 / warnings, grace, relay persistence and natural expiry',()=>{
  const {s,ai,step,contacts}=encounter('bridamander',7)
  ai.force('vow')
  step(108)
  assert.ok(s.contract>9&&!s.contractWarning)
  s.p.z=2
  step(60)
  assert.ok(s.contractWarning)
  assert.equal(contacts.length,0)
  s.turn++
  step(30)
  assert.equal(contacts[0].name,'永焔の婚約')
  s.p.z=7
  step(100)
  assert.ok(!s.contractWarning)
  assert.equal(contacts.length,1)
  s.p.z=11
  step(500)
  assert.equal(s.contract,0)
  assert.ok(!s.contractWarning&&contacts.length>=3)
})
test('A committed rush never steers after the player sidesteps',()=>{
  const {s,ai,step,contacts}=encounter('boarscissor',9)
  ai.force('rush')
  step(36)
  s.p.x=6
  step(188)
  assert.equal(contacts.length,0)
  assert.ok(Math.abs(s.b.x)<.01&&s.b.z>9)
})

import {Battle} from '../src/core/battle'
const team=['sniper','greatsword','flare']
function training(monster:string) {
  return new Battle({monster,team,training:true,enemyOff:true,seed:9})
}
test('Combat / torso contact, defeat, fresh retry and actual field selection',()=>{
  for(const [id,field] of [['boarscissor','heian'],['measurpent','night'],['bridamander','temple']]){
    const game=training(id)
    const {p,b}=game.s
    assert.equal(game.s.field.id,field)
    p.x=b.x;p.z=b.z
    for(let i=0;i<30;i++)game.step()
    assert.ok(distance(b,p)>monsters[id].radius)
    game.hit({id:game.uid(),owner:p.id,damage:b.hp+1,name:'probe',gain:1,turn:0,exact:true})
    game.step()
    assert.equal(game.s.outcome,'win')
    assert.ok(b.dead)
    const retry=training(id)
    assert.ok(retry.s.b.hp===monsters[id].hp&&retry.s.time===0)
    assert.equal(retry.s.p.hp,130)
    retry.hurt({id:retry.uid(),name:'probe',damage:330,origin:b})
    retry.step()
    assert.equal(retry.s.outcome,'lose')
  }
})
test('Combat / shield reduces only the frontal 120° for 2.5 seconds',()=>{
  const g=training('boarscissor')
  g.boss.force('shield')
  for(let i=0;i<42;i++)g.step()
  function probe(deg:number){
    const yaw=deg*Math.PI/180
    return g.hit({id:g.uid(),owner:'sniper',turn:0,gain:0,name:'test',damage:100,exact:true,
      from:{x:g.s.b.x+6*Math.sin(yaw),z:g.s.b.z+6*Math.cos(yaw)}})
  }
  assert.equal(probe(0),60);assert.equal(probe(-59),60)
  assert.equal(probe(61),100);assert.equal(probe(180),100)
  for(let i=0;i<150;i++)g.step()
  assert.equal(probe(0),100)
})
test('Combat / vow damage survives planned retreat and normal relay',()=>{
  const g=training('bridamander')
  g.boss.force('vow')
  for(let i=0;i<96;i++)g.step()
  const s=g.s
  assert.ok(s.contract>9.8)
  g.step({x:0,z:0,pressed:['swap1'],held:[],look:0})
  assert.equal(s.turn,1)
  s.p.z=14
  for(let i=0;i<190;i++)g.step()
  assert.ok(s.contractWarning&&s.p.hp<130)
  g.spend(1000,'relay')
  g.step({x:0,z:0,pressed:['swap2'],held:[],look:0})
  for(let i=0;i<60;i++)g.step()
  assert.equal(s.p.id,'flare')
  assert.ok(s.contractWarning&&s.contract>5.4)
  s.p.z=5
  for(let i=0;i<400;i++)g.step()
  assert.equal(s.contract,0)
  assert.equal(s.contractWarning,false)
})
test('Combat / black vows leave a longer lane of damaging fire',()=>{
  for(const black of [false,true]){
    const g=training('bridamander')
    g.s.b.black=black
    g.boss.force('aisle')
    g.s.p.x=8
    for(let i=0;i<225;i++)g.step()
    g.s.p.x=0;g.s.p.z=1
    for(let i=0;i<45;i++)g.step()
    assert.equal(g.s.p.hp<130,black)
  }
})

import {readFileSync} from 'node:fs'
import {AnimationMixer, LoopOnce, Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

/** Ask the actual browser GLTF animation evaluator where a bone is, independently
 * of the sampling script. Omit textures and geometry to run in headless Node.
 */
for(const id of ['measurpent','bridamander'])test('GLB / '+id+' gameplay contacts follow animated joint positions',async()=>{
  const def=monsters[id]
  const bytes=readFileSync('public/'+def.model)
  const jsonLength=bytes.readUInt32LE(12)
  const rig=JSON.parse(bytes.subarray(20,20+jsonLength).toString())
  for(const key of ['images','materials','textures','meshes','skins'])delete rig[key]
  for(const node of rig.nodes){delete node.mesh;delete node.skin}
  const text=Buffer.from(JSON.stringify(rig))
  assert.ok(text.length<=jsonLength)
  bytes.fill(32,20,jsonLength+20)
  text.copy(bytes,20)
  const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  const object=gltf.scene
  const mixer=new AnimationMixer(object)
  let maxError=0
  for(const move of def.attacks){
    const {s,ai,step}=encounter(id,14.8)
    ai.force(move.id)
    const b=s.b
    while(b.attack){
      step(3)
      if(!b.attack)break
      const clip=gltf.animations.find(c=>c.name===b.pose)
      assert.ok(clip)
      mixer.stopAllAction()
      const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
      action.paused=true;action.time=clip.duration*b.phase
      mixer.update(0)
      object.rotation.y=b.yaw-(id==='measurpent'?Math.PI/2:0)
      object.position.set(b.x,0,b.z)
      object.updateMatrixWorld(true)
      const joint=(i:number,name:string,x=0,z=0)=>{
        const node=object.getObjectByName(name)
        assert.ok(node)
        const p=new Vector3(x,0,z).applyMatrix4(node.matrixWorld)
        const error=distance(p,b.parts[i])
        assert.ok(error<.05,move.id+' '+name+' '+b.pose+' '+b.phase.toFixed(2)+' off by '+error.toFixed(3)+'m')
        maxError=Math.max(maxError,error)
      }
      if(id==='measurpent'){
        for(let i=0;i<20;i++)joint(i,'body_'+String((i+1)*3).padStart(2,'0'))
        joint(22,'head',.42)
      }else{
        joint(3,'Head',0,.91)
        joint(4,'Foot_FL')
        for(let i=0;i<7;i++)joint(i+8,'Tail_'+String(i*2).padStart(2,'0'))
      }
    }
  }
  assert.ok(maxError>0&&maxError<.05)
  mixer.uncacheRoot(object)
})
