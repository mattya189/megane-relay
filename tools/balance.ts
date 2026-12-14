/** Headless full-fight runs: all player decisions are submitted through Battle.advance.
 * No state edits, cooldown manipulation, direct damage calls or shortcuts to skills. */
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Battle} from '../src/core/battle'
import {skillView,type Key} from '../src/core/player'
import {distance} from '../src/core/math'
import {characters,monsters} from '../src/registry'
import type {Action,Input} from '../src/types'

const teams=[
  ['greatsword','flare','reaper'],
  ['flare','greatsword','tachi'],
  ['sniper','reaper','tachi'],
  ['tama','mimic','greatsword'],
  ['tachi','prankster','flare'],
  ['reaper','sniper','mimic'],
  ['mimic','tachi','tama'],
  ['prankster','greatsword','sniper'],
  ['prankster','sniper','tama'],
]
const seeds=[3,23,131,509,1021]
const windows:Record<string,[number,number]>={boarscissor:[40,55],measurpent:[60,85],bridamander:[80,120]}
const ids=Object.keys(windows)
const maxFrames=240*60
const trim=(n:number)=>Math.round(n*100)/100

type Level='basic'|'normal'|'expert'
function run(id:string,team:string[],seed:number,level:Level){
 const g=new Battle({team,monster:id,seed}),{s,player:c}=g
 const basic=level==='basic',expert=level==='expert'
 let release=0,until=0,entered=0,turn=-1,edges=0,guarded='',attempt=''
 let hold:Action|undefined
 function decide():Input{
  const {b,p,time:t,points:pt}=s
  const target=c.target(p),gap=distance(p,target)-target.r,d=distance(p,b)
  const yaw=Math.atan2(target.x-p.x,target.z-p.z)
  const out:Input={x:0,z:0,look:0,pressed:[],held:[]}
  const go=(a=yaw)=>{out.x=Math.sin(a);out.z=Math.cos(a);return out}
  const press=(k:Action,n=0)=>{
   edges++;until=t+(basic?.23:expert?.11:.17)
   hold=n?k:undefined;release=t+n
   out.pressed=[k];out.held=hold?[hold]:[]
   return out
  }
  const valid=(k:Key)=>!skillView(s,k).disabled
  if(turn!==s.turn){turn=s.turn;entered=t;hold=undefined;until=0}
  const remaining=b.stage==='windup'?b.duration-b.timer:Infinity
  const dangerous=!['vow','black','shield'].includes(b.attack)
  const token=b.attack+Math.round((t-b.timer)*10)
  if(!basic&&s.counterUntil>t&&t>until)return press('attack')
  if(expert&&b.parry&&attempt!==b.parry.uid&&gap<2.2&&c.can('attack')&&valid('attack')&&
    remaining<=monsters[id].resolve.window+.095&&remaining>.14){
    attempt=b.parry.uid;return press('attack')
  }
  if(dangerous&&remaining<(basic?.32:.18)&&guarded!==token&&p.stamina>=20&&c.can('dodge')){
   guarded=token
   if(!basic&&(!expert||p.id==='mimic'||b.attack==='triple'))return press('guard',.59)
   go(yaw+1.55);return press('dodge')
  }
  if(hold&&t<release&&(c.frame||hold==='guard')){
    out.held=[hold]
    if(p.pose==='charge'&&gap>1.85)go()
    return out
  }
  hold=undefined
  if(t<until)return out
  const wantsSwap=basic?t-entered>7.5:s.chargeSpent>=300||t-entered>(expert&&!s.tripleCd?3.65:5.5)
  if(wantsSwap&&!s.switchCd&&(!c.frame||expert&&s.quick)){
   const next=(s.index+1)%3
   return press(next===s.team.findIndex((_,i)=>i!==s.index)?'swap1':'swap2')
  }
  if(c.frame&&!(expert&&c.can('attack')))return out
  if(p.hp<=89&&p.potions>0&&!c.frame&&(b.stage==='recovery'||b.down>1.6||b.stun>1.5))return press('potion')
  if(!basic){
   if(s.contract&&d<4.3)return go(yaw+Math.PI)
   if(s.contract&&d>9.65)return go()
   if(b.shield)return go(yaw+1.55)
   if(dangerous&&remaining<.58&&(!expert||!b.parry))return go(yaw+1.46)
   if(dangerous&&b.stage==='active'&&p.stamina>17)return press('guard',.37)
   if(p.stamina<14)return go(yaw+1.6)
  }
  if(p.id==='sniper'){
   if(!basic&&valid('third')&&!s.analysis)return press('third')
   if(!basic&&pt<180&&valid('sub'))return press('sub')
   if(d>8.1)return go()
   if(d<5.6&&!basic)return go(yaw+Math.PI)
   if(c.vars.empty)return press('main')
   if(pt>=350&&valid('main')&&(b.down>2.8||!expert&&t-entered<1.2))return press('main',3.1)
   return press('attack')
  }
  if(p.id==='mimic'&&pt>=100&&valid('main'))return press('main',.65)
  if(gap>(p.id==='prankster'?3.7:p.id==='mimic'?1.75:p.id==='tama'?3:2.32)){
   if(c.data.relay.normal.assist&&gap<4.37)return press('attack')
   return go()
  }
  switch(p.id){
   case 'greatsword':
    if(valid('main')&&pt>=300&&remaining>1.4)return press('main',1.16)
    if(!basic&&valid('sub'))return press('sub')
    break
   case 'flare':
    if(valid('main'))return press('main')
    if(!basic&&valid('third'))return press('third')
    if(!valid('attack'))return go(yaw+1.52)
    break
   case 'reaper':
    if(!basic&&pt<300&&p.hp>46&&valid('sub'))return press('sub')
    if(pt>=300)return press('main')
    break
   case 'tachi':
    if(valid('main'))return press('main')
    if(!basic&&valid('third'))return press('third')
    break
   case 'mimic':if(!basic&&valid('third'))return press('third');break
   case 'tama':
    if(valid('main'))return press('main',.74)
    if(!basic&&valid('sub'))return press('sub')
    return press('attack',.87)
   case 'prankster':
    if(valid('sub'))return press('sub',.64)
    if(!basic&&valid('third'))return press('third')
    if(!basic&&remaining>1.3)return press('main',.9)
  }
  return press('attack')
 }
 let input:Input={x:0,z:0,look:0,pressed:[],held:[]}
 for(let i=0;i<maxFrames&&!s.outcome;i++){
  if(i%(basic?10:expert?3:6)===0)input=decide()
  g.advance(input);input.pressed=[]
 }
 const damage=s.b.maxHp-s.b.hp,t=s.elapsed
 assert.equal(s.options.infiniteHp,undefined)
 assert.equal(1000+s.pointsGained-s.pointsSpent,s.points)
 assert.equal(Object.values(s.totals).reduce((a,b)=>a+b,0),damage)
 return {monster:id,level,team:team.join('>'),hp:s.b.maxHp,seed,result:s.outcome||'timeout',seconds:trim(t),
   damage,dps:trim(damage/t),gain:s.pointsGained,cost:s.pointsSpent,left:s.points,switches:s.turn,
   quick:s.quickCount,enhanced:s.terminalCount,triple:s.tripleCount,evades:s.evades,counters:s.counters,
   parries:s.parries,downs:s.downs,inputsPerSecond:trim(edges/t),finalHP:trim(s.p.hp)}
}
const median=(values:number[])=>{
  const v=values.slice().sort((a,b)=>a-b)
  return trim(v.length?(v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2:0)
}

type Row=ReturnType<typeof run>
function writeTable(path:string,rows:Row[]){
  writeFileSync(path,[Object.keys(rows[0]).join(','),...rows.map(r=>Object.values(r).join(','))].join('\n')+'\n')
}
const sweep=process.argv.includes('--sweep')
const roster=Object.values(characters).filter(c=>!c.dev&&!c.hidden).map(c=>c.id)
const parties=sweep?roster.flatMap(a=>roster.filter(b=>b!==a).flatMap(b=>roster.filter(c=>c!==a&&c!==b).map(c=>[a,b,c]))):teams
const rows:Row[]=[]
for(const id of ids){
 for(const level of (sweep?['expert']:['basic','normal','expert']) as Level[]){
  const sample=parties.flatMap(team=>(sweep?[3]:seeds).map(seed=>run(id,team,seed,level)))
  const wins=sample.filter(r=>r.result==='win')
  console.log(id,level,wins.length+'/'+sample.length,...(['seconds','inputsPerSecond','quick','enhanced','triple','parries','downs'] as const).map(k=>k+'='+median(wins.map(r=>r[k]))))
  rows.push(...sample)
 }
}
writeTable(sweep?'LINEUPS-V2.csv':'BALANCE-V2.csv',rows)
