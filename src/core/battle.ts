import type {Effect,Game,Hit,Hurt,Input,Options,State} from '../types'
import {initialState,emptyInput} from './team'
import {Points,record} from './points'
import {Damage} from './damage'
import {PlayerController} from './player'
import {BossController} from '../monsters/controller'
import {TerminalPool} from './terminal-skills'
import {Relay,expireLinks} from './switching'
import {bound} from './math'

export const STEP=1/60
export class Battle implements Game{
 readonly s:State
 readonly player:PlayerController
 readonly boss:BossController
 private readonly pts:Points
 private readonly pool=new TerminalPool()
 private relay:Relay
 private readonly damage=new Damage(this)
 private serial=0
 private seed:number
 onSound?:(id:string)=>void
 constructor(options:Options){
  this.s=initialState(options)
  this.seed=options.seed??Math.floor(Math.random()*4294967295)
  this.pts=new Points(this.s)
  this.player=new PlayerController(this)
  this.boss=new BossController(this)
  this.relay=new Relay(this,this.pool,this.player)
  if(this.s.options.attack)this.drill('attack',this.s.options.attack)
  if(this.s.options.terminal)this.drill('terminal',this.s.options.terminal)
 }
 uid(){return 'e'+(++this.serial)}
 rng(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 gain(n:number,name:string){this.pts.gain(n,name)}
 spend(n:number,name:string,total?:number){return this.pts.spend(n,name,total)}
 hit(h:Hit){return this.damage.apply(h)}
 hurt(h:Hurt){return this.player.hurt(h)}
 sound(id:string){this.onSound?.(id)}
 info(text:string){
  const s=this.s
  if(s.effects.some(e=>e.kind==='info'&&e.text===text))return
  record(s,'info',text,0)
  this.fx({kind:'info',text,color:0xffe460,radius:1,x:s.p.x,z:s.p.z,life:.78})
 }
 fx(e:Effect){
  const effects=this.s.effects
  if(effects.length>=160){const i=effects.findIndex(f=>['orb','burst','slash'].includes(f.kind));effects.splice(Math.max(0,i),1)}
  e.age=0;effects.push(e)
 }
 drill(what:'attack'|'terminal',id:string){
  if(!this.s.options.training||this.s.outcome)return
  if(what==='attack')this.boss.force(id)
  else if(!this.s.terminals.some(t=>t.owner===id))this.pool.start(this,id,this.s.points||1000)
 }
 private end(){
  const s=this.s
  if(s.options.infiniteHp)s.p.hp=130
  if(s.p.hp>0&&s.b.hp>0)return false
  s.outcome=s.p.hp<=0?'lose':'win'
  s.p.hp=Math.max(0,s.p.hp)
  s.b.dead=s.outcome==='win'
  if(s.b.dead){s.b.stage='dead';s.b.pose='Defeated';s.b.phase=0}
  s.p.pose=s.b.dead?'victory':'defeat'
  s.p.phase=0;s.p.clip=undefined;s.p.pt=0
  s.echo=undefined;s.b.parry=undefined;s.effects.length=0
  this.pool.clear(s)
  this.sound(s.b.dead?'quest-clear':'quest-failed')
  return true
 }
 private buffer=new Set<Input['pressed'][number]>()
 private fraction=0
 // Wall clock for records and playback. step() remains a deterministic simulation tick.
 advance(input:Input=emptyInput(),seconds=STEP){
  const s=this.s
  if(s.outcome)return
  s.elapsed+=seconds
  if(input.lock)s.lock=!s.lock
  for(const k of input.pressed)this.buffer.add(k)
  const frozen=Math.min(seconds,s.stop)
  s.stop-=frozen
  const slow=Math.min(s.slow,seconds-frozen)
  s.slow-=slow
  this.fraction+=seconds-frozen-slow*.54
  while(this.fraction+1e-8>=STEP&&!s.outcome){
    this.fraction-=STEP
    this.step({...input,lock:false,pressed:[...this.buffer]})
    this.buffer.clear()
  }
 }
 step(input:Input=emptyInput(),dt=STEP){
  const s=this.s
  if(s.outcome||this.end())return
  s.time+=dt
  const decay=(n:number)=>n-dt<1e-8?0:n-dt
  s.p.invincible=decay(s.p.invincible);s.switchCd=decay(s.switchCd)
  s.mark=decay(s.mark);s.analysis=decay(s.analysis);s.chain=decay(s.chain)
  if(!s.chain)s.stacks=0
  s.tripleCd=decay(s.tripleCd);s.impact=decay(s.impact);s.pulse=decay(s.pulse)
  expireLinks(s)
  if(s.echo){
   s.echo.life=decay(s.echo.life)
   s.echo.phase=Math.min(1,s.echo.phase+dt)
   s.echo.pt=(s.echo.pt??0)+dt
   if(!s.echo.life)s.echo=undefined
  }
  for(let i=s.effects.length-1;i>=0;i--){
   const e=s.effects[i];e.age=(e.age??0)+dt
   if(e.age>=e.life)s.effects.splice(i,1)
  }
  if(input.lock)s.lock=!s.lock
  this.player.update(dt,input,()=>this.relay.update(input))
  if(this.end())return
  this.pool.update(this,dt)
  if(this.end())return
  if(s.tutorial){
   if(s.tutorial===1&&s.log.some(l=>l.kind==='damage'))s.tutorial++
   else if(s.tutorial===2&&(s.p.pose==='dodge'||s.p.pose==='guard'))s.tutorial++
   else if(s.tutorial===3&&s.turn>0)s.tutorial++
   else if(s.tutorial===4&&s.chargeSpent>=300)s.tutorial++
   else if(s.tutorial===5&&s.terminalCount)s.tutorial++
   else if(s.tutorial===6&&s.counters)s.tutorial++
   else if(s.tutorial===7&&s.parries)s.tutorial++
   else if(s.tutorial===8&&s.b.down>0)s.tutorial++
   s.options.enemyOff=s.tutorial<6
  }
  this.boss.update(dt)
  bound(s.p,s.field,.44)
  if(s.options.infiniteStamina)s.p.stamina=100
  this.end()
 }
}
