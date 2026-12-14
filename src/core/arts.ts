import type {Art,Vec,State} from '../types'
import {monsters} from '../registry'
import type {PlayerController} from './player'
import {bound,clamp,distance,forward,yawTo} from './math'
import {segmentDistance} from '../modules/attacks/timeline'
import {record} from './points'

function unsafe(s:State,to:Vec){
  const d=distance(to,s.b)
  if(d<monsters[s.b.id].radius+.43||s.contract>0&&(d<4.2||d>9.8))return true
  // Lock automatic movement during enemy telegraphs. Ground hazards can outlast a cast.
  if(s.b.stage==='windup'||s.b.stage==='active')return true
  return s.effects.some(e=>e.kind==='warn'&&distance(to,e)<e.radius+.52||
    (e.kind==='line'||e.kind==='beam')&&e.end&&segmentDistance(to,e,e.end)<(e.width??e.radius)*.5+.52)
}

function destination(c:PlayerController,art:Art){
  const {p,b,s}=c,target=c.target(p),yaw=yawTo(p,target)
  const gap=distance(p,target)-target.r
  let to=forward(p,yaw,clamp(gap-1.12,0,art.dash))
  const margin=monsters[b.id].radius+1.1
  if(art.style==='pierce')to=forward(p,yawTo(b,p),clamp(7-distance(p,b),0,art.dash))
  if(art.style==='draw'||art.style==='flank'){
    const across=forward(b,yawTo(b,p)+(art.style==='flank'?1.72:Math.PI),margin)
    if(distance(p,across)<=art.dash)to=across
  }
  bound(to,s.field,.58)
  if(unsafe(s,to))return {x:p.x,z:p.z}
  return to
}

/** One cast budget for a full volley. Launched payloads retain their original turn. */
export function perform(c:PlayerController,kind:'entry'|'counter'){
  const {p,s,g}=c,art=c.data.relay[kind]
  const {style,color,range,power,name,hits=1}=art
  const origin={x:p.x,z:p.z},to=destination(c,art)
  const ranged=['pierce','scatter','fire','toxin'].includes(style)
  const src={name,turn:s.turn,owner:p.id,cast:g.uid(),from:origin,kind,ranged,exact:true,
    gain:kind==='counter'?.48:0,flow:{gainCap:65,stop:kind==='counter'?.058:.092}}
  const entry=kind==='entry'
  if(!entry){s.counters++;s.counterUntil=0}
  record(s,'info',name,0)
  const aim=c.target(p)
  p.yaw=yawTo(p,aim)
  const duration=entry?.26:.37,land=entry?.12:.155
  if(style==='fire')for(const r of [1.9,2.65])c.fx('ring',origin,color,r,.34)
  if(style==='draw'||style==='flank')c.fx('beam',p,color,.14,.23,to)
  if(art.voice)g.sound(art.voice)
  c.start({name,clip:art.clip,duration,pose:'skill',windup:land,active:.065,release:land,
    windows:{attack:land+.035,skill:land+.035,dodge:land,guard:land,move:land+.03,swap:land,quick:land},
    onStep(t,prev){
      if(prev>=land)return
      const u=1-(1-clamp(t/land,0,1))**2
      if(!unsafe(s,to)){
        p.x=origin.x+(to.x-origin.x)*u;p.z=origin.z+(to.z-origin.z)*u
      }
      if(t<land)return
      const target=c.target(p)
      p.yaw=yawTo(p,target);src.from={x:p.x,z:p.z}
      g.sound(art.sound)
      if(!ranged){
        c.fx('slash',p,color,range,.23,undefined,p.yaw)
        if(style==='bite')c.fx('slash',p,color,range*.9,.2,undefined,p.yaw+2.75)
        if(style==='cleave'||style==='bite')c.fx('blast',forward(p,p.yaw,1.2),color,2.7,.32)
        if(c.contact(range,2.8)||style==='draw'&&c.ray(origin,p,.8))c.hit(src,power)
        return
      }
      if(style==='pierce'){
        const end=forward(p,p.yaw,range)
        c.fx('beam',p,color,.21,.19,c.ray(p,end,.18)??end)
        if(c.ray(p,end,.18))c.hit(src,power)
        return
      }
      if(style==='scatter'){
        const center=forward(p,p.yaw,Math.min(range,distance(p,target)))
        let i=0,age=0
        c.task(dt=>{
          age+=dt
          if(age>=i*.072){
            const at=forward(center,i*2.4,i===0?0:1.28)
            c.fx('blast',at,color,1.76,.27)
            if(c.contact(1.76,6.29,at))c.hit(src,Math.round(power/hits))
            i++
          }
          return i<hits
        })
        return
      }
      const poison=style==='toxin'&&entry
      const direction=p.yaw
      for(let i=0;i<hits;i++){
        p.yaw=direction+(i-(hits-1)/2)*.055
        c.projectile(src,poison?74:Math.round(power/hits),entry?24:36,range,entry?.66:.23,color,(_,at)=>{
          if(!poison)return
          let pulses=0,age=0
          c.fx('warn',at,color,2.9,2.1)
          c.task(dt=>{
            age+=dt
            if(age>=(pulses+1)*.5){
              pulses++;c.fx('ring',at,color,2.9,.32)
              if(c.contact(2.9,6.29,at))c.hit({...src,from:at},15)
            }
            return pulses<4
          })
        },false,entry?2.65:.6)
      }
      p.yaw=direction
    }})
}
