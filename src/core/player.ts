import type { Action, Circle, Game, Hit, Hurt, Input, Skill, State, Vec, Windows, Flow } from '../types'
import { characters, playerKits } from '../registry'
import { perform } from './arts'
import { reducePosture } from './impact'
import { record } from './points'
import { bound, distance, forward, wrap, yawTo } from './math'
import { clamp, type WeaponStrike } from '../characters/weapon'

export type Key = 'attack' | 'main' | 'sub' | 'third'
export type SkillView = Skill & {disabled:boolean;amount:string}
export type Kit = {
  run:(c:PlayerController,key:Key)=>void
  view?:(c:PlayerController,key:Key,skill:SkillView)=>void
  guard?:(c:PlayerController)=>void
  parry?:(c:PlayerController,h:Hurt)=>boolean
  evade?:(c:PlayerController)=>void
  status?:(c:PlayerController)=>string
  guardWindow?:number
  roll?:number
  vulnerability?:number
  repeat?:Key[]
  hold?:Partial<Record<Action,number>>
}
type Frame = {
  name:string; duration:number; pose?:string; clip?:string; combo?:number
  windup?:number; active?:number; dodge?:number; link?:number; next?:string; grace?:number
  onStep?:(age:number,prev:number)=>void; end?:()=>void
  key?:Key; release?:number; windows?:Partial<Windows>; reach?:number; assistUntil?:number
  counter?:boolean; interruptible?:boolean
}
type AttackData = Omit<Hit,'id'|'damage'>
type Task=(dt:number)=>boolean
type Slot = {ready:Record<string,number>;vars:Record<string,number>}
const controllers=new WeakMap<State,PlayerController>()
export function skillView(s:State,key:Key):SkillView {
  const c=controllers.get(s)
  const skill=characters[s.p.id].skills[key],cd=s.p.cd[key]??0
  const v:SkillView={...skill,cd,amount:skill.cost?String(skill.cost):'',disabled:s.points<(skill.cost??0)}
  c?.kit.view?.(c,key,v)
  v.disabled ||= (v.cd??0)>1e-8
  return v
}

