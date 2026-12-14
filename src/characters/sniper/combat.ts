import type { Kit,PlayerController } from '../../core/player'
import { distance,forward } from '../../core/math'
import { clamp } from '../weapon'
import { pointRules,sniperCostAt } from '../policies'
import { sniper,sniperReloadTime,sniperChargeRatio,sniperShot,sniperDistanceScale,sniperAccuracy,sniperExtraDamage,analysis } from './moves'

function shoot(c:PlayerController,kind:'quick'|'focus'|'observe',ratio=0,linked=false){
  const aim=c.target(c.p),full=kind==='focus',label=full?'見極めショット':kind==='quick'?'速射':'観測弾'
  const certain=!full||ratio>=1||c.g.rng()<sniperAccuracy(ratio,linked,c.s.analysis>0)
  const end=c.s.lock&&c.s.controls.aim?aim:forward(c.p,c.p.yaw,45)
  const to=certain?end:forward(end,c.p.yaw+Math.PI/2,3.1)
  c.fx('beam',c.p,kind==='observe'?0xc8a0ff:sniper.color,full?.14:.066,.16,to)
  c.g.sound(ratio>=.75?'sniper-blast':'sniper-snap')
  if(!certain||!c.ray(c.p,end,.09)){c.g.info('MISS');return}
  const base=full?sniperShot(ratio).damage:kind==='quick'?sniper.quickDamage:sniperExtraDamage.observe
  const src=c.source(full?'main':kind==='quick'?'attack':'third',label,undefined,true)
  src.commitment=full?.43*clamp((ratio-.5)/.5):0
  const amount=c.hit(src,Math.round(base*sniperDistanceScale(distance(c.p,c.b))))
  if(amount>0&&kind==='observe')c.s.analysis=analysis.duration
}
export default {
  repeat:['attack'],
  status:c=>c.vars.empty?'未装填':'',
  view(c,key,v){
    if(key==='main'){
      if(c.vars.empty){
        v.cd=0;v.name='再装填';v.disabled=false;v.type='free';v.cost=0;v.amount=''
      }else v.amount='〜500'
    }
    if(key==='sub'){
      v.amount='+250'
    }
    if(key==='third'&&c.last==='quick')v.name='観測弾'
    if(key==='third'&&c.last==='roll')v.name='回避分析'
  },
  run(c,key){
    c.aim()
    if(key==='attack'){
      if(!c.stamina(5))return
      shoot(c,'quick')
      c.start({name:'速射',clip:'quick',release:.06,duration:sniper.quickRecovery,next:'quick',grace:analysis.window})
    }else if(key==='main'){
      if(c.vars.empty){
        c.start({name:'再装填',clip:'reload',pose:'reload',duration:sniper.manualReloadTime,
          end:()=>{c.vars.empty=0;c.g.sound('metal-swipe')}})
        return
      }
      if(!c.meter||!c.stamina(sniper.chargeCost))return
      const linked=c.last==='quick'
      let paid=0
      c.g.sound('sniper-hum')
      c.charge(key,'見極めショット',sniper.fullTime,0,t=>{
        const ratio=sniperChargeRatio(Math.min(t,paid*sniper.fullTime/pointRules.sniper.max+.003))
        shoot(c,'focus',ratio,linked)
        c.vars.empty=1;c.lock(key,sniperReloadTime(ratio))
        c.start({name:'見極めショット',clip:'focus',release:.15,duration:sniper.recovery})
      },(t,prev)=>{
        const delta=Math.min(c.meter,sniperCostAt(t)-paid)
        if(delta>0)paid+=c.g.spend(delta,'見極めショット',paid+delta)
        if(t>=sniper.fullTime&&prev<sniper.fullTime)c.g.sound('sniper-ready')
        return c.meter<=0
      },Infinity,'focus',false)
    }else if(key==='sub'){
      c.lock(key)
      c.g.gain(pointRules.sniper.retreat,'計画撤退')
      const angle=c.p.yaw+Math.PI
      c.g.sound('dodge')
      c.start({name:'計画撤退',pose:'skill',clip:'escape',duration:.36,release:.22,windows:{quick:Infinity},
        onStep(t,prev){c.travel(t,prev,2.9,0,.22,angle)}})
    }else{
      if(!c.stamina(analysis.cost))return
      c.lock(key)
      const observe=c.last==='quick',evade=c.last==='roll'
      const duration=evade?.2:.35
      c.fx('ring',c.b,0x9fbaff,2,duration)
      c.start({name:observe?'観測弾':evade?'回避分析':'弱点分析',pose:'skill',clip:observe?'observe':evade?'evadeScan':'scan',
        duration,release:observe?.13:duration,next:'scan',grace:analysis.window,onStep(t,prev){
          if(observe&&t>=.13&&prev<.13)shoot(c,'observe')
        },end:()=>{if(!observe)c.s.analysis=analysis.duration}})
    }
  }
} satisfies Kit
