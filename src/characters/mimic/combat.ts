import type { Kit,PlayerController } from '../../core/player'
import { lastCharge,pointRules } from '../policies'
import { megane,meganeColors,meganePoison,meganeHealing,mimicGuardWindow,mimicWeapon,mimicCharge,
  mimicVolley,routeCast,routeLeap,spec,contacts,jumps,holdThreshold,type Opening,type BiteMove } from './moves'
import { mimicHealRiskCap } from '../solo-close-risk'
import { distance } from '../../core/math'

function bite(c:PlayerController,key:'third'|'sub',move:BiteMove){
  const m=spec[move]
  if(!c.stamina(m.cost))return
  if(key==='third')c.lock(key)
  c.aim()
  const src=c.source(key,m.label)
  const hits=new Set<number>()
  c.start({name:m.label,duration:m.duration,release:contacts[move].at(-1)?.[1],pose:'skill',clip:move,onStep(t,prev){
    if(move==='leap'||move==='low'||move==='revenge'){
      const j=jumps[move]
      if(!c.s.controls.approach||!c.contact(.74))c.travel(t,prev,j.distance,j.from,j.to)
    }
    contacts[move].forEach(([start,end,power],i)=>{
      if(hits.has(i)||t<start||prev>end)return
      const reach=move==='sweep'?2.5:2,arc=move==='sweep'?3.84:1.28
      if(prev<start){c.fx('slash',c.p,0x9be6d7,reach,end-start,undefined,c.p.yaw,arc);c.g.sound('mimic-snap')}
      if(c.contact(reach,arc)){hits.add(i);c.hit({...src,from:{x:c.p.x,z:c.p.z}},power)}
    })
  }})
}
export default {
  guardWindow:mimicGuardWindow,repeat:['attack','main'],
  guard(c){c.g.gain(pointRules.mimic.guard,'ジャストガード')},
  status(c){return '次は'+megane[meganeColors[c.vars.color||0]].label+'  '+(mimicVolley-(c.vars.volley||0))+'発'},
  view(c,key,v){
    const opening=c.last as Opening
    if(key==='main'){
      v.name=spec[routeCast(opening)].label
      if(c.meter>=v.cost!&&c.meter<2*v.cost!)v.amount='全て'
    }
    if(key==='third')v.name=spec[routeLeap(opening)].label
  },
  run(c,key){
    const opening=c.last as Opening
    if(key==='attack'){
      if(!c.stamina(5))return
      const i=c.combo,move=mimicWeapon.swings[i]
      c.swing(move,c.source(key,'噛みつき'),2,0xffd895,{combo:i,arc:1.28,sound:'mimic-snap',next:'bite',confirmed:true,chain:true,link:move.windup+move.active})
    }else if(key==='sub'){
      if(opening==='heavy'&&c.frame)return
      if(opening==='bite'&&!c.held.includes(key))return bite(c,key,'double')
      if(!c.stamina(12))return
      c.charge(key,'大噛みつき',mimicCharge.fullTime,1.1,t=>{
        if(opening==='bite'&&t<holdThreshold){
          if(!c.s.options.infiniteStamina)c.p.stamina=Math.min(100,c.p.stamina+12)
          bite(c,key,'double');return
        }
        const boost=t+1e-8>=mimicCharge.fullTime?mimicCharge.fullPower:t+1e-8>=mimicCharge.partialTime?mimicCharge.partialPower:1
        const src=c.source(key,'大噛みつき')
        if(boost>1)src.charge=boost===mimicCharge.fullPower?1:.5
        c.swing(mimicWeapon.charge,src,2,0xffd895,{combo:3,arc:1.28,boost,next:'heavy',confirmed:true,link:.4,sound:'mimic-snap'})
      },undefined,mimicCharge.autoReleaseTime)
    }else if(key==='third'){
      if(opening!=='heavy'||!c.frame)bite(c,key,routeLeap(opening))
    }else{
      const cost=lastCharge(c.meter,c.data.skills.main.cost!)
      if(!cost)return
      c.aim()
      const vars=c.vars
      const id=meganeColors[vars.color||0],spirit=megane[id],move=routeCast(opening)
      const src=c.source(key,'メガネ様・'+spirit.label,0,true)
      c.g.spend(cost,spec[move].label)
      vars.color=((vars.color||0)+1)%meganeColors.length
      vars.volley=((vars.volley||0)+1)%mimicVolley
      if(!vars.volley)c.lock(key)
      c.start({name:spec[move].label,pose:'skill',clip:move,duration:spec[move].duration,release:spec[move].release,windows:{attack:spec[move].duration,skill:spec[move].duration},interruptible:false,onStep(t,prev){
        if(t<spec[move].release||prev>=spec[move].release)return
        c.g.sound('mimic-launch')
        c.projectile(src,spirit.burstDamage,age=>7+15*Math.min(1,age/.35)+(move==='assault'?2.8*Math.max(0,1-age/.35):0),95,.32,spirit.color,(dealt,at)=>{
          c.fx('blast',at,spirit.color,1.85,.36)
          if(id==='green'){
            const part=c.target(src.from!)
            c.heal(Math.min(mimicHealRiskCap(distance(src.from!,part)-part.r),Math.round(dealt*meganeHealing.fraction)))
          }
          if(id==='purple'){
            const generation=vars.poison=(vars.poison||0)+1
            let left:number=meganePoison.ticks,next=c.now+meganePoison.interval
            c.task(()=>{
              if(vars.poison!==generation)return false
              if(c.now+1e-8>=next){
                c.hit({...src,name:'メガネ様・毒'},meganePoison.damage)
                c.fx('ring',c.b,spirit.color,1.1,.4)
                next+=meganePoison.interval;left--
              }
              return left>0
            })
          }
        },true)
      }})
    }
  }
} satisfies Kit
