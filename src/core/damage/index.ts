import {characters,monsters} from '../../registry'
import type {Game,Hit,State} from '../../types'
import {distance,wrap,yawTo} from '../math'
import {record} from '../points'
import {soloPlayerOffense} from '../../characters/solo-player-offense'
import {soloContactRisk,soloTamaRisk} from '../../characters/solo-close-risk'
import {soloShotRisk} from '../../characters/solo-shot-risk'
export const relayBonus={damage:90}
function factor(s:State,h:Hit){
 if(h.exact||h.terminal)return 1
 const key=characters[h.owner]?.base??h.owner
 if(!['greatsword','flare','sniper','tama','tachi','prankster','reaper','mimic'].includes(key))return 1
 const hero=(key==='tama'?'naganotama':key) as Parameters<typeof soloPlayerOffense>[0]
 const gap=Math.max(0,distance(h.from??s.p,s.b)-monsters[s.b.id].radius)
 const commitment=h.commitment??(/^フレア[ⅠⅡⅢ]$/.test(h.name)?.45:h.name.includes('爆竹')?.58:h.name==='デカ玉撃ち'?.24:h.name==='劇毒大凝縮'?.55:0)
 const contact=h.ranged?undefined:soloContactRisk(hero,h.name,h.charge)
 if(contact!==undefined)return contact
 const ranged=!!h.ranged&&!['残火跳び','交差残火'].includes(h.name)
 return soloPlayerOffense(hero,gap,ranged,commitment)*(hero==='naganotama'?soloTamaRisk(h.name,gap):soloShotRisk(hero,h.name,gap,commitment))
}

export class Damage {
 private seen=new Set<string>()
 private nextDetonation=0
 constructor(private g:Game){}
 apply(h:Hit):number{
  const g=this.g,s=g.s,b=s.b
  if(this.seen.has(h.id)||s.outcome||b.dead||b.hp<=0||!Number.isFinite(h.damage)||h.damage<=0)return 0
  this.seen.add(h.id)
  if(this.seen.size>2048)this.seen.delete(this.seen.values().next().value!)
  const owner=h.owner,origin=h.from??s.p
  const shield=b.shield>0&&Math.abs(wrap(yawTo(b,origin)-b.yaw))<=Math.PI/3
  const dealt=Math.min(b.hp,h.name==='見極めショット'?600:Infinity,Math.round(h.damage*factor(s,h)*(shield?.6:1)))
  if(dealt<=0)return 0
  if(!s.options.fixedEnemyHp)b.hp-=dealt
  b.hit=.16
  s.totals[owner]=(s.totals[owner]??0)+dealt
  record(s,'damage',h.name,dealt,owner)
  let v=b.parts[0]??b
  for(const c of b.parts)if(distance(origin,c)<distance(origin,v))v=c
  const color=shield?0x86cfff:h.terminal?0xffbb42:dealt>=180?0xffda41:0xffffff
  g.fx({kind:'number',x:v.x,z:v.z,y:2.25,color,radius:dealt>=180?1.34:1,life:.71,text:String(dealt),owner})
  g.fx({kind:'burst',x:v.x,z:v.z,y:1.2,color,radius:dealt>=180?2.15:1.06,life:.21})
  g.sound(shield?'hit-armor':'hit-flesh')
  if(!h.terminal&&h.turn===s.turn&&owner===s.p.id){
   // A committed handoff suppresses acquisition, not damage or on-hit effects.
   const extra=s.mark>0?.5:0
   g.gain(dealt*(Math.max(0,h.gain)+extra)*(s.analysis>0?1.5:1),h.name)
   if(s.chain>0&&s.stacks>0&&s.time+1e-8>=this.nextDetonation){
    s.stacks--;this.nextDetonation=s.time+.35
    if(!s.stacks)s.chain=0
    this.apply({id:g.uid(),owner:s.team.find(k=>(characters[k].base??k)==='sniper')??owner,turn:-1,terminal:true,gain:0,name:'連鎖起爆弾',damage:25,from:origin})
    g.fx({kind:'blast',x:v.x,z:v.z,y:1,radius:1.7,life:.28,color:0x79faff})
   }
   if(s.tutorial===4)s.tutorial=5
   if(s.linkWindow>0){
    s.linkWindow=0
    const success=++s.link===3
    g.fx({kind:'link',radius:1,x:v.x,z:v.z,color:success?0xffde39:0x91faff,life:success?1.35:.73,text:success?'TRIPLE RELAY':('RELAY × '+s.link)})
    g.sound(success?'crystal-burst':'tachi-parry')
    if(success){
     s.link=0
     for(const [i,c] of [0x45edff,0xff415d,0xffe646].entries()){
      g.fx({kind:'slash',x:v.x,z:v.z,y:1+i*.45,yaw:i*2.1,radius:3.7,life:.48,color:c})
     }
     this.apply({id:g.uid(),owner,turn:-1,terminal:true,gain:0,name:'トリプルリレー',damage:relayBonus.damage,from:origin})
    }
   }
  }
  return dealt
 }
}
