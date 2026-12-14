import type {Game,Terminal,State} from '../../types'
import {characters,terminals} from '../../registry'
import {bound,distance,yawTo} from '../math'
export class TerminalPool {
 private free:Terminal[]=[]
 start(g:Game,owner:string,spent:number) {
  const s=g.s,p=s.p
  const id=characters[owner]?.terminal, spec=terminals[id]
  if(!spec||!s.team.includes(owner)||s.outcome)return
  const t=Object.assign(this.free.pop()??{} as Terminal,{owner,id,name:spec.name,x:p.x,z:p.z,yaw:p.yaw,elapsed:0,duration:spec.duration,pose:'terminal',phase:0,move:spec.name,spent,seq:0,shot:undefined,power:undefined})
  s.terminals.push(t)
  if(spec.sound)g.sound(spec.sound)
  s.terminalCount++
 }
 update(g:Game,dt:number){
  const s=g.s
  for(let i=s.terminals.length-1;i>=0;i--){
   const t=s.terminals[i]
   t.elapsed+=dt
   t.phase=Math.min(1,t.elapsed/t.duration)
   terminals[t.id].update(g,t,dt)
   bound(t,s.field,.25)
   if(t.elapsed+1e-7>=t.duration){s.terminals.splice(i,1);this.free.push(t)}
  }
 }
 clear(s:State){this.free.push(...s.terminals.splice(0))}
}
export function nearest(g:Game,t:Terminal){
 const b=g.s.b
 let best=Infinity,aim={x:b.x,z:b.z,r:1}
 for(const part of b.parts){
  const gap=distance(t,part)-part.r
  if(gap<best){best=gap;aim=part}
 }
 return {gap:best,aim}
}
export function closeIn(g:Game,t:Terminal,amount:number,stop=1){
 const {aim,gap}=nearest(g,t)
 if(!Number.isFinite(gap))return
 t.yaw=yawTo(t,aim)
 const n=Math.max(0,Math.min(amount,gap-stop))
 t.x+=Math.sin(t.yaw)*n;t.z+=Math.cos(t.yaw)*n
}
export function terminalHit(g:Game,t:Terminal,damage:number,range:number,from={x:t.x,z:t.z}){
 if(!g.s.b.parts.some(c=>distance(from,c)<=range+c.r))return 0
 return g.hit({id:g.uid(),name:t.name,owner:t.owner,turn:-1,damage,gain:0,terminal:true,exact:true,from})
}
export function pulse(g:Game,t:Terminal,kind:string,radius:number,life=.24,y=1){
 g.fx({kind,x:t.x,z:t.z,y,yaw:t.yaw,radius,color:terminals[t.id].color,life})
}
