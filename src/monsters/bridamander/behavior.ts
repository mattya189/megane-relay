import {distance,forward} from '../../core/math'
import {mix,sample,smooth,unit,type Species} from '../../modules/attacks/timeline'
import tracks from './tracks.json'

// Pelvis, spine, chest, jaw, four feet, seven tail joints, three FX sockets.
const radii=[1.31,1.33,1.3,1.04,.79,.79,.76,.76,.84,.71,.64,.58,.54,.57,1.05]
const hot=0xffdf84

export const behavior:Species={
  weights(g,{d,angle,lateral,pressure,shooting,retreat,edge,chained}){
    const rage=g.s.b.black, flank=Math.abs(angle)>.82, swift=Math.abs(lateral)>1.7
    return {
      bite:d>=1.6&&d<5.87?1.72:0,stomp:d<5?1.58+pressure*.25:0,
      tail:d>2.2&&d<8.81&&Math.abs(angle)>1.65?3.35:0,
      tackle:d>4.7&&d<12.5&&edge>1?1.58:0,
      aisle:d>6&&d<19.8?1.61+retreat*.11:0,
      kiss:d>4.13&&d<=20?1.4+shooting*.2:0,
      bouquet:d<21?1.17+shooting*.25:0,rings:d<13.8?1.45:0,
      veil:d>2.3&&d<11&&flank?2.6:0,
      petals:d<18?(swift?2.25:1.46):0,
      bells:d<10?1.37+pressure*.16:0,
      vow:!g.s.contract&&d<14&&g.s.time>5&&!chained?3.55:0,
      finale:rage&&d<16.5&&!chained?3.61:0,
      black:g.s.b.hp<=g.s.b.maxHp*.5&&!rage?100:0
    }
  },
  chain:{aisle:['bells','tail','rings'],bouquet:['kiss','aisle'],petals:['rings','bite'],stomp:['bite','veil'],vow:['petals','rings'],black:['finale']},
  prepare(c){
    if(c.id==='tackle')c.plan(9.35,.8)
    if(c.id==='aisle')c.plan(17,.36)
    if(c.id==='tail')c.yaw-=Math.PI-.22
    if(c.id==='veil')c.yaw+=c.initialYaw>c.yaw?Math.PI/2:-Math.PI/2
    if(c.id==='stomp')c.yaw-=.57
  },
  pose(c){
    const {id,w,u,r}=c
    if(id==='bite')c.keyframe(.43,.65)
    else if(id==='stomp')c.keyframe(.55,.69)
    else if(id==='tail')c.keyframe(.33,.63)
    else if(id==='tackle'){c.keyframe(.36,.71);c.travel(smooth(u))}
    else if(id==='aisle'||id==='kiss'||id==='finale'){
      if(c.winding)c.clip(id==='aisle'?'AisleReady':id==='kiss'?'BreathReady':'FinaleReady',w)
      else c.clip(c.move.clip,c.active?.76*u:.76+.24*r)
      if(id==='aisle')c.travel(smooth(u))
    }else if(id==='black'&&c.a>=0)c.b.black=true
    else if(id==='bouquet')c.keyframe(.72,.8)
    else c.keyframe(.42,.74)
  },
  body(b){
    sample(b,tracks,radii)
    const neck=b.parts[15]??={x:0,z:0,r:1.04}
    neck.x=(b.parts[2].x+b.parts[3].x)/2;neck.z=(b.parts[2].z+b.parts[3].z)/2
  },
  strike(c){
    const {b,id,g}=c
    if(c.r>0)return
    const {parts}=b, rose=parts[14], color=c.flame
    if(id==='vow'){
      if(c.winding){
        c.ring(b,4,hot);c.ring(b,10,hot)
      }else if(c.once('oath')){
        g.s.contract=10;c.burst(b,4,color);g.info('永焔の婚約　4〜10mを保て')
        g.sound('shockwave')
      }
      return
    }
    if(id==='black'){
      if(c.active){c.sound('beast-spin');c.burst(b,5.6,0xad0b28)}
      return
    }
    if(id==='bite'||id==='stomp'||id==='bells'){
      const bite=id==='bite',stomp=id==='stomp'
      const p=bite?c.step(3.92):stomp?c.step(2.07,1.61):c.step(3.2)
      const r=bite?1.86:stomp?2.46:6.6
      if(c.winding)c.disc(p,r)
      else{
        c.sound(bite?'beast-swipe':stomp?'earth-slam':'shockwave')
        c.burst(p,r,color)
        if(!bite)c.ring(p,r,color)
        c.hit(c.circle(bite?parts[3]:stomp?parts[4]:p,r))
      }
      return
    }
    if(id==='tail'){
      if(c.winding)c.disc(b,8.52,0xfd6742,c.yaw+Math.PI-.24,1.79)
      else{
        c.sound('beast-swipe')
        c.orb(rose,.73,1.47,color)
        for(let i=8;i<=14;i++)c.hit(c.circle(parts[i],parts[i].r+.38))
      }
      return
    }
    if(id==='tackle'||id==='aisle'){
      const aisle=id==='aisle',width=aisle?4.37:3.82,end=c.step(c.length+3.91)
      if(c.winding)c.path(c.start,end,width)
      else{
        c.sound('beast-rush')
        if(aisle)c.path(c.start,parts[3],width,color)
        c.hit(c.line(b,parts[3],width),'primary',c.move.damage,{knockback:3.69})
        if(c.u>.91&&aisle)c.burn(c.start,end,b.black?2.2:1.6)
      }
      return
    }
    if(id==='kiss'||id==='veil'){
      const kiss=id==='kiss'
      const sides=kiss?[0]:[-1,1]
      for(const side of sides){
        const start=kiss?c.step(4.23):c.step(-.66,side*2.25)
        const end=kiss?c.step(19.25):c.step(-.46,side*11.4)
        const width=kiss?3.93:4.35
        if(c.winding)c.path(start,end,width)
        else{
          c.sound('breath-fire')
          c.path(start,end,width,color,true)
          c.hit(c.line(start,end,width))
          if(c.u>.88&&b.black)c.burn(start,end,1.37,'fire'+side,1.16)
        }
      }
      return
    }
    if(id==='bouquet'){
      const r=b.black?3.65:3.05
      if(c.winding){
        c.disc(c.target,r)
        if(c.w>.29){
          const q=unit((c.w-.29)/.71)
          c.orb({x:mix(rose.x,c.target.x,q),z:mix(rose.z,c.target.z,q)},.72,1.6*(1-q)+6*Math.sin(Math.PI*q),color)
        }
      }else{
        c.sound('earth-slam')
        c.burst(c.target,r,color)
        c.hit(c.circle(c.target,r))
        c.burn(c.target,c.target,r*.84)
      }
      return
    }
    if(id==='petals'){
      const count=b.black?9:7
      for(let i=0;i<count;i++){
        const point=i===0?c.target:forward(c.target,c.yaw+i*2*Math.PI/(count-1),4.9)
        const delay=.53*i/count
        if(c.a<delay){
          c.disc(point,1.73)
          if(c.a>delay-.65)c.orb(point,.29,(delay-c.a)*10,color)
        }else if(c.a<delay+.24){
          c.sound('air-pressure')
          c.burst(point,1.77,color,String(i))
          c.hit(c.circle(point,1.73))
          if(b.black&&i%2===0)c.burn(point,point,1.22,'petal'+i,.97)
        }
      }
      return
    }
    if(id==='rings'||id==='finale'){
      const double=id==='finale'
      if(c.winding){
        c.ring(b,1.46,color)
        if(double)c.ring(b,16,color)
      }else{
        const radius=1.46+c.u*(double?14.5:12.3)
        c.sound('shockwave')
        c.ring(b,radius,color,.97)
        c.hit(c.shell(b,radius,.97))
        // Both fronts share a contact ID. Crossing both never doubles the finisher.
        if(double){c.ring(b,17.43-radius,0xff2332,.97);c.hit(c.shell(b,17.43-radius,.97))}
      }
    }
  }
}
