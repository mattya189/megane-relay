import type {TerminalDef} from '../../types'
import {pulse,terminalHit,closeIn} from '../../core/terminal-skills'
export default {
 id:'tachi',name:'紅月残刃',duration:2,color:0xff3764,sound:'tachi-draw',desc:'急接近し、5連斬撃で各32、最後の紅い月の刃で120。最大280。',
 update(g,t,dt){
  closeIn(g,t,(t.phase<.24?17:3.4)*dt,.9)
  if(t.seq<5&&t.elapsed>=.29+t.seq*.238){
   t.seq++;terminalHit(g,t,32,3.3);pulse(g,t,'slash',3.3,.19,t.seq%2?.9:1.5);g.sound('tachi-cut')
  }else if(t.seq===5&&t.elapsed>=1.71){
   t.seq++;terminalHit(g,t,120,5);pulse(g,t,'slash',5,.42,1.65);pulse(g,t,'burst',3.4,.5);g.sound('tachi-moon')
  }
 }
} satisfies TerminalDef
