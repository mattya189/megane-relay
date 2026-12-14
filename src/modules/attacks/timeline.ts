import type { Attack, Boss, Game, Monster, Vec, Hurt } from '../../types'
import {bound,clamp,distance,forward,wrap,yawTo} from '../../core/math'

export const unit=(t:number)=>clamp(t,0,1)
export function smooth(t:number) { const u=unit(t);return u*u*(3-2*u) }
export const mix=(l:number,r:number,u:number)=>l+(r-l)*u
export const at=(p:Vec)=>({x:p.x,z:p.z})
export const offset=(p:Vec,yaw:number,x:number,z:number)=>({
  x:p.x+Math.cos(yaw)*x+Math.sin(yaw)*z,
  z:p.z+Math.cos(yaw)*z-Math.sin(yaw)*x,
})

/** Project the exact centroids used by the associated GLB animation. */
export function sample(b:Boss, poses:Record<string,number[][]>, radii:readonly number[]) {
  const track=poses[b.pose]??poses.Idle
  const frame=unit(b.phase)*(track.length-1)
  const l=Math.floor(frame),a=track[l],v=track[Math.min(track.length-1,l+1)],d=frame-l
  const c=Math.cos(b.yaw)*.01,s=Math.sin(b.yaw)*.01
  for(let j=0;j<radii.length;j++){
    const x=mix(a[2*j],v[2*j],d),z=mix(a[2*j+1],v[2*j+1],d)
    const p=b.parts[j]??={x:0,z:0,r:0}
    p.x=b.x+c*x+s*z;p.z=b.z+c*z-s*x;p.r=radii[j]
  }
}

export function segmentDistance(p:Vec,a:Vec,b:Vec) {
  const x=b.x-a.x,z=b.z-a.z
  const f=unit(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1))
  return Math.hypot(p.x-a.x-f*x,p.z-a.z-f*z)
}

export interface Cues {
  d:number; yaw:number; angle:number; edge:number; retreat:number; lateral:number
  pressure:number; shooting:number; sinceSwap:number; chained:boolean
}
export interface Species {
  /** Desirability by move id. Zero excludes a move. */
  weights:(g:Game,c:Cues)=>Record<string,number>
  prepare?:(cast:Cast)=>void
  /** Pose first, then update hurtboxes, then resolve the footprints. */
  pose:(c:Cast)=>void
  body:(b:Boss)=>void
  strike:(c:Cast)=>void
  idle?:(g:Game,moving:boolean,t:number)=>void
  chain?:Record<string,readonly string[]>
}

export type Hazard={a:Vec;b:Vec;radius:number;life:number;next:number;damage:number;color:number;paint:number}
export const warnColor=0xff583b
export const gold=0xffc04a

/** A cast snapshots aim at windup. Displacement after that point never adjusts
 * a strike. Timed subhits get distinct IDs, but one contact per timed subhit. */
