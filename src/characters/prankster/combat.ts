import type { Kit,PlayerController,Key } from '../../core/player'
import { distance,forward,wrap,yawTo } from '../../core/math'
import { pointRules,firecrackerCost } from '../policies'
import { soloFirecrackerBonus } from '../solo-shot-risk'
import {
  firecrackerDamage,firecrackerDash,heavyPellet,linkedHeavyPellet,quickHeavyPellet,
  pelletDamageScale,pranksterWeapon,shotMoves,sidePlant
} from './moves'

const config=pointRules.prankster
function route(c:PlayerController){
  return c.last==='plant'?'retreat':c.last==='roll'?'pass':c.last==='shot'?'burst':'spread'
}
// Consume the planted bonus once per action. Every pellet has its own contact event,
// but only the first hit in the volley can trigger the explosion.
function shot(c:PlayerController,key:Key,stage=0,linked=false){
  const vars=c.vars,charged=key==='main',scatter=key==='third',i=charged?3:c.combo
  const armed=vars.armed>c.now
  const power=armed?vars.power:0
  const mult=armed?config.boost:1
  vars.armed=0
  const id=route(c),m=shotMoves[id]
  const strike=charged?pranksterWeapon.charge:pranksterWeapon.swings[i]
  const times=scatter?m.times:[strike.windup]
  const angles=scatter?m.angles:[0]
  const name=scatter?m.label:charged?'デカ玉撃ち':'パチンコ'
  const range=scatter?m.range:charged?10.5:7.2
  const cost=firecrackerCost(c.meter,c.data.skills[key].cost??0,armed)
  if(cost)c.g.spend(cost,name)
  const src=c.source(key,name,(c.data.skills[key].gain??1)*mult*config.charge[stage],true)
  let exploded=false
  c.aim()
  const duration=scatter?m.duration:strike.windup+strike.active+strike.recovery
  c.start({name,combo:i,duration,clip:scatter?id:linked?'quickRelease':undefined,
    windup:scatter?undefined:strike.windup,active:scatter?undefined:strike.active,
    next:key==='attack'?'shot':undefined,link:key==='attack'?strike.windup:undefined,dodge:scatter?undefined:strike.windup+strike.active+.06+(charged?0:.06),
    onStep(t,prev){
      if(scatter&&id==='retreat')c.travel(t,prev,-1.2,.07,.31)
      for(const time of times){
        if(t<time||prev>=time)continue
        c.g.sound('magic-shot')
        c.aim()
        for(const deg of angles){
          const end=forward(c.p,c.p.yaw+deg*Math.PI/180,range)
          const part=c.ray(c.p,end,.16)
          c.fx('beam',c.p,0xffdf9f,charged?.12:.06,.12,part??end)
          if(!part)continue
          const close=distance(c.p,part)<3.25
          const scale=charged?[1,heavyPellet.partialPower,heavyPellet.fullPower][stage]:close?1:i===2?.70:.82
          const pellet=scatter?(id==='spread'?m.damage*pelletDamageScale:m.damage):strike.damage*scale*pelletDamageScale
          const bonus=power&&!exploded?power*(stage===2?firecrackerDamage.full:firecrackerDamage.normal)*soloFirecrackerBonus(distance(c.p,part)-part.r):0
          const label=bonus?(stage===2?'爆竹大爆発':'爆竹起爆'):name
          const dealt=c.hit({...src,name:label},pellet+bonus)
          if(bonus&&dealt>0){
            exploded=true;c.fx('blast',part,0xff7a43,stage===2?3.4:1.8,.4)
            c.g.sound(stage===2?'flare-2':'flare-1')
          }
        }
      }
    },end:()=>{if(key==='attack')c.chain(i)}})
}
export default {
  repeat:['attack'],vulnerability:1.15,roll:pranksterWeapon.roll,
  evade(c){
    c.vars.perfect=c.now+4;c.lock('sub',0);c.p.invincible=Math.max(c.p.invincible,.25)
    c.fx('ring',c.p,0xffd45c,1.55)
  },
  status:c=>c.vars.armed>c.now?'爆竹 ×1.5  '+(c.vars.armed-c.now).toFixed(1)+'s':'',
  view(c,key,v){
    if(key==='third')v.name=shotMoves[route(c)].label
    if(key!=='sub'&&v.cost&&c.vars.armed>c.now&&c.meter>=v.cost)v.amount=String(firecrackerCost(c.meter,v.cost,true))
    if(key==='sub'){
      v.disabled ||= c.vars.armed>c.now
      if(c.last==='shot')v.name='横付け'
    }
  },
  run(c,key){
    const linked=c.last==='shot'
    if(key==='sub'){
      if(c.vars.armed>c.now)return
      const cost=c.data.skills.sub.cost!
      if(c.meter<cost)return
      c.g.spend(cost,'爆竹つけ');c.lock(key)
      const m=linked?sidePlant:firecrackerDash
      const angle=c.heading()
      c.aim()
      // Extra charges only expedite the handoff. Each plant still applies a
      // single damage bonus and a single multiplier to the next shot.
      let placed=false,paid=cost,pulse:number=config.hold
      let holding=c.held.includes(key)
      c.start({name:linked?'横付け':'爆竹つけ',pose:'skill',clip:linked?'sidePlant':undefined,duration:m.duration,
        windup:m.windup,active:m.activeUntil-m.windup,dodge:m.dodgeAfter,link:.36,
        onStep(t,prev){
          c.travel(t,prev,.394*c.roll*m.distanceRatio,0,m.moveDuration,angle)
          holding=holding&&c.held.includes(key)
          if(c.frame&&holding&&t+1e-8>=pulse&&c.meter>0&&!c.s.options.fixedPoints){
            const n=Math.min(cost,c.meter)
            paid+=c.g.spend(n,'爆竹つけ',paid+n)
            c.fx('ring',c.p,0xff9237,1.1,.18)
            pulse+=config.interval
            if(c.meter>0)c.frame.duration=pulse+.04
            else c.frame.duration=Math.max(m.duration,t)
          }
          if(c.frame&&!holding&&c.frame.duration>m.duration)c.frame.duration=Math.max(m.duration,t)
          if(placed||t<m.windup||prev>m.activeUntil||!c.contact(m.reach))return
          const rear=Math.abs(wrap(yawTo(c.b,c.p)-c.b.yaw))>Math.PI*.66
          const perfect=c.vars.perfect>c.now
          placed=true;c.vars.perfect=0
          c.vars.power=(rear?1.4:1)*(perfect?1.45:1)
          c.vars.quick=rear||perfect?1:0
          c.vars.armed=c.now+(rear||perfect?9.25:8)
          if(c.frame)c.frame.next='plant'
          c.fx('burst',c.target(c.p),0xff6744,1,.22);c.g.sound('guard-raise')
        },end:()=>{if(c.s.pending)c.vars.armed=0}})
    }else if(key==='third'){
      if(!c.stamina(8))return
      c.lock(key);shot(c,key)
    }else if(key==='main'){
      if(!c.stamina(12))return
      const charge=c.vars.armed>c.now&&c.vars.quick?quickHeavyPellet:linked?linkedHeavyPellet:heavyPellet
      c.g.sound('magic-charge')
      c.charge(key,'溜め撃ち',charge.fullTime,c.data.speed*.55,t=>shot(c,key,t+1e-8>=charge.fullTime?2:t+1e-8>=charge.partialTime?1:0,linked),undefined,charge.autoReleaseTime,linked?'quickDraw':undefined)
    }else if(c.stamina(5))shot(c,key)
  }
} satisfies Kit
