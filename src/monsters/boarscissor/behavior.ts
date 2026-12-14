import {mix,offset,smooth,unit,type Species} from '../../modules/attacks/timeline'

const clawMoves=['snap','slam','grab','dig','push','shield','combo','charge']
const earth=0xe89d61

export const behavior:Species={
  weights(g,{d,edge,retreat,lateral,pressure,shooting,chained}){
    const far=d>4.1, melee=d<4.3, canCharge=edge>1.9||d>5, swing=Math.abs(lateral)>1.8
    return {
      rush:far&&canCharge&&d<16 ? 1.7+retreat*.14 : 0,
      charge:d>6&&d<17&&canCharge&&g.s.time>7 ? 1.6+shooting*.25 : 0,
      lift:melee?1.25:0,tusk:melee?(swing?2.35:1.4):0,
      snap:melee?1.45:0,slam:d<5.2?1.4+pressure*.26:0,
      push:melee&&edge>2?1.16:0,grab:melee&&edge>3&&!chained?.96:0,
      dig:d>3&&d<9.8?1.48:0,combo:d<4.45&&!chained&&g.s.time>5?1.64:0,
      shield:g.s.time>7&&d<12?Math.min(2.35,.32+pressure*.44+shooting*.38):0,
    }
  },
  prepare(c){
    if(c.id==='rush')c.plan(14,1.2)
    if(c.id==='charge')c.plan(15,-2.67)
  },
  pose(c){
    if(c.id==='rush')c.travel(smooth(c.u))
    if(c.id==='charge')c.travel(smooth(c.u/.67))
    if(c.id==='shield')c.b.shield=c.active?c.move.active-c.a:0
    c.keyframe(.45,.65)
  },
  body(b){
    // The procedural shoulder solver and the contact proxy share the same
    // local release target. Combo delays the claw until after its first hit.
    const u=unit(b.timer/(b.duration||1)), winding=b.stage==='windup', active=b.stage==='active'
    const clock=winding?u-1:active?u:1+u
    const late=b.attack==='combo'||b.attack==='charge'
    const reach=late?smooth((clock-.39)/.345):smooth((clock+.17)/.205)
    const blend=clawMoves.includes(b.attack)?winding?smooth(u/.79):active?1:1-smooth((u-.05)/.85):0
    let x=b.attack==='push'?mix(-.75,1.24,smooth((clock+.07)/.87)):-.55
    let z=2.78
    if(b.attack==='shield'){x=-.28;z=2.63}
    else{x=mix(-2.86,x,reach);z=mix(.91,z,reach)}
    x=mix(-2.86,x,blend);z=mix(.28,z,blend)
    const part=(i:number,dx:number,dz:number,r:number)=>Object.assign(
      b.parts[i]??={x:0,z:0,r},offset(b,b.yaw,dx,dz))
    part(0,0,0,1.29)
    part(1,.34,1.34,.99)
    part(2,1.69,.45,.67)
    part(3,x,z,1.16)
    part(4,x*.56-.33,z*.55,.66)
  },
  strike(c){
    const {id,b}=c
    if(id==='shield'){
      if(c.active)c.disc(b,3.46,0x67d3f9,c.yaw,Math.PI*2/3)
      return
    }
    if(c.r>0)return
    const claw=c.step(2.78,-.55),snout=c.step(1.85,.3)
    c.sound(id==='rush'||id==='charge'?'beast-rush':id==='slam'||id==='dig'?'earth-slam':'beast-swipe')
    if(id==='rush'||id==='charge'){
      if(c.winding){
        c.path(c.start,c.step(c.length+2.4),2.8)
        if(id==='charge')c.disc(c.step(c.length+2.78,-.55),1.8)
      }else{
        const finishing=id==='charge'&&c.u>.69
        if(finishing)c.burst(b.parts[3],1.85)
        else if(c.paint)c.orb(b.parts[1],.35,.38,earth)
        c.hit(finishing?c.circle(b.parts[3],1.8):c.circle(b.parts[1],1.32)||c.circle(b,1.23),
          'primary',c.move.damage,{knockback:3.1})
      }
    }else if(id==='dig'){
      if(c.winding)c.path(c.step(1),c.step(9.35),2.55)
      else{
        const p=c.step(1.4+c.u*7.5)
        if(c.paint)c.g.fx({kind:'burst',...p,radius:1.2,color:earth,life:.32})
        c.hit(c.circle(p,1.3))
      }
    }else if(id==='tusk'||id==='combo'){
      if(c.winding)c.disc(c.start,3.55,0xff7b3c,c.yaw,2.95)
      else if(c.a<.32){
        c.burst(snout,1.1)
        c.hit(c.fan(c.start,3.55,c.yaw,2.95),'tusk')
      }
      if(id==='combo'&&c.active){
        if(c.u<.7)c.disc(claw,1.75)
        else{
          if(c.once('follow'))c.g.sound('beast-swipe')
          c.burst(claw,1.5,earth,'claw')
          c.hit(c.circle(b.parts[3],1.75),'claw',30)
        }
      }
    }else if(id==='push'){
      if(c.winding)c.path(c.step(2.78,-.75),c.step(2.78,1.24),3.25)
      else c.hit(c.circle(b.parts[3],1.62),'claw',30,{knockback:4.7})
    }else{
      const lift=id==='lift', slam=id==='slam',grab=id==='grab'
      const p=lift?snout:claw,r=lift?1.8:slam?2.55:grab?1.42:1.65
      if(c.winding)c.disc(p,r)
      else{
        c.burst(p,r,earth)
        c.hit(c.circle(p,r),'claw',c.move.damage,{grab,knockback:grab?6:lift?2.6:1.1})
      }
    }
  }
}