export class Cast {
  readonly b:Boss
  readonly id:string
  readonly start:Vec
  readonly target:Vec
  readonly distance:number
  readonly uid:string
  readonly initialYaw:number
  yaw:number
  length=0
  t=0
  prev=-1
  events=new Set<string>()
  /** Time since the end of windup, negative until the strike. */
  get a(){return this.t-this.move.windup}
  get u(){return unit(this.a/this.move.active)}
  get w(){return unit(this.t/this.move.windup)}
  get r(){return unit((this.a-this.move.active)/this.move.recovery)}
  get winding(){return this.a<0}
  get active(){return this.a>=0 && this.a<this.move.active}
  get done(){return this.a>=this.move.active+this.move.recovery}
  get p(){return this.g.s.p}
  get flame(){return this.b.black?0xd10a38:0xffb455}
  paint=true
  constructor(readonly g:Game,readonly def:Monster,readonly move:Attack,
    readonly hazards:Hazard[],yaw:number){
    this.b=g.s.b;this.start=at(this.b);this.target=at(this.p)
    this.distance=distance(this.b,this.p);this.initialYaw=this.b.yaw;this.yaw=yaw
    this.uid=g.uid();this.id=move.id
  }
  tick(dt:number){
    const b=this.b, m=this.move
    this.prev=this.t;this.t+=dt
    this.paint=this.prev<=0||Math.floor(this.prev*15)!==Math.floor(this.t*15)||this.prev<m.windup&&this.a>=0
    b.stage=this.winding?'windup':this.active?'active':'recovery'
    b.timer=this.winding?this.t:this.active?this.a:this.a-m.active
    b.duration=this.winding?m.windup:this.active?m.active:m.recovery
    b.move=m.name;b.attack=m.id
    b.warning=this.winding||this.active ? m.name : ''
    b.yaw=this.initialYaw+wrap(this.yaw-this.initialYaw)*smooth(this.w*2)
    this.clip(m.clip,(this.t)/(m.windup+m.active+m.recovery))
  }
  clip(name:string,u:number){this.b.pose=name;this.b.phase=unit(u)}
  /** Match the impact frame of a nonuniform animation to windup, active and recovery. */
  keyframe(impact:number,release:number){
    this.clip(this.move.clip,this.winding?impact*this.w:this.active?mix(impact,release,this.u):mix(release,1,this.r))
  }
  step(front:number,side=0){return offset(this.start,this.yaw,side,front)}
  once(key:string){
    if(this.events.has(key))return false
    this.events.add(key);return true
  }
  sound(name:string){if(this.active&&this.once('sfx'))this.g.sound(name)}
  plan(max:number,overrun=1){
    const f=this.g.s.field
    this.length=clamp(this.distance+overrun,0,max)
    const end=this.step(this.length)
    bound(end,f,this.def.radius+.28)
    // The end stays collinear with the advertised direction, including at corners.
    const clip=()=>{const p=this.step(this.length);bound(p,f,this.def.radius+.28);return distance(p,this.step(this.length))>.001}
    if(distance(end,this.step(this.length))>.001){
      let low=0,high=this.length
      for(let i=0;i<10;i++){this.length=(low+high)/2;if(clip())high=this.length;else low=this.length}
      this.length=low
    }
  }
  travel(fraction:number){Object.assign(this.b,this.step(this.length*unit(fraction)))}
  /** The player position is a centre. Add a small foot radius only at impact. */
  hit(touches:boolean,key='primary',damage=this.move.damage,options:Partial<Hurt>={}){
    if(!this.active||!touches||damage<=0||!this.once('hit-'+key))return false
    return this.g.hurt({id:this.uid+'-'+key,cast:this.uid,name:this.move.name,damage,origin:at(this.b),...options})
  }
  private test(shape:(v:Vec)=>boolean){
    const p=this.p
    return shape(p)||!!(p.pose==='dodge'&&(p.pt??0)<=.2&&p.evadeOrigin&&shape(p.evadeOrigin))
  }
  circle(p:Vec,r:number){return this.test(v=>distance(v,p)<=r+.24)}
  line(a:Vec,b:Vec,width:number){return this.test(v=>segmentDistance(v,a,b)<=.5*width+.24)}
  fan(p:Vec,r:number,yaw:number,arc:number){return this.test(v=>distance(v,p)<=r+.24&&Math.abs(wrap(yawTo(p,v)-yaw))<=arc/2+.035)}
  shell(p:Vec,r:number,width:number){return this.test(v=>Math.abs(distance(p,v)-r)<width*.5+.24)}
  disc(p:Vec,r:number,color=warnColor,yaw?:number,arc?:number){
    if(this.paint)this.g.fx({kind:'warn',...at(p),radius:r,color,life:.11,yaw,arc,owner:this.uid})
  }
  path(a:Vec,b:Vec,width:number,color=warnColor,beam=false){
    if(this.paint)this.g.fx({kind:beam?'beam':'line',...at(a),end:at(b),width,color,radius:width/2,life:.11,owner:this.uid})
  }
  ring(p:Vec,r:number,color=warnColor,width=.36){
    if(this.paint)this.g.fx({kind:'ring',...at(p),radius:r,color,width,life:.11,owner:this.uid})
  }
  orb(p:Vec,r:number,y:number,color=gold){
    if(this.paint)this.g.fx({kind:'orb',...at(p),radius:r,color,y,life:.11,owner:this.uid})
  }
  burst(p:Vec,r:number,color=gold,key='burst'){
    if(this.once('fx-'+key))this.g.fx({kind:'burst',...at(p),radius:r,color,life:.44})
  }
  burn(a:Vec,b:Vec,radius:number,key='fire',life=1.48){
    if(this.once('burn-'+key))this.hazards.push({
      a:at(a),b:at(b),radius,life:life*(this.b.black?2.65:1),next:.64,damage:6,color:this.flame,paint:0
    })
  }
}

export function tickHazards(g:Game,zones:Hazard[],dt:number){
  let dealt=false
  for(let i=zones.length-1;i>=0;i--){
    const z=zones[i]
    z.life-=dt;z.paint-=dt;z.next-=dt
    if(z.life<=0){zones.splice(i,1);continue}
    if(z.paint<=0){
      z.paint=.1
      const spot=distance(z.a,z.b)<.08
      g.fx({kind:spot?'warn':'line',...at(z.a),radius:z.radius,end:spot?undefined:z.b,width:z.radius*2,color:z.color,life:.16})
      g.fx({kind:'burst',...forward(z.a,yawTo(z.a,z.b),distance(z.a,z.b)*((z.life*2.3)%1)),radius:z.radius*.57,life:.25,color:z.color})
    }
    if(z.next<=0&&segmentDistance(g.s.p,z.a,z.b)<z.radius){
      z.next=.88
      if(!dealt){g.hurt({id:g.uid(),persistent:true,name:'残り火',damage:z.damage,origin:z.a,knockback:0});dealt=true}
    }
  }
}
