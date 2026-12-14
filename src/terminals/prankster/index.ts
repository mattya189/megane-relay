import type {TerminalDef} from '../../types'
import {monsters} from '../../registry'
import {nearest} from '../../core/terminal-skills'
import {forward,yawTo,distance} from '../../core/math'
export default {
 id:'prankster',name:'超閃光玉',duration:.82,color:0xffee66,sound:'summon',desc:'閃光玉の半径9m以内の敵を2.5秒間止める。短時間に連発すると耐性がつく。',
 update(g,t){
  if(t.seq)return
  const s=g.s
  if(!t.shot){const aim=nearest(g,t).aim;t.shot=forward(t,yawTo(t,aim),Math.min(distance(t,aim),9))}
  const u=Math.min(1,t.elapsed/.52),q=forward(t,yawTo(t,t.shot),distance(t,t.shot)*u)
  g.fx({...q,kind:'orb',color:0xffffab,radius:.46,y:1.3+2*Math.sin(Math.PI*u),life:.06})
  if(u>=1){
   t.seq=1;g.sound('crystal-burst')
   g.fx({...q,kind:'blast',radius:9,color:0xffef9c,life:.36})
   if(s.b.parts.some(p=>distance(p,q)<=9+p.r)){
    if(s.time>=s.flashUntil)s.flashCount=0
    const resistance=Math.max(0,Math.min(1,monsters[s.b.id].flashResist??0))
    s.b.stun=Math.max(s.b.stun,2.5*(1-resistance)*(.5**s.flashCount))
    s.flashUntil=s.time+14;s.flashCount++
   }
  }
 }
} satisfies TerminalDef
