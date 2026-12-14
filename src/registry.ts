// Generated with npm run generate. Only metadata and behavior, never GLBs.
import type {Meta,Character,Monster,Field,Quest,TerminalDef} from './types'
import entry0 from './characters/flare/index'
import entry0kit from './characters/flare/combat'
import entry2 from './characters/greatsword/index'
import entry2kit from './characters/greatsword/combat'
import entry4 from './characters/mimic/index'
import entry4kit from './characters/mimic/combat'
import entry6 from './characters/prankster/index'
import entry6kit from './characters/prankster/combat'
import entry8 from './characters/reaper/index'
import entry8kit from './characters/reaper/combat'
import entry10 from './characters/sniper/index'
import entry10kit from './characters/sniper/combat'
import entry12 from './characters/tachi/index'
import entry12kit from './characters/tachi/combat'
import entry14 from './characters/tama/index'
import entry14kit from './characters/tama/combat'
import entry16 from './monsters/boarscissor/index'
import entry17 from './monsters/bridamander/index'
import entry18 from './monsters/measurpent/index'
import entry19 from './fields/heian/index'
import entry20 from './fields/night/index'
import entry21 from './fields/temple/index'
import entry22 from './terminals/flare/index'
import entry23 from './terminals/greatsword/index'
import entry24 from './terminals/mimic/index'
import entry25 from './terminals/prankster/index'
import entry26 from './terminals/reaper/index'
import entry27 from './terminals/sniper/index'
import entry28 from './terminals/tachi/index'
import entry29 from './terminals/tama/index'
export const developer = typeof location === 'undefined' || new URLSearchParams(location.search).get('dev')==='1'
function records<T extends Meta>(entries:T[]):Record<string,T>{
 const out:Record<string,T>=Object.create(null)
 for(const item of entries){
   if(item.dev && !developer)continue
   if(out[item.id])throw Error('Duplicate ID '+item.id)
   out[item.id]=item
 }
 return out
}
export const characters = records<Character>([entry0,entry2,entry4,entry6,entry8,entry10,entry12,entry14])
export const monsters = records<Monster>([entry16,entry17,entry18])
export const fields = records<Field>([entry19,entry20,entry21])
const missions:Quest[]=Object.values(monsters).filter(m=>!m.hidden && m.quest!==false).sort((a,b)=>a.stars-b.stars).map(m=>({id:m.id,name:m.name,monster:m.id,field:m.field,dev:m.dev}))
export const quests = records<Quest>([...missions,])
export const terminals = records<TerminalDef>([entry22,entry23,entry24,entry25,entry26,entry27,entry28,entry29])
export const playerKits: Record<string,import('./core/player').Kit>={[entry0.id]:entry0kit,[entry2.id]:entry2kit,[entry4.id]:entry4kit,[entry6.id]:entry6kit,[entry8.id]:entry8kit,[entry10.id]:entry10kit,[entry12.id]:entry12kit,[entry14.id]:entry14kit}
