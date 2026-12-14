import type {Game,Input,State} from '../../types'
import {characters,terminals} from '../../registry'
import {record} from '../points'
import type {TerminalPool} from '../terminal-skills'
import type {PlayerController} from '../player'

export const relayTiming={cooldown:1.5,buffer:.267,threshold:300,linkWindow:15,tripleCd:20,refund:150}
export function standby(s:State){
  return s.controls.simple?[(s.index+1)%3]:[0,1,2].filter(i=>i!==s.index)
}

/** Keep a destination, not a button number. Repeated taps cannot roll over to the next generation. */
export class Relay {
  private queued?:{slot:number;until:number;turn:number}
  constructor(private g:Game,private pool:TerminalPool,private player:PlayerController){}
  update(input:Input){
    const {g,player}=this,s=g.s,p=s.p
    const n=input.pressed.includes('swap1')?0:input.pressed.includes('swap2')?1:-1
    if(n>=0){
      const slot=standby(s)[n]
      if(slot!==undefined)this.queued={slot,until:s.time+relayTiming.buffer,turn:s.turn}
    }
    const q=this.queued
    if(!q)return
    if(s.time>q.until||s.turn!==q.turn||s.outcome||p.hp<=0||s.b.hp<=0){
      this.queued=undefined;return
    }
    if(!p.canSwitch||s.switchCd>0)return
    this.queued=undefined
    const from=p.id,spent=s.chargeSpent,enhanced=spent>=relayTiming.threshold,quick=s.quick
    if(quick){
      s.quickCount++
      const duration=Math.min(.38,Math.max(.14,(player.frame?.duration??0)-player.age))
      if(!enhanced)s.echo={...p,owner:from,life:duration,duration}
    }
    if(enhanced)this.pool.start(g,from,spent)
    s.index=q.slot;s.turn++;p.id=s.team[s.index]
    s.chargeSpent=0;s.counterUntil=0;s.quick=false
    s.switchCd=s.options.noCd?0:relayTiming.cooldown
    // No added invulnerability, healing, refills, camera reset or cooldown reset.
    player.switch()
    const kit=characters[p.id],color=enhanced?0xffd162:terminals[kit.terminal].color
    g.fx({kind:'ring',x:p.x,z:p.z,color,radius:enhanced?2.3:1.35,life:.27})
    if(quick)g.fx({kind:'burst',x:p.x,z:p.z,color,radius:1.42,life:.24})
    record(s,'switch',characters[from].name+' → '+kit.name+(quick?' · QUICK':'')+(enhanced?' · 強化':''),spent,from)
    if(enhanced){
      g.sound('empower')
      player.special('entry')
    }
  }
}

export function expireLinks(s:State){
  let soon=Infinity,count=0
  for(const t of s.contributed)if(t+relayTiming.linkWindow>s.time){
    soon=Math.min(soon,t+relayTiming.linkWindow);count++
  }
  s.link=count;s.linkWindow=count?soon-s.time:0
}
export function contribute(g:Game,owner:string){
  const s=g.s,i=s.team.indexOf(owner)
  if(i<0||s.tripleCd>0||s.outcome||s.b.hp<=0)return
  const before=s.link
  s.contributed[i]=s.time
  expireLinks(s)
  if(s.link>before)g.sound('relay-'+s.link)
  if(s.link<3)return
  s.tripleCount++;s.tripleCd=relayTiming.tripleCd;s.contributed.fill(-100)
  expireLinks(s)
  g.gain(relayTiming.refund,'トリプルリレー')
  const {x,z}=s.b
  for(const [i,color] of [0x61ecff,0xff4769,0xffe477].entries()){
    g.fx({kind:'slash',x,z,y:1+i*.46,yaw:i*2.1,radius:4.2,life:.44,color})
  }
  g.fx({kind:'link',x,z,radius:1,color:0xffe063,life:.88,text:'TRIPLE RELAY'})
  g.fx({kind:'blast',x,z,radius:4,color:0xffd446,life:.4})
  s.pulse=.36
  g.hit({id:g.uid(),kind:'triple',name:'トリプルリレー',owner,turn:-1,terminal:true,damage:212,gain:0})
}
