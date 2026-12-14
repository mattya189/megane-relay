import type { Character, State } from '../types'

export type Quality = 'auto' | 'low' | 'high'
export interface Profile {
  team:string[]
  skins:Record<string,string>
  best:Record<string,number>
  volume:number
  quality:Quality
  sensitivity:number
  tutorialSeen:boolean
}

function valid(v:unknown,min:number,max:number,initial:number) {
  return typeof v==='number' && Number.isFinite(v) && v>=min && v<=max ? v : initial
}

/** Never read, migrate, or clear another game's origin storage. */
export class Save {
  readonly value:Profile
  readonly key:string
  available=true

  constructor(roster:Character[],dev=false) {
    this.key='megane-relay.v1'+(dev?'.dev':'')
    let prior:Partial<Profile>={}
    try {
      const data=JSON.parse(localStorage.getItem(this.key) || '{}')
      if (data && typeof data==='object') prior=data
    } catch { /* damaged save or denied storage */ }
    const eligible=roster.map(c=>c.id)
    const team=[...new Set([...(Array.isArray(prior.team)?prior.team:[]),'greatsword','flare','reaper',...eligible])]
      .filter(id=>eligible.includes(id)).slice(0,3)
    const skins:Record<string,string>=Object.create(null)
    for (const c of roster) {
      const id=prior.skins?.[c.id]
      if (id && c.skins?.includes(id)) skins[c.id]=id
    }
    const best:Record<string,number>=Object.create(null)
    if (prior.best && typeof prior.best==='object') for (const [id,time] of Object.entries(prior.best)) {
      if (Number.isFinite(time) && time>0) best[id]=time
    }
    this.value={ team, skins, best, volume:valid(prior.volume,0,1,.65),
      quality:prior.quality==='low'||prior.quality==='high'?prior.quality:'auto',
      sensitivity:valid(prior.sensitivity,.5,1.5,1), tutorialSeen:prior.tutorialSeen===true }
  }

  save() {
    try {
      localStorage.setItem(this.key,JSON.stringify(this.value))
      this.available=true
    } catch { this.available=false }
  }

  record(questId:string,s:State) {
    if (!questId || s.outcome!=='win' || s.options.training || s.options.tutorial || s.time<=0) return false
    const old=this.value.best[questId]
    if (old && old<=s.time) return false
    this.value.best[questId]=s.time
    this.save()
    return true
  }
}
