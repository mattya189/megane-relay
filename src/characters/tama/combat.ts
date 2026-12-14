import type { Kit, PlayerController, Key } from '../../core/player'
import { forward } from '../../core/math'
import { pointRules } from '../policies'
import { clamp } from '../weapon'
import { naganotama as cfg,arts,tamaSlots,tamaBranch,collapseDamage,fieldPulses } from './moves'

function field(c:PlayerController){
  if(c.meter<pointRules.tama.fixed||!c.stamina(cfg.fieldCost))return
  c.g.spend(pointRules.tama.fixed,'劇毒')
  const v=c.vars
  c.lock('main')
  const at={x:c.p.x,z:c.p.z}
  const start=c.now
  const source=c.source('main','劇毒',undefined,true)
  v.field=start+cfg.duration;v.fieldFollow=1;v.collapse=0
  let pulses=0,step=0,angle=0,used=false
  c.g.sound('magic-charge')
  c.task(dt=>{
    const live=c.s.turn===source.turn
    if(!(live&&c.held.includes('main')&&!c.frame))v.fieldFollow=0
    if(v.fieldFollow){
      if(!used&&c.inputPressed('dodge')&&c.stamina(cfg.stepCost)){
        used=true;step=cfg.stepDuration;angle=c.heading()
      }
      c.p.clip=step?'step':'field'
      if(step>0){
        c.walk(angle,Math.min(dt,step)*cfg.stepDistance/cfg.stepDuration)
        step=Math.max(0,step-dt)
      }else c.move(dt,c.data.speed*cfg.walkScale)
      at.x=c.p.x;at.z=c.p.z
    }else if(live&&!c.frame&&(c.p.clip==='step'||c.p.clip==='field'))c.p.clip=undefined
    const age=c.now-start
    const radius=cfg.radius+(cfg.finalRadius-cfg.radius)*clamp(age/cfg.duration)
    while(!v.collapse&&pulses<fieldPulses&&age+1e-8>=(pulses+1)*cfg.tick){
      pulses++
      if(c.contact(radius,6.29,at))c.hit({...source,from:at},cfg.poisonDamage)
      c.fx('ring',at,cfg.blastColor,radius,.27)
    }
    if(c.now+1e-8>=(v.collapse||v.field)){
      const label=v.collapse?'劇毒大凝縮':'劇毒爆発'
      c.fx('blast',at,cfg.blastColor,cfg.blastRadius,.47)
      c.g.sound(v.collapse?'tama-collapse':'beam-release')
      if(c.contact(cfg.blastRadius,6.29,at))c.hit({...source,from:at,name:label,gain:0},v.collapse?collapseDamage(pulses):cfg.blastDamage)
      v.field=v.fieldFollow=v.collapse=0
      if(live&&!c.s.outcome&&!c.frame)c.start({name:'反動',clip:'spent',pose:'skill',duration:cfg.fatigue})
      return false
    }
    c.fx('warn',at,cfg.color,radius,dt*1.1)
    c.fx('ring',at,cfg.color,radius,dt*1.1)
    return true
  })
}
function branch(c:PlayerController,key:Key){
  return tamaBranch(key==='sub'?'charge':'condense',!!c.vars.field,c.vars.tag>c.now,c.vars.guard>c.now,c.last==='beam',c.last==='roll')
}
export default {
  guard(c){c.vars.guard=c.now+.95},
  status(c){return c.vars.field?'劇毒 '+Math.max(0,c.vars.field-c.now).toFixed(1)+'s':c.vars.tag>c.now?'毒玉付着':''},
  view(c,key,v){
    if(key==='main'){v.disabled ||= !!c.vars.field;v.amount='200'}
    if(key==='third'||key==='sub'){
      const move=branch(c,key)
      v.name=arts[move].short
      if(move==='collapse'){v.type='free';v.amount=''}
    }
  },
  run(c,key){
    if(key==='main'){
      if(c.vars.field||c.p.stamina<cfg.fieldCost)return
      c.charge(key,'劇毒フィールド',cfg.hold,c.data.speed,t=>{
        if(t+1e-8>=cfg.hold)field(c)
        else c.g.info('劇毒は0.7秒長押し')
      },undefined,cfg.hold,'prepare')
    }else if(key==='attack'){
      if(c.vars.fieldFollow||!c.stamina(cfg.beamCost))return
      c.charge(key,'眼鏡光線',cfg.beamTime,c.data.speed*.55,t=>{
        const ratio=clamp(t/cfg.beamTime)
        const end=forward(c.p,c.p.yaw,cfg.beamRange),contact=c.ray(c.p,end,ratio>=.65?.24:.1)
        c.g.sound('beam-release')
        c.fx('beam',c.p,0xf2ffcb,.1+.3*ratio,.18,end)
        if(contact)c.hit(c.source(key,'眼鏡光線',undefined,true),Math.round(cfg.beamMin+(cfg.beamMax-cfg.beamMin)*ratio**1.25))
        c.start({name:'眼鏡光線',clip:'recoil',release:.075,duration:cfg.beamRecovery,next:'beam',grace:.45})
      },undefined,cfg.beamTime+.7,'beam')
    }else{
      const v=c.vars
      const slot=key==='sub'?'charge':'condense'
      if(!c.stamina(tamaSlots[slot].cost))return
      const id=branch(c,key),m=arts[id]
      v.fieldFollow=0
      if(id==='collapse')v.collapse=c.now+m.duration
      const source=c.source(key,m.label,undefined,true)
      c.aim();c.lock(key)
      c.start({name:m.label,pose:'skill',clip:id,duration:m.duration,release:m.times.at(-1),onStep(t,prev){
        for(const beat of m.times){
          if(t+1e-8<beat||prev+1e-8>=beat||id==='collapse')continue
          if(slot==='charge'){
            c.g.sound('magic-shot')
            c.projectile(source,m.damage,24,12,.19,cfg.color,()=>{v.tag=c.now+1},false,id==='scatter'?2.5:0)
          }else if(id==='line'){
            const end=forward(c.p,c.p.yaw,10)
            c.fx('beam',c.p,cfg.color,.35,.26,end)
            if(c.ray(c.p,end,.35))c.hit(source,m.damage)
          }else{
            const at=id==='remote'?c.target(c.p):c.p,r=id==='remote'?2.8:id==='repel'?4:3
            if(id==='remote')v.tag=0
            c.fx('blast',at,cfg.color,r,.35)
            if(c.contact(r,6.29,at))c.hit(source,m.damage)
          }
        }
      }})
    }
  }
} satisfies Kit
