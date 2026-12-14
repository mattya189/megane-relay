import type { Kit, PlayerController } from '../../core/player'
import { yawTo } from '../../core/math'
import { greatsword, greatswordCharge, advancingSlash } from '../weapon'
import { pointRules, swordCostAt } from '../policies'
import { counterTiming, linkedCharge, routes, swordNames, swordStrikes, type SwordSwing } from './moves'

function slash(c:PlayerController,id:SwordSwing){
  c.swing(swordStrikes[id],c.source(id==='pursuit'||id==='lift'||id==='rollSlash'?'attack':'third',swordNames[id]),2.86,0xffcc7d,
    {combo:3,clip:id,next:id==='pursuit'?'pursuit':undefined})
}
const cfg=pointRules.greatsword
export default {
  repeat:['attack'],
  parry(c,h){
    if(!c.frame?.counter)return false
    const parry=c.p.clip==='parry'
    const t=c.age-(parry?counterTiming.parryStartup:counterTiming.startup)
    if(t< -1e-8||t>=counterTiming.active)return false
    c.lock('third',6.5)
    c.p.yaw=yawTo(c.p,h.origin)
    c.g.sound('guard-hit');c.fx('ring',c.p,0xffdc93,1.8)
    c.g.info('反撃成功')
    slash(c,parry?'parryHit':'counterHit')
    return true
  },
  view(c,key,v){
    if(key==='main'){
      v.amount=cfg.tap+'+'
      v.disabled=c.meter<cfg.tap
    }
    const route=routes[c.last as keyof typeof routes]?.[{attack:'attack',main:'charge',sub:'skill',third:'mark'}[key] as 'attack'|'charge'|'skill'|'mark']
    if(route)v.name=swordNames[route]
  },
  run(c,key){
    const last=c.last
    const normal=last==='normal'
    if(key==='attack'){
      if(!c.stamina(5))return
      if(last==='roll'||last==='step'||last==='full')return slash(c,last==='roll'?'rollSlash':last==='step'?'pursuit':'lift')
      const i=c.combo,move=greatsword.swings[i]
      c.swing(move,c.source(key,['縦斬り','横薙ぎ','三連斬り'][i]),2.86,0xffdb8d,
        {combo:i,chain:true,next:'normal',link:move.windup+move.active+move.recovery-.12})
    }else if(key==='main'){
      if(!c.meter||!c.stamina(12))return
      const clip=normal||last==='pursuit'?'linked':last==='step'?'rushCharge':undefined
      const data=clip?linkedCharge:greatswordCharge
      let paid=0
      const pay=(time:number,released=false)=>{
        const target=swordCostAt(time,data.partialTime,data.fullTime,released)
        const delta=Math.min(c.meter,target-paid)
        if(delta>0)paid+=c.g.spend(delta,'溜め斬り',paid+delta)
        return c.meter<=0
      }
      c.g.sound('sword-charge')
      c.charge(key,clip?swordNames[clip]:'溜め斬り',data.fullTime,1.1,t=>{
        pay(t,true)
        const full=paid>=cfg.full,partial=paid>=cfg.partial
        const power=full?data.fullPower*(1+(paid-cfg.full)/cfg.powerDenominator):partial?data.partialPower:1
        const src=c.source(key,full?'最大溜め斬り':'溜め斬り')
        if(partial)src.charge=full?1:.5
        c.swing(greatsword.charge,src,3.05,full?0xff9d44:0xffdd91,
          {combo:3,clip,next:full?'full':undefined,boost:power,link:.88})
      },t=>pay(t),Infinity,clip)
    }else if(key==='sub'){
      c.lock(key)
      const move=advancingSlash
      const direction=c.s.controls.aim&&c.s.lock?c.look:c.heading()
      const side=Math.sign(c.input.x*Math.cos(c.p.yaw)-c.input.z*Math.sin(c.p.yaw))||1
      c.p.yaw=direction
      let hit=false
      const src=c.source(key,normal?'旋回斬り':'踏み込み斬り')
      c.start({name:src.name,pose:'skill',clip:normal?'wheel':undefined,duration:move.duration,
        windup:move.windup,active:move.activeUntil-move.windup,dodge:move.dodgeAfter,link:.43,next:'step',
        onStep:(t,prev)=>{
          if(!c.s.controls.approach||!c.contact(.85))c.travel(t,prev,3.54,0,move.moveDuration,direction+(normal?side*.82*(1-2*t/move.moveDuration):0))
          if(t>=move.windup&&prev<move.windup){
            c.g.sound('sword-light');c.fx('slash',c.p,0xffe693,move.reach,.18)
          }
          if(!hit&&t>=move.windup&&prev<=move.activeUntil&&c.contact(move.reach,normal?Math.PI:2*move.halfAngle)){
            hit=true;c.hit({...src,from:{x:c.p.x,z:c.p.z}},normal?65:greatsword.swings[0].damage*move.damageRatio)
          }
        }})
    }else{
      const retort=last==='guard'
      if(!c.stamina(retort?10:20))return
      c.lock(key)
      if(retort)return slash(c,'retort')
      c.aim();c.g.sound('guard-raise')
      c.start({name:normal?'受け流し':'反撃斬り',pose:'guard',counter:true,clip:normal?'parry':'counter',
        duration:(normal?counterTiming.parryStartup:counterTiming.startup)+counterTiming.active+counterTiming.miss})
    }
  }
} satisfies Kit
