import {clamp,forward,wrap} from '../../core/math'
import {mix,sample,smooth,unit,type Species} from '../../modules/attacks/timeline'
import tracks from './tracks.json'

// Every third segment of the 60-node tape plus the two neck joints and jaws.
// Retracted links coincide inside the reel, never stretching a "phantom" capsule.
const radii=[...Array(20).fill(.52),.49,.47,.76]
const head=22
const reel=23
const extension=(d:number)=>clamp((d-2.45)/11.65,.23,1)
const beats=[.315,.385,.49]

export const behavior:Species={
  weights(g,{d,edge,retreat,lateral,pressure,shooting}){
    const fast=Math.abs(lateral)>1.5, near=d<6, inReach=d<=15.25
    return {
      fang:inReach&&!near?1.6+.19*retreat:near&&d>=1.9?.95:0,
      sweep:d>1.35&&d<13?(fast?2.32:1.48):0,
      spiral:d>=2.2&&d<9&&edge>2?1.9+pressure*.25:0,
      rewind:d>3.4&&d<=15?1.31:0,
      hammer:d>1.35&&inReach?1.43+shooting*.21:0,
      roll:d<14&&edge>1.6?(near?1.72:1.24):0,
      triple:d>3&&inReach?1.51:0,
      limit:g.s.b.hp<=g.s.b.maxHp*.5&&inReach?3.2:0,
    }
  },
  prepare(c){
    // At t=2.1 of Spiral the reel lies on one edge of a circle whose centre
    // in the unrotated GLB is approx. 3.8m left and 1.4m forward of the reel.
    if(c.id==='spiral')c.yaw+=1.22
    if(c.id==='roll')c.plan(12.1,2)
    else c.length=c.id==='limit'?1:extension(c.distance)
  },
  idle(g,moving,t){
    const b=g.s.b,d=Math.hypot(g.s.p.x-b.x,g.s.p.z-b.z)
    if(moving&&d>7){b.pose='Reach';b.phase=.38*extension(d)*smooth(t/.56)}
    else {b.pose='Idle';b.phase=(t%3)/3}
  },
  pose(c){
    const {id,b,u,w,r}=c
    if(id==='roll'){
      c.clip('Stow',c.winding?smooth(w):c.active?1:1-smooth(r))
      c.travel(smooth(u))
    }else if(id==='spiral'){
      c.clip('Spiral',c.winding?.19*w:c.active?.19+.81*u:1-smooth(r))
    }else if(id==='sweep'||id==='limit'){
      const half=id==='limit'?1.91:1.04
      // Lock the centre angle at cast start. Sweep the fully extended body
      // through that fixed arc rather than tracking the player's dodges.
      b.yaw=c.initialYaw+wrap(c.yaw-half-c.initialYaw)*smooth(w)+2*half*u
      if(id==='limit'&&r>.32)c.clip('Exhaust',Math.sin(Math.PI*(r-.32)/.68))
      else c.clip('Reach',c.length*(c.winding?smooth(w):c.active?1:1-smooth(r/(id==='limit'?.32:1))))
    }else if(id==='rewind'||id==='hammer'){
      const length=c.length
      c.clip('Reach',length*(c.winding?smooth(w):id==='rewind'?1-smooth(u):1-smooth(r)))
    }else if(id==='triple'){
      const phase=u*3, index=Math.min(2,Math.floor(phase)),part=phase-index
      const peak=beats[index]
      c.clip('Strike',c.winding?.186*w:c.active?.186+(peak-.186)*Math.sin(part*Math.PI):.186*(1-r))
    }else{
      const peak=mix(.214,.448,Math.pow(c.length,.78))
      c.clip('Strike',c.winding?.186*w:c.active?mix(.186,peak,smooth(u)):mix(peak,0,smooth(r)))
    }
  },
  body(b){
    sample(b,tracks,radii)
    Object.assign(b.parts[reel]??={x:0,z:0,r:1.15},{x:b.x,z:b.z})
    Object.assign(b.parts[reel+1]??={x:0,z:0,r:.63},forward(b,b.yaw,-1.48))
  },
  strike(c){
    if(c.r>0)return
    const {b,id}=c, jaw=b.parts[head]
    const reach=3.2+11.65*c.length
    if(c.winding||(id==='hammer'&&c.u<.26)){
      if(id==='sweep'||id==='limit')c.disc(b,reach+.75,0xf94e3b,c.yaw,id==='limit'?3.87:2.15)
      else if(id==='spiral')c.ring(c.step(1.65,-3.96),4.45)
      else if(id==='roll')c.path(c.start,c.step(c.length),2.9)
      else c.path(c.step(1.5),c.step(id==='triple'?15.22:reach),id==='hammer'?2.83:1.9)
      return
    }
    c.sound(id==='hammer'?'earth-slam':id==='roll'||id==='spiral'?'beast-spin':'beast-swipe')
    const touchTape=(radius:number)=>{
      // The centreline bends during Spiral. Test short consecutive links,
      // never the chord between the head and the reel.
      for(let i=1;i<=head;i++){
        if(c.line(b.parts[i-1],b.parts[i],radius*2))return true
      }
      return c.circle(jaw,radius+.23)
    }
    if(id==='roll'){
      c.hit(c.circle(b,1.45))
      c.orb(b,.47,1.8)
    }else if(id==='fang'||id==='rewind'||id==='triple'){
      const i=id==='triple'?Math.min(2,Math.floor(c.u*3)):0
      if(i>0&&c.once('swing'+i))c.g.sound('beast-swipe')
      if(id!=='triple'||(c.u*3-i)<.64)c.hit(c.circle(jaw,1.02),'fang'+i)
      c.orb(jaw,.32,.95,0xff9842)
    }else{
      if(id==='hammer'&&c.once('slam'))for(let i=3;i<=head;i+=4)c.burst(b.parts[i],1.23,0xedb784,'slam'+i)
      if(id==='spiral'||id==='limit')c.orb(jaw,.4,1.15,0xff3032)
      c.hit(touchTape(id==='hammer'?1.29:id==='limit'?.97:.73))
    }
  }
}
