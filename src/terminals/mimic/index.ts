import type {TerminalDef} from '../../types'
import {pulse,terminalHit,closeIn} from '../../core/terminal-skills'
const steps=[
 [.69,80,3,'ring'],[1.44,40,3.6,'slash'],[1.93,40,3.6,'slash'],[2.65,80,2.8,'burst'],[3.68,120,4.25,'blast']
] as const
export default {
 id:'mimic',name:'箱内解放',duration:4,color:0x43f7c6,sound:'mimic-launch',desc:'怪物が飛びかかり、腕の連打、噛みつき、叩きつけで最大360。',
 update(g,t,dt){
  closeIn(g,t,(t.phase<.18?9:3.2)*dt,.85)
  const a=steps[t.seq]
  if(a&&t.elapsed>=a[0]){
   t.seq++;terminalHit(g,t,a[1],a[2]);pulse(g,t,a[3],a[2],.32);g.sound(t.seq===5?'earth-slam':'mimic-snap')
  }
 }
} satisfies TerminalDef
