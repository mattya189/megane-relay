import type {TerminalDef} from '../../types'
import {terminalHit,nearest} from '../../core/terminal-skills'
import {yawTo,forward,distance} from '../../core/math'
export default {
 id:'flare',name:'終焉大火球',duration:1.75,color:0xff7d25,sound:'flame-shot',desc:'半径1.8mの火球が25m直進し、着弾で260ダメージ。',
 update(g,t){
  if(t.seq)return
  if(!t.shot){t.yaw=yawTo(t,nearest(g,t).aim);t.shot={x:t.x,z:t.z}}
  const q=forward(t,t.yaw,Math.min(25,Math.max(0,t.elapsed-.12)*16))
  t.shot=q
  g.fx({...q,kind:'orb',radius:1.8*Math.min(1,t.elapsed*7),life:.064,y:1.55,color:0xff8724})
  if(t.elapsed>=.12&&g.s.b.parts.some(c=>distance(q,c)<=1.8+c.r)){
   t.seq=1;terminalHit(g,t,260,2.8,q)
   g.sound('flare-2');g.fx({...q,kind:'blast',radius:3.2,life:.53,color:0xff7021})
   t.duration=t.elapsed+.15
  }
 }
} satisfies TerminalDef
