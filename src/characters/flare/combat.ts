import type { Kit } from '../../core/player'
import { forward } from '../../core/math'
import { clamp } from '../weapon'
import { flareCost } from '../policies'
import { boltFarDamage,boltNearDamage,emberHop,flareSpells,quickSpells } from './moves'

export default {
  repeat:['attack'],
  view(c,key,v){
    const quick=c.last==='bolt'&&!c.held.includes('attack')
    if(key==='main'){
      const {tier,cost}=flareCost(c.meter)
      if(tier>=0){
        v.name=(quick?quickSpells:flareSpells)[tier].name;v.amount=String(cost)
      }
    }else if(quick&&key==='sub')v.name='交差残火'
    else if(quick&&key==='third')v.name='連火弾'
  },
  run(c,key){
    const quick=c.last==='bolt'&&!c.held.includes('attack')
    c.aim()
    if(key==='main'){
      const {tier,cost}=flareCost(c.meter)
      if(tier<0)return
      const spell=(quick?quickSpells:flareSpells)[tier]
      const src=c.source(key,spell.name,0,true)
      c.g.spend(cost,spell.name)
      c.g.sound('magic-charge')
      c.fx('ring',c.p,spell.color,spell.radius,spell.release)
      c.start({name:src.name,pose:'skill',clip:spell.clip,duration:spell.duration,release:spell.release,interruptible:tier!==2,dodge:spell.release+spell.dodgeDelay,onStep(t,prev){
        if(prev<spell.release&&t>=spell.release){
          c.g.sound(spell.sound)
          c.fx('blast',c.p,spell.color,spell.radius,.55)
          if(c.contact(spell.radius))c.hit(src,spell.damage)
        }
      }})
    }else if(key==='sub'){
      c.lock(key)
      const src=c.source(key,quick?'交差残火':'残火跳び',undefined,true)
      const angle=c.heading(c.p.yaw+Math.PI)
      const at={x:c.p.x,z:c.p.z}
      const end={...at}
      c.g.sound('dodge')
      c.start({name:src.name,duration:emberHop.duration,release:.24,pose:'skill',clip:quick?'Cross':'Dodge',onStep(t,prev){
        c.travel(t,prev,3.54,0,emberHop.moveDuration,angle)
        end.x=c.p.x;end.z=c.p.z
      }})
      c.fx('ring',at,emberHop.color,emberHop.radius,emberHop.delay)
      if(quick)c.fx('line',at,emberHop.color,1.5,emberHop.delay,forward(at,angle,3.54))
      const when=c.now+emberHop.delay
      c.task(()=>{
        if(c.now<when)return true
        c.fx('blast',at,emberHop.color,emberHop.radius,.28)
        if(quick?c.ray(at,end,1):c.contact(emberHop.radius,6.29,at))c.hit(src,72)
        return false
      })
    }else{
      const normal=key==='attack',twin=!normal&&quick
      c.lock(key)
      const src=c.source(key,normal?'魔弾':quick?'連火弾':'集火弾',undefined,true)
      const frames=normal?[.25]:twin?[.15,.3]:[.35]
      c.start({name:src.name,pose:'skill',clip:normal?'EnergyShot':twin?'Twin':'Focus',
        release:frames.at(-1),duration:normal?.5:twin?.55:.70,dodge:normal?.35:twin?.53:.57,next:normal?'bolt':undefined,
        onStep(t,prev){
          for(const frame of frames)if(t>=frame&&prev<frame){
            c.g.sound('magic-shot')
            c.projectile(src,normal?d=>Math.round(boltNearDamage+(boltFarDamage-boltNearDamage)*clamp((d-2)/6)):twin?42:68,25,8,twin||normal?.19:.29,0xff993e)
          }
        }})
    }
  }
} satisfies Kit
