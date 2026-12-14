export type Vec = { x:number; z:number }
export type Circle = Vec & { r:number; y?:number }
export type Actor = Vec & { yaw:number; pose:string; phase:number; move:string; clip?:string; swing?:number; combo?:number; pt?:number }
export type Action = 'attack'|'main'|'sub'|'third'|'dodge'|'guard'|'potion'|'swap1'|'swap2'
export interface Input { x:number; z:number; look:number; pressed:Action[]; held:Action[]; lock?:boolean }
export interface Effect extends Vec { kind:string; color:number; radius:number; life:number; age?:number; y?:number; end?:Vec; yaw?:number; text?:string; width?:number; arc?:number; owner?:string }
export type ControlOptions = {
  simple:boolean; approach:boolean; aim:boolean; locked:boolean; cue:boolean
  camera:number; shake:number; effects:number; buttonSize:number; opacity:number
  positions:Record<string,{x:number;y:number}>
}
export type Windows = Record<'attack'|'skill'|'dodge'|'guard'|'swap'|'move'|'quick',number>
export type Flow = { assist?:number; parryRange?:number; posture?:number; stop?:number; gainCap?:number; impactColor?:number; impactSound?:string; windows?:Partial<Windows> }
export type Art = {
  name:string; clip?:string; style:'cleave'|'flank'|'bite'|'draw'|'fire'|'scatter'|'toxin'|'pierce'
  color:number; sound:string; range:number; power:number; dash:number; hits?:number; voice?:string
}
export type Fighter = { sounds?:string[]; entry:Art; counter:Art; normal:Flow; technique:Flow; pace:number }
export type Resolve = { max:number; down:number; resist:number; parry:string[]; window:number; stagger:number; tilt:number; inviolable?:string[]; rest:number }
export interface Skill extends Flow { name:string; type:'gain'|'cost'|'free'; cost?:number; gain?:number; desc:string; cd?:number }
export type Meta = {id:string;name:string;dev?:boolean;hidden?:boolean;thumb?:string;model?:string;desc?:string}
export interface Character extends Meta { relay:Fighter; role:string; gain:number; speed:number; terminal:string; skills:Record<'attack'|'main'|'sub'|'third',Skill>; base?:string; skins?:string[]; combo?:string[] }
export interface Attack extends Meta { damage:number; windup:number; active:number; recovery:number; clip:string; tell:string }
export interface Monster extends Meta { resolve:Resolve; english:string; stars:number; field:string; hp:number; speed:number; radius:number; model:string; attacks:Attack[]; ability:string; base?:string; flashResist?:number; quest?:boolean; thumbnailShot?:{camera:[number,number,number];target:[number,number,number];fov?:number;roll?:number;pose?:Partial<Boss>}; behavior?:import('./modules/attacks/timeline').Species }
export interface Field extends Meta { radius:number; scale:number; model:string; square?:boolean; bg:number; fog:number; sky:number; ground:number; sun:number; light:number }
export interface Quest extends Meta { monster:string; field:string }
export interface Options { controls?:ControlOptions; team:string[]; monster:string; field?:string; skins?:Record<string,string>; training?:boolean; tutorial?:boolean; points?:number; infiniteHp?:boolean; infiniteStamina?:boolean; fixedPoints?:boolean; noCd?:boolean; enemyOff?:boolean; fixedEnemyHp?:boolean; attack?:string; terminal?:string; seed?:number }
export interface Boss extends Actor {
 posture:number; down:number; resist:number; stagger:number; parry?:{uid:string;progress:number;open:boolean}; id:string; hp:number; maxHp:number; parts:Circle[]; stun:number; black:boolean; shield:number; warning:string; hit:number; attack:string; stage:string; timer:number; duration:number; dead:boolean }
export interface Player extends Actor { evadeOrigin?:Vec; id:string; hp:number; stamina:number; potions:number; invincible:number; charge:number; cd:Record<string,number>; status:string; canSwitch:boolean }
export interface Terminal extends Actor { id:string; name:string; owner:string; elapsed:number; duration:number; spent:number; seq:number; shot?:Vec; power?:number }
export interface Entry { time:number; owner:string; name:string; value:number; kind:'damage'|'hurt'|'gain'|'spend'|'switch'|'info' }
export interface State {
 controls:ControlOptions; elapsed:number; stop:number; slow:number; impact:number; pulse:number
 chargeSpent:number; quick:boolean; quickCount:number; tripleCd:number; contributed:number[]; counterUntil:number
 echo?:Actor & {owner:string;life:number;duration:number}
 evades:number; counters:number; parries:number; downs:number; time:number; options:Options; team:string[]; index:number; turn:number; p:Player; b:Boss; points:number; switchCd:number; terminals:Terminal[]; effects:Effect[]; log:Entry[]; totals:Record<string,number>; contract:number; contractWarning:boolean; mark:number; analysis:number; chain:number; stacks:number; outcome:''|'win'|'lose'; tutorial:number; field:Field; lock:boolean; yaw:number; pointsGained:number; pointsSpent:number; terminalCount:number; tripleCount:number; link:number; linkWindow:number; flashUntil:number; flashCount:number }
export interface Hit { cast?:string; flow?:Flow; kind?:'normal'|'skill'|'entry'|'counter'|'triple'; id:string; name:string; damage:number; owner:string; turn:number; gain:number; from?:Vec; terminal?:boolean; ranged?:boolean; commitment?:number; exact?:boolean; charge?:number }
export interface Hurt { cast?:string; persistent?:boolean; id:string; damage:number; name:string; origin:Vec; knockback?:number; unblockable?:boolean; grab?:boolean }
export interface Game {
 s:State; rng():number; uid():string
 gain(amount:number,name:string):void; spend(amount:number,name:string,total?:number):number
 hit(h:Hit):number; hurt(h:Hurt):boolean
 fx(e:Effect):void; sound(id:string):void; info(text:string):void
}
export interface Metrics { fps:number; memory:number; calls:number; objects:number; triangles:number }
export interface TerminalDef extends Meta {
  desc:string; duration:number; color:number; sound?:string
  update:(g:Game,t:Terminal,dt:number)=>void
}
