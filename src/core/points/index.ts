import type {State,Entry} from '../../types'
export function record(s:State,kind:Entry['kind'],name:string,value:number,owner=s.p.id){
 s.log.push({kind,owner,time:s.time,name,value})
 if(s.log.length>128)s.log.splice(0,s.log.length-128)
}
/** One writer. Each event is rounded once. Only a paid, positive-to-zero transition may reserve a handoff. */
export class Points {
 trigger=0
 constructor(private s:State){}
 gain(amount:number,name:string){
  const s=this.s
  if(s.pending||s.outcome||s.options.fixedPoints||!Number.isFinite(amount))return
  const accepted=Math.min(1000-s.points,Math.round(amount))
  if(accepted<=0)return
  s.points+=accepted;s.pointsGained+=accepted
  record(s,'gain',name,accepted)
  if(s.tutorial===1)s.tutorial=2
 }
 spend(amount:number,name:string,total?:number){
  const s=this.s
  if(s.pending||s.outcome||!Number.isFinite(amount))return 0
  const paid=Math.min(s.points,Math.round(amount))
  if(paid<=0)return 0
  if(!s.options.fixedPoints){
   s.points-=paid;s.pointsSpent+=paid
   record(s,'spend',name,-paid)
   if(s.points===0){
    this.trigger=total===undefined?paid:total
    s.pending=true
    if(s.tutorial===2)s.tutorial=3
   }
  }
  return paid
 }
}
