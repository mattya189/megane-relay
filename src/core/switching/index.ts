import type {Game} from '../../types'
import {characters,terminals} from '../../registry'
import {record} from '../points'
import {pointRules} from '../../characters/policies'
import type {TerminalPool} from '../terminal-skills'
export const relayTiming={iframes:.35,cooldown:3,linkWindow:3}
export function handoff(g:Game,pool:TerminalPool,spent:number,special:boolean,reset:()=>void){
 const s=g.s
 if(s.outcome||s.switchCd>0||s.p.hp<=0||s.b.hp<=0)return false
 if(special){
  if(s.pending||(characters[s.p.id].base??s.p.id)!=='sniper')return false
  g.gain(pointRules.sniper.retreat,'計画的撤退')
 }else{
  if(!s.pending||!s.p.canSwitch)return false
  pool.start(g,s.p.id,spent)
 }
 const from=s.p.id
 s.index=(s.index+1)%3
 s.turn++
 s.p.id=s.team[s.index]
 s.pending=false
 s.switchCd=s.options.noCd?0:relayTiming.cooldown
 s.p.invincible=relayTiming.iframes
 if(s.linkWindow>0)s.link=0
 s.linkWindow=relayTiming.linkWindow
 if(s.tutorial===3)s.tutorial=4
 reset()
 const color=terminals[characters[s.p.id].terminal].color
 g.fx({kind:'burst',x:s.p.x,z:s.p.z,color,radius:2,life:.43})
 g.fx({kind:'ring',x:s.p.x,z:s.p.z,color,radius:2.25,life:.4})
 g.fx({kind:'handoff',x:s.p.x,z:s.p.z,color,radius:1,life:1.2,text:special?'計画的撤退':terminals[characters[from].terminal].name})
 record(s,'switch',characters[from].name+' → '+characters[s.p.id].name,spent,from)
 return true
}
