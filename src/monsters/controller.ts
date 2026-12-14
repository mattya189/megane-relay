import type {Attack, Game, Monster} from '../types'
import {monsters} from '../registry'
import {bound,clamp,distance,forward,wrap,yawTo} from '../core/math'
import {at, Cast, tickHazards, type Cues, type Hazard, type Species} from '../modules/attacks/timeline'

/** One instance per encounter, keyed to the active hunter's world pose.
 * No input events, buffered actions or future clip state are visible to the AI.
 */
export class BossController {
  private readonly def:Monster
  private readonly behavior:Species
  private cast?:Cast
  private zones:Hazard[]=[]
  private prevPos
  private pressure=0
  private shooting=0
  private vx=0
  private vz=0
  private lastTurn:number
  private swapAt=-10
  private ready=1.05
  private idleTime=0
  private previous=''
  private recent=new Map<string,number>()
  private chained=false
  private forced=false
  private contractDamage=0
  private contractPaint=0
  private get b(){return this.g.s.b}
  constructor(private g:Game){
    const s=g.s
    this.def=monsters[s.b.id]
    const logic=this.def.behavior??monsters[this.def.base??'']?.behavior
    if(!logic)throw Error('Missing monster behavior: '+s.b.id)
    this.behavior=logic
    this.lastTurn=s.turn
    this.prevPos=at(s.p)
    this.neutral(0,false)
  }
  /** Training commands replace a pending timeline, never stack extra hitboxes. */
  force(id:string){
    const move=this.def.attacks.find(a=>a.id===id)
    if(!move||this.g.s.outcome)return
    if(this.b.down>0)return
    this.b.stun=this.b.stagger=0;this.b.shield=0
    this.chained=false;this.forced=true
    this.start(move,yawTo(this.b,this.g.s.p))
  }
  private start(attack:Attack,yaw:number){
    const cast=new Cast(this.g,this.def,attack,this.zones,yaw)
    this.b.parry=undefined
    this.cast=cast
    this.recent.set(attack.id,this.g.s.time)
    this.behavior.prepare?.(cast)
    cast.tick(0)
    this.behavior.pose(cast)
    this.behavior.body(this.b)
    if(attack.windup>=1.3)this.g.sound('air-pressure')
  }
  private neutral(dt:number,moving:boolean){
    const b=this.b, stage=moving?'walk':'idle'
    if(stage!==b.stage)this.idleTime=0
    this.idleTime+=dt
    b.parry=undefined
    b.warning=b.move=b.attack=''
    b.stage=stage;b.timer=this.idleTime;b.duration=moving?1.48:4.8
    b.pose=moving?'Walk':'Idle';b.phase=(this.idleTime/b.duration)%1
    b.shield=0
    this.behavior.idle?.(this.g,moving,this.idleTime)
    this.behavior.body(b)
  }
  private observe(dt:number){
    const {p,b,turn,time}=this.g.s
    if(this.lastTurn!==turn){this.lastTurn=turn;this.swapAt=time}
    if(dt>0){
      const k=1-Math.exp(-4*dt)
      this.vx+=(clamp((p.x-this.prevPos.x)/dt,-8,8)-this.vx)*k
      this.vz+=(clamp((p.z-this.prevPos.z)/dt,-8,8)-this.vz)*k
    }
    this.prevPos.x=p.x;this.prevPos.z=p.z
    this.pressure*=Math.exp(-dt*.53);this.shooting*=Math.exp(-dt*.46)
    if(b.hit>=.159){
      if(distance(p,b)>6)this.shooting=Math.min(4,this.shooting+.68)
      else this.pressure=Math.min(4,this.pressure+.62)
    }
  }
  private read():Cues{
    const {p,b,time,field}=this.g.s
    const d=distance(p,b),yaw=yawTo(b,p),sn=Math.sin(yaw),cs=Math.cos(yaw)
    return {d,yaw,edge:field.radius-(field.square?Math.max(Math.abs(p.x),Math.abs(p.z)):Math.hypot(p.x,p.z)),
      angle:wrap(yaw-b.yaw),retreat:this.vx*sn+this.vz*cs,lateral:this.vx*cs-this.vz*sn,
      pressure:this.pressure,shooting:this.shooting,chained:this.chained,sinceSwap:time-this.swapAt}
  }
  private choose(c:Cues){
    const weights=this.behavior.weights(this.g,c)
    const chain=this.b.black&&!this.chained?this.behavior.chain?.[this.previous]:undefined
    let pick:Attack|undefined,best=0,continuation=false
    for(const a of this.def.attacks){
      const parryable=this.def.resolve.parry.includes(a.id)
      const weight=(weights[a.id]??0)*(parryable&&c.d<7?(this.def.stars===1?1.42:1.16):1)
      if(weight<=0)continue
      const since=this.g.s.time-(this.recent.get(a.id)??-100)
      const cooldown=a.id==='vow'?17:a.id==='limit'||a.id==='finale'?15:a.id==='shield'?11:0
      if(since<cooldown)continue
      const follows=!!chain?.includes(a.id)
      const score=weight*(.35+.95*this.g.rng())*(follows?2.15:1)*(a.id===this.previous?.09:since<7?.71:1)
      if(score>best){best=score;pick=a;continuation=follows}
    }
    this.chained=continuation
    return pick
  }
  private decide(dt:number){
    const c=this.read(), {b,time,options,field}=this.g.s
    if(options.enemyOff){this.neutral(dt,false);return}
    if(time>=this.ready&&c.sinceSwap>.46){
      const move=this.choose(c)
      if(move){
        // Only lead on approach by a fraction of observed lateral speed.
        const lead=Math.atan2(c.lateral*.14,Math.max(c.d,6))
        this.start(move,c.yaw+lead)
        return
      }
      this.ready=time+.18
    }
    const step=dt*this.def.speed, moving=c.d>this.def.radius+2.55
    b.yaw+=clamp(c.angle,-dt*3.25,dt*3.25)
    if(moving){
      const next=forward(b,c.yaw,Math.min(step,c.d-2))
      bound(next,field,this.def.radius+.28)
      b.x=next.x;b.z=next.z
    }
    this.neutral(dt,moving)
  }
  private contract(dt:number){
    const s=this.g.s
    if(s.contract<=0){s.contractWarning=false;this.contractDamage=0;return}
    s.contract=Math.max(0,s.contract-dt)
    const d=distance(s.b,s.p)
    s.contractWarning=s.contract>0&&(d<4||d>10)
    this.contractPaint-=dt
    if(this.contractPaint<=0){
      this.contractPaint=.1
      for(const radius of [4,10])
        this.g.fx({kind:'ring',...at(s.b),radius,width:.08,color:s.contractWarning?0xff512a:0xffd784,life:.16})
    }
    if(!s.contractWarning){this.contractDamage=0;return}
    this.contractDamage+=dt
    if(this.contractDamage>=1.35){
      this.contractDamage-=1.35
      this.g.hurt({id:this.g.uid(),damage:6,persistent:true,name:'永焔の婚約',origin:at(s.b),unblockable:true,knockback:0})
    }
  }
  // Only the grounded trunk blocks locomotion. A hunter can still pass under
  // raised pincers, the extended tape, a lifted head and the train of the veil.
  private separate(dt:number) {
    const {p,b,field}=this.g.s
    if(p.pose==='dodge'||p.pose==='down'||p.invincible>0)return
    const d=distance(p,b),gap=this.def.radius+.38-d
    if(gap<=0)return
    const yaw=d<1e-4?b.yaw:yawTo(b,p)
    const push=Math.min(gap,dt*12)
    const next=forward(p,yaw,push)
    bound(next,field,.44)
    // Sliding along the wall leaves an exit on either side of a charge.
    if(distance(next,b)-d<push*.46){
      const sign=Math.sin(yaw-(p.yaw??b.yaw))<0?1:-1
      const side=forward(p,yaw+Math.PI*.5*sign,push)
      bound(side,field,.44)
      if(distance(side,b)>distance(next,b)){Object.assign(p,side);return}
    }
    Object.assign(p,next)
  }
  update(dt:number){
    const {b,time,outcome}=this.g.s
    if(outcome||b.hp<=0){
      this.cast=undefined;this.zones.length=0;b.warning='';b.shield=0
      if(b.hp<=0){b.dead=true;b.stage='dead'}
      return
    }
    this.observe(dt)
    this.separate(dt)
    b.hit=Math.max(0,b.hit-dt)
    const cfg=this.def.resolve
    if(b.down>0){
      b.down=Math.max(0,b.down-dt)
      this.cast=undefined;this.forced=false;this.chained=false;this.zones.length=0
      this.neutral(dt,false)
      b.stun=0;b.stage='down';b.warning='崩壊';this.ready=time+.24
      if(b.down<1e-7){b.down=0;b.posture=cfg.max;b.resist=cfg.resist;b.warning=''}
      return
    }
    b.resist=Math.max(0,b.resist-dt)
    this.contract(dt)
    tickHazards(this.g,this.zones,dt)
    if(b.stagger>0){
      b.stagger=Math.max(0,b.stagger-dt)
      this.cast=undefined;this.forced=false;this.chained=false;this.ready=time+.17
      this.neutral(dt,false);b.stage='stagger';b.warning='弾き'
      return
    }
    if(b.stun>0){
      b.stun=Math.max(0,b.stun-dt)
      this.cast=undefined;this.forced=false;this.chained=false;this.ready=time+.4
      this.neutral(dt,false);b.warning='閃光';b.stage='down'
      return
    }
    const cast=this.cast
    if(!cast){this.decide(dt);return}
    cast.tick(dt)
    if(cast.winding&&cfg.parry.includes(cast.id)){
      const open=cast.a>=-cfg.window
      b.parry={uid:cast.uid,open,progress:Math.min(1,cast.t/Math.max(.01,cast.move.windup-cfg.window))}
      if(open&&cast.once('cue')&&this.g.s.controls?.cue)this.g.sound('parry-cue')
    }else b.parry=undefined
    if(cast.done){
      this.previous=this.forced?'':cast.id
      this.forced=false;this.cast=undefined
      this.ready=time+(b.black?.09:cfg.rest)+(cast.move.damage>=40?.18:0)+.13*this.g.rng()
      this.neutral(dt,false)
      return
    }
    this.behavior.pose(cast)
    this.behavior.body(b)
    this.behavior.strike(cast)
  }
}
