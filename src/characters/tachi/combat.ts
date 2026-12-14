import type { Kit, PlayerController, Key } from '../../core/player'
import { yawTo } from '../../core/math'
import { moves,flightRoute,moonRoute,isMoon,type Technique } from './moves'
import { lastCharge } from '../policies'

function technique(c:PlayerController,key:Key,action:Technique){
  const move=moves[action],raw=move.beats
  const src=c.source(key,move.label)
  const heading=c.p.yaw+(action==='Riposte'?.83:0)
  const start=action==='Leap'||action==='Retreat'?.08:action==='CounterMoon'?.47:0
  const end=action==='Leap'?.46:action==='Retreat'?.38:action==='CounterMoon'?.70:action==='TwinMoon'?.59:action==='Moon'?.74:action==='DrawCut'?.25:action==='Riposte'?.23:raw[0]?.[1]??.1
  const last=raw.at(-1)?.[1]??move.duration
  const normal=action.startsWith('Slash')
  const hit=new Set<number>()
  c.start({key,name:move.label,duration:move.duration,clip:action,
    release:raw.length?last:undefined,reach:normal||isMoon(action)?move.reach:undefined,assistUntil:raw[0]?.[0],next:raw.length?action:undefined,
    link:normal||action==='Riposte'||action==='DrawCut'||isMoon(action)?last:undefined,
    dodge:normal?last:undefined,
    onStep(t,prev){
      if(move.travel<=0||!c.s.controls.approach||!c.contact(.85))c.travel(t,prev,move.travel,start,end,heading)
      raw.forEach(([from,to,damage],i)=>{
        if(t<from||prev>to||hit.has(i))return
        if(prev<from){
          c.g.sound(isMoon(action)?'tachi-moon':'tachi-cut')
          c.fx('slash',c.p,isMoon(action)?0xff728d:0xffb3d1,move.reach,to-from,undefined,heading,action==='Whirl'?6.28:2.2)
        }
        if(c.contact(move.reach,action==='Whirl'?6.28:2.25)){
          c.hit({...src,from:{x:c.p.x,z:c.p.z}},damage);hit.add(i)
        }
      })
    },end:()=>{
      if(action==='Read'){c.lock('sub');technique(c,'sub','Miss')}
      if(normal)c.chain(Number(action.slice(-1))-1,.17)
    }})
}
function select(c:PlayerController,key:Key):Technique{
  const source=c.last as Technique
  if(key==='main')return moonRoute(source)
  if(key==='sub')return 'Read'
  if(key==='third')return flightRoute(source)
  return c.last==='roll'&&!c.cooldown('draw')?'DrawCut':(['Slash1','Slash2','Slash3'] as const)[c.combo]
}
export default {
  repeat:['attack'],
  parry(c,h){
    if(c.p.clip!=='Read'||c.age>=.26)return false
    c.p.yaw=yawTo(c.p,h.origin)
    c.lock('sub',1.75);c.g.sound('tachi-parry')
    c.fx('ring',c.p,0xffefff,1.7,.22)
    technique(c,'sub','Riposte')
    return true
  },
  view(c,key,v){
    if(key==='main'&&c.meter>=v.cost!&&c.meter<2*v.cost!)v.amount='全て'
    if(c.last&&key!=='sub')v.name=moves[select(c,key)].label
  },
  run(c,key){
    const action=select(c,key)
    // Release and branch windows are enforced by the shared controller.
    if(key==='main'){
      const amount=lastCharge(c.meter,c.data.skills[key].cost!)
      if(!amount)return
      c.g.spend(amount,moves[action].label)
    }
    if(key==='sub'){
      if(!c.stamina(15))return
      c.g.sound('tachi-sheathe')
    }
    if(key==='third'){
      if(!c.stamina(10))return
      c.lock(key)
    }
    if(action==='DrawCut')c.slot.ready.draw=c.now+3
    c.aim();technique(c,key,action)
  }
} satisfies Kit
