// Vite replaces the Node catalogue with this lightweight browser catalogue.
// Descriptive data is available to menus. Scripts and large collision tracks
// are imported only for the configured encounter.
import type {Character,Monster,Field,Quest,TerminalDef,Options,Meta} from './types'
import type {Kit} from './core/player'
declare const RELAY_CATALOG: {
 characters:Character[]; monsters:Monster[]; fields:Field[]; quests:Quest[]; terminals:TerminalDef[]
}
export const developer=new URLSearchParams(location.search).get('dev')==='1'
function index<T extends Meta>(entries:T[]): Record<string,T>{
 const out:Record<string,T>=Object.create(null)
 for(const item of entries)if(!item.dev||developer)out[item.id]=item
 return out
}
export const characters=index(RELAY_CATALOG.characters)
export const monsters=index(RELAY_CATALOG.monsters)
export const fields=index(RELAY_CATALOG.fields)
export const quests=index(RELAY_CATALOG.quests)
export const terminals=index(RELAY_CATALOG.terminals)
export const playerKits:Record<string,Kit>=Object.create(null)
const kits=import.meta.glob<{default:Kit}>('./characters/*/combat.ts')
const behaviors=import.meta.glob<{default:Monster}>('./monsters/*/index.ts')
const finishes=import.meta.glob<{default:TerminalDef}>('./terminals/*/index.ts')
export async function prepareEncounter(o:Options){
 const actors=new Set(o.team.map(id=>characters[id].base??id))
 const moves=new Set(o.team.map(id=>characters[id].terminal))
 await Promise.all([
  ...[...actors].map(async id=>{playerKits[id]=(await kits['./characters/'+id+'/combat.ts']()).default}),
  ...[...moves].map(async id=>{terminals[id]=(await finishes['./terminals/'+id+'/index.ts']()).default}),
  (async()=>{
   const m=monsters[o.monster]
   const load=async(id:string)=>(await behaviors['./monsters/'+id+'/index.ts']()).default
   const data=await load(m.id)
   m.behavior=data.behavior??(m.base?(await load(m.base)).behavior:undefined)
  })()
 ])
}
