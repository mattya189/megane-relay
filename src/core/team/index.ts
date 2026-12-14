import type {State,Options,Input,ControlOptions} from '../../types'
import {characters,fields,monsters} from '../../registry'
import {clamp} from '../math'
export const defaultControls=():ControlOptions=>({
 simple:false,approach:true,aim:true,locked:true,cue:true,camera:1,shake:.6,effects:1,buttonSize:1,opacity:.95,positions:{}
})
export const emptyInput=():Input=>({x:0,z:0,held:[],pressed:[],look:0})
export const defaults:Options={team:['greatsword','flare','reaper'],monster:'boarscissor'}
export function initialState(o:Options):State{
 const options={...o,team:[...o.team]}
 if(o.team.length!==3||new Set(o.team).size!==3||!o.team.every(id=>characters[id]))throw Error('異なる3人を選んでください')
 const m=monsters[o.monster]
 if(!m)throw Error('対象のモンスターを確認できません')
 const f=fields[o.field??m.field]
 if(!f)throw Error('フィールドが見つかりません')
 const training=o.training||o.tutorial
 if(!training){for(const k of ['infiniteHp','infiniteStamina','fixedPoints','noCd','enemyOff','fixedEnemyHp','attack','terminal','points'] as const)delete options[k]}
 if(o.tutorial) Object.assign(options,{training:true,points:1000,enemyOff:true,fixedEnemyHp:true,infiniteHp:true,infiniteStamina:true})
 return {
  controls:{...defaultControls(),...options.controls},elapsed:0,stop:0,slow:0,impact:0,pulse:0,
  chargeSpent:0,quick:false,quickCount:0,tripleCd:0,contributed:[-100,-100,-100],counterUntil:0,
  evades:0,counters:0,parries:0,downs:0,
  time:0,options,team:options.team,index:0,turn:0,
  p:{x:0,z:o.tutorial?1.25:7.5,yaw:Math.PI,pose:'idle',move:'',phase:0,id:o.team[0],hp:130,stamina:100,potions:5,invincible:0,charge:0,cd:{},status:'',canSwitch:true},
  b:{posture:m.resolve.max,down:0,resist:0,stagger:0,id:m.id,x:0,z:-2,yaw:0,pose:'Idle',move:'',phase:0,hp:m.hp,maxHp:m.hp,parts:[{x:0,z:-2,r:m.radius}],stun:0,black:false,shield:0,warning:'',hit:0,attack:'',stage:'idle',timer:0,duration:1,dead:false},
  points:clamp(Math.round(options.points??1000),0,1000),switchCd:0,terminals:[],effects:[],log:[],totals:Object.fromEntries(o.team.map(id=>[id,0])),
  contract:0,contractWarning:false,mark:0,analysis:0,chain:0,stacks:0,outcome:'',tutorial:o.tutorial?1:0,field:f,lock:options.controls?.locked??true,yaw:Math.PI,pointsGained:0,pointsSpent:0,terminalCount:0,tripleCount:0,link:0,linkWindow:0,flashUntil:0,flashCount:0,
 }
}
