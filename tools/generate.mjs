import {readdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs'
const kinds=['characters','monsters','fields','quests','terminals']
const types=['Character','Monster','Field','Quest','TerminalDef']
const imports=[],exports=[],kits=[]
for(const [i,kind] of kinds.entries()){
 const names=[]
 for(const id of readdirSync('src/'+kind).sort()){
   if(!existsSync('src/'+kind+'/'+id+'/index.ts'))continue
   if(!/^[a-z][a-z0-9_-]*$/.test(id))throw Error('Invalid folder '+id)
   const key='entry'+imports.length
   imports.push("import "+key+" from './"+kind+"/"+id+"/index'")
   if(kind==='characters' && existsSync('src/characters/'+id+'/combat.ts')){
     imports.push("import "+key+"kit from './characters/"+id+"/combat'")
     kits.push("["+key+".id]:"+key+"kit")
   }
   names.push(key)
 }
 exports.push("export const "+kind+" = records<"+types[i]+">(["+(kind==='quests'?'...missions,':'')+names.join(',')+"])")
}
exports.splice(3,0,`const missions:Quest[]=Object.values(monsters).filter(m=>!m.hidden && m.quest!==false).sort((a,b)=>a.stars-b.stars).map(m=>({id:m.id,name:m.name,monster:m.id,field:m.field,dev:m.dev}))`)
exports.push("export const playerKits: Record<string,import('./core/player').Kit>={"+kits.join(',')+"}")
const body=`// Generated with npm run generate. Only metadata and behavior, never GLBs.
import type {Meta,Character,Monster,Field,Quest,TerminalDef} from './types'
${imports.join('\n')}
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
${exports.join('\n')}
`
if (!existsSync('src/registry.ts')||body!==readFileSync('src/registry.ts','utf8'))writeFileSync('src/registry.ts',body)