const eps=1e-8
const pos=({x,z}:Vec)=>({x,z})
export class PlayerController {
  readonly slots=new Map<string,Slot>()
  private queue=new Map<Action,number>()
  private holds=new Map<Action,number>()
  private jobs:Task[]=[]
  private staminaAt=0
  private guardRecoveryAt=0
  private precise=-1
  private nextGuard=0
  private guardTap=0
  private previous=''
  private linkUntil=-1
  private comboUntil=-1
  private comboNext=0
  private lastTurn=-1
  private hitEvents=new Set<string>()
  private defenses=new Set<string>()
  private acting?:Key
  private times?:Windows
  private assist=0
  private rolled=false
  frame?:Frame
  age=0
  held:Action[]=[]
  private pressed:Action[]=[]
  inputPressed(k:Action){return this.pressed.includes(k)}
  input:Vec={x:0,z:0}
  get s(){return this.g.s}
  get p(){return this.s.p}
  get now(){return this.s.time}
  get data(){return characters[this.p.id]}
  get id(){return this.data.base??this.data.id}
  get kit(){return playerKits[this.p.id] ?? playerKits[this.id]}
  get slot(){return this.slots.get(this.p.id)!}
  get vars(){return this.slot.vars}
  get last(){return this.now<=this.linkUntil+eps?this.previous:''}
  get combo(){return this.now<=this.comboUntil+eps?this.comboNext:0}
  get meter(){return this.s.points}
  get parts(){return this.s.b.parts}
  get b(){return this.s.b}
  get look(){return this.s.controls.aim&&this.s.lock?yawTo(this.p,this.target(this.p)):this.p.yaw}
  get magnitude(){return Math.min(1,Math.hypot(this.input.x,this.input.z))}
  get roll(){return this.kit.roll??9}
  constructor(public readonly g:Game){
    controllers.set(this.s,this)
    this.switch()
  }
  switch(){
    const p=this.p
    if(!this.slots.has(p.id))this.slots.set(p.id,{ready:{},vars:{}})
    this.frame=undefined;this.times=undefined;this.acting=undefined
    this.age=0
    this.lastTurn=this.s.turn
    this.previous='';this.guardTap=0
    this.linkUntil=this.comboUntil=this.precise=-1
    this.queue.clear();this.holds.clear()
    p.status=p.move='';p.pose='idle';p.clip=undefined
    p.phase=p.pt=p.charge=p.combo=p.swing=0
    p.canSwitch=true;p.cd={};this.sync()
  }
  private sync(){
    for(const key of ['attack','main','sub','third'] as const)this.p.cd[key]=this.cooldown(key)
    this.p.status=this.kit.status?.(this)??''
    this.p.canSwitch=this.can('swap')
    this.s.quick=!!this.frame&&this.can('quick')&&this.p.canSwitch
  }
  can(k:keyof Windows){
    // Match onStep's actual crossing. An epsilon here can retire a projectile one tick before release.
    return !this.frame||this.age>=(this.times?.[k]??Infinity)
  }
  special(kind:'entry'|'counter'){perform(this,kind)}
  flow(key:Key):Flow{
    const {relay,skills}=this.data
    return {...(key==='attack'?relay.normal:relay.technique),...skills[key]}
  }
  cooldown(key:string){
    return this.s.options.noCd?0:Math.max(0,(this.slot.ready[key]??0)-this.now)
  }
  lock(key:Key,seconds=this.data.skills[key].cd??0){
    this.slot.ready[key]=this.now+seconds
  }
  stamina(n:number){
    if(this.s.options.infiniteStamina)return true
    if(this.p.stamina+eps<n)return false
    this.p.stamina=Math.max(0,this.p.stamina-n)
    if(n)this.staminaAt=this.now+.68
    return true
  }
  heldTime(k:Action){return this.now-(this.holds.get(k)??this.now)}
  link(key:string,seconds=.6){
    this.previous=key
    this.linkUntil=this.now+seconds
  }
  walk(yaw:number,amount:number){
    if(!amount)return
    this.p.x+=Math.sin(yaw)*amount
    this.p.z+=Math.cos(yaw)*amount
    bound(this.p,this.s.field,.44)
  }
  move(dt:number,speed:number){
    if(this.magnitude)this.walk(Math.atan2(this.input.x,this.input.z),dt*speed*this.magnitude)
  }
  aim(){this.p.yaw=this.s.controls.aim?this.look:this.heading(this.p.yaw)}
  private assistStep(f:Frame,dt:number){
    if(!this.assist||!f.reach||!this.s.controls.approach)return
    const part=this.target(this.p),gap=distance(this.p,part)-part.r
    const yaw=yawTo(this.p,part),angle=wrap(yaw-this.p.yaw)
    if(gap>f.reach+this.assist+.28||gap<.86||Math.abs(angle)>1.15)return
    const time=f.assistUntil??f.windup??.18
    if(this.age>=time)return
    const step=Math.min(this.assist,Math.max(0,gap-Math.max(1,f.reach*.65)),this.assist*dt/Math.max(dt,time-this.age))
    this.walk(this.s.controls.aim?yaw:this.p.yaw,step);this.assist-=step
  }
  heading(defaultYaw=this.look){return this.magnitude>.13?Math.atan2(this.input.x,this.input.z):defaultYaw}
  travel(age:number,prev:number,total:number,from:number,to:number,yaw=this.p.yaw){
    this.walk(yaw,total*(clamp((age-from)/(to-from))-clamp((prev-from)/(to-from))))
  }
  /** Use the closest visible surface for lock-on and the ranged falloff. */
  target(from:Vec):Circle{
    let best:Circle=this.b.parts[0]??{...pos(this.b),r:1}
    let d=distance(from,best)-best.r
    for(const v of this.b.parts){
      const gap=distance(v,from)-v.r
      if(gap<d){best=v;d=gap}
    }
    return best
  }
  contact(range:number,arc=Math.PI*2,origin:Vec=this.p,yaw=this.p.yaw){
    return this.parts.some(part=>{
      const d=distance(origin,part)
      const margin=part.r+Math.min(.32,.12+part.r*.12)
      if(d>range+margin)return false
      if(arc>=6.28)return true
      const theta=Math.max(0,Math.abs(wrap(yawTo(origin,part)-yaw))-arc*.5)
      return Math.hypot(d*Math.sin(theta),Math.max(0,d*Math.cos(theta)-range,-d*Math.cos(theta)))<=margin
    })
  }
  ray(start:Vec,end:Vec,r:number):Circle|undefined{
    let best:Circle|undefined,min=Infinity
    const x=end.x-start.x,z=end.z-start.z
    for(const v of this.parts){
      const t=clamp(((v.x-start.x)*x+(v.z-start.z)*z)/(x*x+z*z||1))
      if(t<min&&Math.hypot(start.x+x*t-v.x,start.z+z*t-v.z)<=v.r+r+Math.min(.14,.05+v.r*.07)){
        best=v;min=t
      }
    }
    return best
  }
  heal(n:number){
    if(this.p.hp<=0||this.s.outcome||n<=0)return
    this.p.hp=Math.min(130,this.p.hp+n)
    this.fx('ring',this.p,0x5df5a7,1.45,.35)
  }
  fx(kind:string,at:Vec,color:number,radius:number,life=.25,end?:Vec,yaw=this.p.yaw,arc?:number){
    this.g.fx({kind,x:at.x,z:at.z,color,radius,life,yaw,arc,width:radius,y:kind==='orb'||kind==='beam'?1.28:undefined,end:end?pos(end):undefined})
  }
  /** Snapshot the cast owner and relay generation for every lingering effect. */
  source(key:Key,name:string,gain?:number,ranged=false):AttackData{
    const skill=this.data.skills[key]
    const multiplier=gain??skill.gain??(skill.type==='cost'?0:1)
    return {cast:this.g.uid(),flow:this.flow(key),kind:key==='attack'?'normal':'skill',owner:this.p.id,turn:this.s.turn,gain:this.data.gain*multiplier,from:pos(this.p),name,ranged}
  }
  hit(src:AttackData,damage:number){
    if(this.s.outcome)return 0
    return this.g.hit({...src,id:this.g.uid(),damage})
  }
  task(job:Task){this.jobs.push(job)}
  projectile(src:AttackData,damage:number|((d:number)=>number),speed:number|((age:number)=>number),range:number,radius:number,color:number,onHit?:(amount:number,at:Vec)=>void,homing=false,blast=0){
    let at=pos(this.p),age=0,travel=0,yaw=this.p.yaw
    this.task(dt=>{
      age+=dt
      if(homing)yaw=yawTo(at,this.target(at))
      const step=Math.min(range-travel,(typeof speed==='number'?speed:speed(age))*dt)
      const next=forward(at,yaw,step)
      travel+=step
      const contact=this.ray(at,next,radius)
      at=next
      if(contact||travel>=range-eps){
        if(blast)this.fx('blast',at,color,blast,.32)
        if(contact||blast&&this.contact(blast,6.29,at)){
          const dealt=this.hit(src,typeof damage==='number'?damage:damage(travel))
          if(dealt>0)onHit?.(dealt,at)
          this.fx('burst',at,color,radius*3,.17)
        }
        return false
      }
      if(homing)this.fx('summon',at,color,radius,dt,undefined,yaw)
      else this.fx('orb',at,color,radius,dt*1.15)
      return age<4.5
    })
  }
  start(frame:Frame){
    const key=frame.key??this.acting,flow=key?this.flow(key):{}
    const d=frame.duration
    const released=frame.release??(frame.windup!==undefined?frame.windup+(frame.active??0):d)
    const gate=Math.min(d,released)
    const quick=frame.release!==undefined||frame.windup!==undefined?gate:Infinity
    const gap=Number.isFinite(d)?Math.max(0,d-gate):0
    const unlinked=frame.pose==='charge'||frame.counter||['hit','rise','down','drink','reload'].includes(frame.pose??'')
    const windows=unlinked?{}:flow.windows
    this.times={
      attack:gate+gap*.68,skill:Math.max(gate,frame.link??gate+gap*.31),
      dodge:frame.dodge===0?0:Math.max(gate,Math.min(frame.dodge??d,gate+gap*.24)),
      move:gate+gap*.38,guard:gate+gap*.27,swap:gate,quick,
      ...windows,...frame.windows
    }
    frame.key=key
    this.assist=frame.reach?flow.assist??0:0
    this.frame=frame
    this.age=0;this.p.pt=this.p.phase=this.p.swing=this.p.charge=0
    this.p.combo=frame.combo??0
    this.p.clip=frame.clip;this.p.move=frame.name;this.p.pose=frame.pose??'swing'
    this.p.canSwitch=false
    this.previous='';this.comboUntil=-1
    this.precise=-1
  }
  cancel(){
    this.age=0;this.frame=undefined;this.times=undefined;this.assist=0
    this.p.phase=this.p.pt=this.p.swing=this.p.charge=this.p.combo=0
    this.p.pose='idle';this.p.move='';this.p.clip=undefined;this.p.canSwitch=true
  }
  swing(strike:WeaponStrike,src:AttackData,range:number,color:number,opts:{
    clip?:string;combo?:number;next?:string;chain?:boolean;arc?:number
    heal?:number;onHit?:(dealt:number)=>void;confirmed?:boolean;boost?:number
    sound?:string;link?:number;dodge?:number;grace?:number;travel?:number
  }={}){
    const {windup,active,recovery}=strike,total=windup+active+recovery
    let hit=false
    this.aim()
    this.start({name:src.name,clip:opts.clip,combo:opts.combo,duration:total,windup,active,reach:range,
      link:opts.link,dodge:opts.dodge??windup+active+(opts.combo===3?0:.06),
      next:opts.confirmed?undefined:opts.next,grace:opts.grace,
      onStep:(t,prev)=>{
        if(t<windup)this.aim()
        const gap=distance(this.p,this.target(this.p))-this.target(this.p).r
        if(gap>.88)this.travel(t,prev,opts.travel??strike.lunge*(.28*windup+.67*active),.72*windup,windup+.67*active)
        if(t+eps>=windup&&prev+eps<windup){
          this.fx('slash',this.p,color,range,active,undefined,this.p.yaw,opts.arc)
          this.g.sound(opts.sound??(opts.combo===3||opts.combo===2?'sword-heavy':'sword-light'))
        }
        if(hit||t+eps<windup||prev>windup+active||!this.contact(range,opts.arc??2.1))return
        hit=true
        const dealt=this.hit({...src,from:pos(this.p)},strike.damage*(opts.boost??1))
        if(dealt>0){
          if(opts.heal)this.heal(130*opts.heal)
          if(opts.confirmed&&this.frame)this.frame.next=opts.next
          opts.onHit?.(dealt)
        }
      },end:()=>{if(opts.chain)this.chain(opts.combo??0)}
    })
  }
  chain(n:number,grace=.2){
    this.comboNext=(n+1)%3
    this.comboUntil=this.now+grace
  }
  charge(key:Key,name:string,fullTime:number,walk:number,release:(seconds:number)=>void,
         maintain?:(t:number,prev:number)=>boolean,limit=Infinity,clip?:string,dodge=true){
    this.aim()
    this.start({key,name,clip,pose:'charge',duration:Infinity,dodge:dodge?0:undefined,onStep:(t,prev)=>{
      this.aim();this.move(t-prev,walk)
      this.p.charge=this.p.phase=this.p.swing=clamp(t/fullTime)
      if(t>=fullTime&&prev<fullTime)this.fx('ring',this.p,0xffdc69,1.2,.22)
      const forceRelease=maintain?.(t,prev)
      if(forceRelease||!this.held.includes(key)||t+eps>=limit){
        this.cancel()
        release(t)
      }
    }})
  }
  private step(dt:number){
    const f=this.frame
    if(!f)return
    this.assistStep(f,dt)
    const prev=this.age
    const t=this.age=Math.min(f.duration,prev+dt)
    const w=f.windup??0,a=f.active??0
    this.p.pt=t
    this.p.phase=clamp(t/f.duration)
    this.p.swing=w>0&&a>0?t<w?t/w:t<w+a?1+(t-w)/a:2+clamp((t-w-a)/(f.duration-a-w||1)):3*this.p.phase
    this.acting=f.key;f.onStep?.(t,prev);this.acting=undefined
    if(this.frame!==f)return
    if(t+eps>=f.duration){
      this.cancel()
      if(f.next)this.link(f.next,f.grace)
      f.end?.()
    }
  }
  private dodge(){
    const angle=this.heading(this.p.yaw+Math.PI)
    this.rolled=false;this.p.evadeOrigin=pos(this.p)
    this.g.sound('dodge')
    this.start({name:'回避',pose:'dodge',duration:.59,windows:{attack:.32,skill:.32,move:.36,guard:.35,swap:.32,dodge:.56},next:'roll',grace:.65,onStep:(t,prev)=>{
      this.walk(angle,this.roll*(1-.66*t/.59)*(t-prev))
    }})
  }
  private recover(){
    this.p.potions--
    this.start({name:'回復薬',pose:'drink',duration:1.5,end:()=>{this.heal(40);this.g.sound('heal')}})
  }
  private press(input:Input){
    this.held=input.held;this.input=input
    for(const k of this.holds.keys())if(!this.held.includes(k))this.holds.delete(k)
    for(const k of this.held)if(!this.holds.has(k))this.holds.set(k,this.now)
    for(const k of this.queue.keys())if(this.queue.get(k)!+eps<this.now)this.queue.delete(k)
    // A hold gesture resolves on release or at its threshold. The ordinary
    // 200 ms buffer starts after that choice, never before the hold is complete.
    for(const k of input.pressed)this.queue.set(k,this.now+.2)
    for(const k of this.held){
      const threshold=this.kit.hold?.[k]
      if(threshold&&this.queue.has(k)&&this.heldTime(k)<=threshold+eps)this.queue.set(k,this.now+.2)
    }
    if(this.queue.has('dodge')&&this.can('dodge')&&!this.vars.fieldFollow&&this.stamina(20)){
      this.queue.clear()
      this.dodge()
      return
    }
    if(!this.frame&&this.queue.has('potion')&&this.p.hp<130&&this.p.potions>0&&!this.vars.fieldFollow){
      this.queue.clear();this.recover();return
    }
    const raised=this.queue.has('guard')
    if(this.can('guard')&&(raised||this.held.includes('guard')||this.now<this.guardTap&&this.queue.size===0)&&this.p.stamina>0&&!this.vars.fieldFollow){
      if(this.frame)this.cancel()
      this.queue.clear()
      if(raised)this.guardTap=this.now+.12
      if(raised&&this.now>=this.nextGuard){
        this.precise=this.now+(this.kit.guardWindow??.22)
        this.g.sound('guard-raise')
      }
      this.p.pose='guard';this.comboUntil=-1
      return
    }
    if(!this.frame){
      if(this.precise>=this.now)this.nextGuard=this.now+.25
      this.precise=-1
      if(this.p.pose==='guard')this.p.pose='idle'
    }
    if(this.s.counterUntil>this.now&&this.queue.has('attack')&&(!this.frame||this.p.pose==='dodge'||this.can('attack'))){
      this.queue.clear();this.special('counter');return
    }
    for(const key of ['main','sub','third','attack'] as const){
      const repeat=this.kit.repeat?.includes(key)&&this.held.includes(key)
      if(!this.queue.has(key)&&!repeat)continue
      if(!this.can(key==='attack'?'attack':'skill'))continue
      const prior=this.frame
      if(prior?.next)this.link(prior.next,.04)
      const view=skillView(this.s,key)
      if(view.disabled){
        if(this.queue.has(key)&&!this.frame&&key!=='attack'&&!view.cd){
          this.g.info(view.cost&&this.meter<view.cost?'ポイント不足':'今は使えない')
          this.queue.delete(key)
        }
        continue
      }
      // Finalize the previous combo only after a usable target action has been selected.
      if(prior){
        this.cancel()
        if(prior.next)this.link(prior.next,prior.grace)
        prior.end?.()
        if(this.frame)return
      }
      const f=this.frame
      const turn=this.s.turn
      this.acting=key;this.kit.run(this,key);this.acting=undefined
      if(this.s.turn!==turn||this.frame!==f){
        this.queue.clear();return
      }
      if(key!=='attack')this.queue.delete(key)
    }
  }
  update(dt:number,input:Input,relay?:()=>void){
    if(this.s.turn!==this.lastTurn)this.switch()
    if(this.s.options.infiniteStamina)this.p.stamina=100
    else if(this.now>=this.staminaAt)this.p.stamina=Math.min(100,this.p.stamina+(this.now<this.guardRecoveryAt?20:24)*dt)
    if(this.precise>=0&&this.now>this.precise+eps){this.nextGuard=this.precise+.25;this.precise=-1}
    this.input=input;this.held=input.held;this.pressed=input.pressed
    for(let n=this.jobs.length-1;n>=0&&!this.s.outcome;n--)if(!this.jobs[n](dt))this.jobs.splice(n,1)
    if(this.s.outcome)return
    this.step(dt)
    if(this.s.outcome)return
    this.sync()
    relay?.()
    this.press(input)
    if(this.frame&&this.can('move'))this.move(dt,this.data.speed*.74)
    if(!this.frame){
      const guard=this.p.pose==='guard'
      if(!guard)this.p.pose=this.magnitude?'run':'idle'
      const speed=guard?2.4:this.data.speed*this.data.relay.pace
      if(this.s.lock||this.magnitude){
        const yaw=this.s.controls.aim&&this.s.lock?this.look:this.heading()
        this.p.yaw+=wrap(yaw-this.p.yaw)*Math.min(1,dt*29)
      }
      if(!this.vars.fieldFollow)this.move(dt,speed)
    }
    this.sync()
  }
  hurt(h:Hurt):boolean{
    if(this.hitEvents.has(h.id)||this.s.outcome)return false
    this.hitEvents.add(h.id)
    if(this.hitEvents.size>1024)this.hitEvents.delete(this.hitEvents.values().next().value!)
    const p=this.p
    const id=h.cast??h.id
    const reward=()=>{
      if(h.persistent||this.defenses.has(id))return false
      this.defenses.add(id)
      if(this.defenses.size>256)this.defenses.delete(this.defenses.values().next().value!)
      return true
    }
    if(p.pose==='dodge'&&this.age<.291){
      if(this.age<=.2+eps&&!this.rolled&&reward()){
        this.rolled=true;this.s.evades++;this.s.slow=.25;this.s.counterUntil=this.now+1.2
        this.kit.evade?.(this)
        this.g.gain(50,'ジャスト回避');this.g.sound('evade')
        this.fx('ring',p,0x66ecff,2.28,.34)
        this.fx('burst',p,0x9affff,1.85,.3)
      }
      return false
    }
    if(p.invincible>0||p.pose==='down'||p.pose==='rise')return false
    if(!h.unblockable&&this.kit.parry?.(this,h))return false
    const guarded=!h.unblockable&&p.pose==='guard'&&!this.frame&&p.stamina>0
    const precise=guarded&&this.now<=this.precise+eps
    if(guarded){
      if(precise)this.precise=-1
      if(!this.s.options.infiniteStamina)p.stamina=Math.max(0,p.stamina-(precise?10:40))
      this.staminaAt=this.now+.68;this.guardRecoveryAt=this.staminaAt+1.5
      if(precise){
        this.link('guard',.8)
        if(reward()){
          const before=this.s.pointsGained
          this.kit.guard?.(this)
          if(this.s.pointsGained===before)this.g.gain(36,'ジャストガード')
          reducePosture(this.g,13)
        }
        this.fx('ring',p,0x88efff,1.75,.29);this.g.info('ジャストガード')
      }
    }
    const chip=Math.max(1,Math.round(h.damage*.24))
    const amount=precise?Math.max(1,Math.floor(chip*.5)):guarded?chip:Math.round(h.damage*(this.kit.vulnerability??1))
    const damage=this.s.options.infiniteHp?0:Math.min(p.hp,amount)
    p.hp-=damage
    record(this.s,'hurt',h.name,-damage)
    const color=guarded?0x99ecff:0xff6655
    this.g.fx({x:p.x,z:p.z,kind:'burst',life:.26,color,radius:1,text:damage?'-'+damage:''})
    this.g.sound(precise?'just-guard':guarded?'guard-hit':'hit-player')
    p.invincible=guarded?.28:h.grab?1.27:.56
    if((!guarded||!p.stamina)&&this.frame?.interruptible!==false){
      this.queue.clear()
      const angle=yawTo(h.origin,p)
      const push=h.knockback??(h.grab?3.8:.72)
      this.vars.fieldFollow=0
      this.start({name:guarded?'ガード崩れ':h.name,duration:guarded?1.1:h.grab?.79:.42,pose:h.grab?'down':'hit',
        onStep:(t,prev)=>this.travel(t,prev,push,0,.24,angle),
        end:h.grab?()=>this.start({name:'起き上がり',pose:'rise',duration:.49}):undefined})
    }
    return !guarded
  }
}
