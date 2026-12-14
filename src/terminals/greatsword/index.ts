import type {TerminalDef} from '../../types'
import {closeIn,pulse,terminalHit} from '../../core/terminal-skills'
import {forward,distance} from '../../core/math'
export default {
 id:'greatsword',name:'旋刃暴走',duration:3,color:0xffd136,sound:'vortex',desc:'大剣の軌道に触れた敵を3秒間斬り刻む。6回転で最大300。',
 update(g,t,dt){
  closeIn(g,t,3.35*dt,.8)
  const angle=t.yaw+t.phase*12*Math.PI, tip=forward(t,angle,2.64)
  g.fx({kind:'orb',...tip,radius:.115,color:0xffe09d,y:1.07,life:.085})
  if(t.elapsed>=t.seq*.5&&t.seq<6){
   const touched=g.s.b.parts.some(c=>[.32,1.2,2.12,2.75].some(r=>distance(c,forward(t,angle,r))<c.r+.48))
   if(touched){
    terminalHit(g,t,50,3.3);t.seq++;pulse(g,t,'slash',3)
   }else if(t.elapsed>=(t.seq+1)*.5-1e-7)t.seq++
  }
 }
} satisfies TerminalDef
