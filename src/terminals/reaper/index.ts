import type {TerminalDef} from '../../types'
import {closeIn,pulse,terminalHit} from '../../core/terminal-skills'
export default {
 id:'reaper',name:'死神解放',duration:4,color:0xc66bff,sound:'sword-heavy',desc:'巨大な死神が4秒追撃。交代までの累計消費量の60%を8回に分けて与える。',
 update(g,t,dt){
  closeIn(g,t,4.6*dt,1.35)
  if(t.elapsed>=.32+.48*t.seq&&t.seq<8){
   const total=Math.min(600,Math.round(t.spent*.6))
   terminalHit(g,t,Math.round(total*(t.seq+1)/8)-Math.round(total*t.seq/8),4.2)
   t.seq++
   pulse(g,t,'slash',4.3,.29,t.seq%2?1.2:2)
   g.sound('sword-light')
  }
 }
} satisfies TerminalDef
