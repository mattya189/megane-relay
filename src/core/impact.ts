import type {Game,Hit} from '../types'
import {monsters} from '../registry'
import {distance} from './math'
import {record} from './points'

export function impact(g:Game,duration:number){
  const s=g.s
  if(s.impact>0&&duration<.08)return
  s.stop=Math.max(s.stop,duration)
  s.impact=.175
}
export function reducePosture(g:Game,amount:number){
  const s=g.s,b=s.b,spec=monsters[b.id].resolve
  if(b.down>0||b.resist>0||b.hp<=0||spec.inviolable?.includes(b.attack))return
  b.posture=Math.max(0,b.posture-amount*(b.black?.86:1))
  if(b.posture>0)return
  b.down=spec.down;b.shield=b.stun=b.stagger=0;b.parry=undefined;s.downs++
  b.stage='down';b.warning='崩壊'
  record(s,'info','崩壊',0)
  g.sound('break')
  g.fx({kind:'blast',x:b.x,z:b.z,radius:4.8,life:.48,color:0xffac55})
  impact(g,.087)
}
export function attackParry(g:Game,h:Hit){
  const s=g.s,b=s.b,range=h.flow?.parryRange??0
  if(!b.parry?.open||!range||b.stun>0||b.down>0||b.stagger>0||b.hp<=0)return false
  // Projectiles check at contact, never on launch. Both shooter and origin must be in reach.
  const near=(from:{x:number;z:number})=>b.parts.some(c=>distance(c,from)-c.r<=range)
  if(!near(s.p)||!near(h.from??s.p))return false
  b.parry=undefined;b.stagger=monsters[b.id].resolve.stagger
  b.stage='stagger';b.warning='弾き';b.shield=0
  s.parries++;g.gain(80,'攻撃パリィ')
  record(s,'info','攻撃パリィ',0)
  g.sound('parry')
  g.fx({kind:'shatter',x:b.x,z:b.z,y:1.55,color:0xffcf55,radius:1,life:.32})
  g.fx({kind:'burst',x:b.x,z:b.z,y:1.55,color:0xffd26a,radius:3,life:.26})
  impact(g,.078)
  reducePosture(g,39)
  return true
}
