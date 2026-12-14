// Adapted from mattya189/tarunru-hunt game/src at 8361328.
import { greatsword, type WeaponData } from '../weapon'

export const tachiWeapon:WeaponData={...greatsword,name:'太刀',walk:7}
export const moves={
  Slash1:{label:'横斬り',duration:.46,reach:3.2,travel:.12,gain:7,beats:[[.10,.23,28]]},
  Slash2:{label:'斬り上げ',duration:.52,reach:3.2,travel:.20,gain:8,beats:[[.14,.29,34]]},
  Slash3:{label:'踏み込み斬り',duration:.67,reach:3.2,travel:.65,gain:11,beats:[[.21,.39,39]]},
  Leap:{label:'飛翔斬り',duration:.70,reach:3.2,travel:3.5,gain:5,beats:[[.18,.30,24],[.40,.53,36]]},
  TwinMoon:{label:'連月斬',duration:.85,reach:4.5,travel:.80,gain:0,beats:[[.10,.28,63],[.42,.63,106]]},
  CounterMoon:{label:'返し断月斬',duration:.90,reach:4.5,travel:.60,gain:0,beats:[[.10,.23,60],[.25,.40,60],[.53,.72,90]]},
  Whirl:{label:'旋花斬',duration:.58,reach:3.8,travel:0,gain:5,beats:[[.08,.23,28],[.32,.48,38]]},
  Retreat:{label:'散花離脱斬',duration:.55,reach:3.2,travel:-3,gain:8,beats:[[.08,.20,45]]},
  Read:{label:'見切り構え',duration:.26,reach:0,travel:0,gain:0,beats:[]},
  Riposte:{label:'見切り斬り',duration:.46,reach:3.2,travel:1.70,gain:0,beats:[[.08,.24,100]]},
  Miss:{label:'見切り失敗',duration:.65,reach:0,travel:0,gain:0,beats:[]},
  Moon:{label:'断月斬',duration:1.05,reach:4.5,travel:.63,gain:0,beats:[[.105,.25,47],[.34,.49,56],[.57,.77,92]]},
  DrawCut:{label:'抜刀一閃',duration:.50,reach:3.2,travel:3,gain:10,beats:[[.10,.29,45]]},
} as const
export type Technique=keyof typeof moves
export const isMoon=(move?:Technique)=>move==='Moon'||move==='TwinMoon'||move==='CounterMoon'
export function moonRoute(source?:Technique){
  return source==='Slash3'?'TwinMoon':source==='Riposte'?'CounterMoon':'Moon'
}
export function flightRoute(source?:Technique){
  return isMoon(source)?'Retreat':source?.startsWith('Slash')?'Whirl':'Leap'
}
export const flightCooldown=7
export const tachiFollowupGrace=.60
export const tachiDodgeGrace=.65
