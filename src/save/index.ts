import type { Character, State, ControlOptions } from '../types'
import { defaultControls } from '../core/team'

export type Quality = 'auto' | 'low' | 'high'
export interface Profile {
  team:string[]
  skins:Record<string,string>
  best:Record<string,number>
  legacy:Record<string,number>
  ranks:Record<string,{time:number;team:string[]}[]>
  volume:number
  quality:Quality
  sensitivity:number
  tutorialSeen:boolean
  controls:ControlOptions
}
function valid(v:unknown,min:number,max:number,initial:number) {
  return typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:initial
}
function times(source?:Record<string,number>){
  const out:Record<string,number>=Object.create(null)
  if(source&&typeof source==='object')for(const [id,time] of Object.entries(source))
    if(Number.isFinite(time)&&time>0)out[id]=time
  return out
}
function controls(prior?:ControlOptions){
  const c=defaultControls()
  if(!prior)return c
  for(const k of ['simple','approach','aim','locked','cue'] as const)
    if(typeof prior[k]==='boolean')c[k]=prior[k]
  c.camera=valid(prior.camera,.4,2,1)
  c.shake=valid(prior.shake,0,1,.6)
  c.effects=valid(prior.effects,.25,1,1)
  c.buttonSize=valid(prior.buttonSize,.8,1.2,1)
  c.opacity=valid(prior.opacity,.35,1,.95)
  for(const k of ['swap1','swap2','attack','main','sub','third','potion','guard','dodge']){
    const p=prior.positions?.[k]
    if(p&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)c.positions[k]={x:Number(p.x),y:Number(p.y)}
  }
  return c
}

// Version one remains readable by the old client. Never write back a migrated snapshot there.
export class Save {
  readonly value:Profile
  readonly key:string
  available=true
  constructor(roster:Character[],dev=false) {
    const suffix=dev?'.dev':''
    this.key='megane-relay.v2'+suffix
    const read=(key:string):Partial<Profile>=>{
      try{
        const parsed=JSON.parse(localStorage.getItem(key)||'{}')
        return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:{}
      }catch{return {}}
    }
    const old=read('megane-relay.v1'+suffix),fresh=read(this.key)
    const prior={...old,...fresh}
    const eligible=roster.map(c=>c.id)
    const team=[...new Set([...(Array.isArray(prior.team)?prior.team:[]),'greatsword','flare','reaper',...eligible])]
      .filter(id=>eligible.includes(id)).slice(0,3)
    const skins:Record<string,string>=Object.create(null)
    for (const c of roster) {
      const id=prior.skins?.[c.id]
      if(id&&c.skins?.includes(id))skins[c.id]=id
    }
    const ranks:Profile['ranks']=Object.create(null)
    for(const [id,list] of Object.entries(fresh.ranks??{})){
      if(Array.isArray(list))ranks[id]=list.filter(r=>r&&Number.isFinite(r.time)&&r.time>0&&Array.isArray(r.team)
        &&r.team.length===3&&r.team.every((k:string)=>eligible.includes(k))).slice(0,5)
    }
    this.value={team,skins,ranks,legacy:times(old.best),best:times(fresh.best),controls:controls(fresh.controls),
      volume:valid(prior.volume,0,1,.65),quality:prior.quality==='low'||prior.quality==='high'?prior.quality:'auto',
      sensitivity:valid(prior.sensitivity,.5,1.5,1),tutorialSeen:fresh.tutorialSeen===true}
  }
  save() {
    try{
      const {legacy,...data}=this.value
      localStorage.setItem(this.key,JSON.stringify(data));this.available=true
    }catch{this.available=false}
  }
  record(questId:string,s:State){
    const time=s.elapsed||s.time
    if(!questId||s.outcome!=='win'||s.options.training||s.options.tutorial||!Number.isFinite(time)||time<=0)return false
    const list=this.value.ranks[questId]??=[]
    list.push({time,team:[...s.team]})
    list.sort((a,b)=>a.time-b.time);list.splice(5)
    const old=this.value.best[questId],best=!old||time<old
    if(best)this.value.best[questId]=time
    this.save()
    return best
  }
}
