// Generated with npm run generate. Only metadata and behavior, never GLBs.
import type {Meta,Character,Monster,Field,Quest,TerminalDef} from './types'
import entry0 from './characters/dev-sword/index'
import entry1 from './characters/flare/index'
import entry1kit from './characters/flare/combat'
import entry3 from './characters/greatsword/index'
import entry3kit from './characters/greatsword/combat'
import entry5 from './characters/mimic/index'
import entry5kit from './characters/mimic/combat'
import entry7 from './characters/prankster/index'
import entry7kit from './characters/prankster/combat'
import entry9 from './characters/reaper/index'
import entry9kit from './characters/reaper/combat'
import entry11 from './characters/sniper/index'
import entry11kit from './characters/sniper/combat'
import entry13 from './characters/tachi/index'
import entry13kit from './characters/tachi/combat'
import entry15 from './characters/tama/index'
import entry15kit from './characters/tama/combat'
import entry17 from './monsters/boarscissor/index'
import entry18 from './monsters/bridamander/index'
import entry19 from './monsters/dev-boar/index'
import entry20 from './monsters/measurpent/index'
import entry21 from './fields/dev-dusk/index'
import entry22 from './fields/heian/index'
import entry23 from './fields/night/index'
import entry24 from './fields/temple/index'
import entry25 from './quests/dev-trial/index'
import entry26 from './terminals/dev-pulse/index'
import entry27 from './terminals/flare/index'
import entry28 from './terminals/greatsword/index'
import entry29 from './terminals/mimic/index'
import entry30 from './terminals/prankster/index'
import entry31 from './terminals/reaper/index'
import entry32 from './terminals/sniper/index'
import entry33 from './terminals/tachi/index'
import entry34 from './terminals/tama/index'
export async function prepareEncounter(_options:import("./types").Options){}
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
export const characters = records<Character>([entry0,entry1,entry3,entry5,entry7,entry9,entry11,entry13,entry15])
export const monsters = records<Monster>([entry17,entry18,entry19,entry20])
export const fields = records<Field>([entry21,entry22,entry23,entry24])
const missions:Quest[]=Object.values(monsters).filter(m=>!m.hidden && m.quest!==false).sort((a,b)=>a.stars-b.stars).map(m=>({id:m.id,name:m.name,monster:m.id,field:m.field,dev:m.dev}))
export const quests = records<Quest>([...missions,entry25])
export const terminals = records<TerminalDef>([entry26,entry27,entry28,entry29,entry30,entry31,entry32,entry33,entry34])
export const playerKits: Record<string,import('./core/player').Kit>={[entry1.id]:entry1kit,[entry3.id]:entry3kit,[entry5.id]:entry5kit,[entry7.id]:entry7kit,[entry9.id]:entry9kit,[entry11.id]:entry11kit,[entry13.id]:entry13kit,[entry15.id]:entry15kit}
