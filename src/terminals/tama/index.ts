import type {TerminalDef} from '../../types'
import {pulse,terminalHit} from '../../core/terminal-skills'
export default {
 id:'tama',name:'劇毒終末爆発',duration:.94,color:0x75f952,sound:'tama-draw',desc:'0.8秒後にチーム最大HPの5%を支払い、半径7mの敵に420ダメージ。HP不足なら敗北。',
 update(g,t){
  if(t.seq)return
  if(t.elapsed+1e-7<.8){pulse(g,t,'ring',7*(1-t.elapsed/.8),.09,0);return}
  t.seq=1
  if(!g.s.options.infiniteHp){
   g.s.p.hp=Math.max(0,g.s.p.hp-6.5)
   g.s.log.push({time:g.s.time,owner:t.owner,kind:'hurt',name:t.name,value:-6.5})
  }
  terminalHit(g,t,420,7);pulse(g,t,'blast',7,.56)
  g.sound('tama-collapse')
 }
} satisfies TerminalDef
