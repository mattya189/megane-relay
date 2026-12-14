import type {TerminalDef} from '../../types'
import {distance} from '../../core/math'
import {nearest} from '../../core/terminal-skills'
export default {
 id:'sniper',name:'連鎖起爆弾',duration:.7,color:0x58e6ff,sound:'sniper-blast',desc:'8秒の起爆マーカーを撃ち込む。次の仲間の攻撃で0.35秒ごとに25の追加ダメージ、最大8回。',
 update(g,t){
  if(t.elapsed<.14||t.seq)return
  const s=g.s,aim=nearest(g,t).aim
  t.seq++
  g.fx({x:t.x,z:t.z,end:{x:aim.x,z:aim.z},kind:'beam',radius:.13,y:1.3,life:.19,color:0x4adfff})
  if(distance(t,aim)<=32+aim.r){s.chain=8;s.stacks=8}
 }
} satisfies TerminalDef
