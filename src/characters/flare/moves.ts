// Adapted from mattya189/tarunru-hunt game/src at 8361328.
export const emberHop = { distanceRatio:1, moveDuration:.36, duration:.42, cooldown:8,
  delay:.60, radius:1.5, damageRatio:.4, color:0xff792c } as const
export const focusCooldown = 8.5
export const flareFollowupGrace=.60
const quickSpellPower=.75
export const boltNearDamage=49, boltFarDamage=10
export const flareSpells = [
  { name:'フレアⅠ', sound:'flare-1', clip:'Flare1', cost:250, damage:180, radius:2.5, release:.20, duration:.50, dodgeDelay:.18, color:0xff792c },
  { name:'フレアⅡ', sound:'flare-2', clip:'Flare2', cost:400, damage:500, radius:4, release:.60, duration:1.20, dodgeDelay:.30, color:0xef183b },
  { name:'フレアⅢ', sound:'flare-3', clip:'Flare3', cost:1000, damage:1100, radius:6, release:1.20, duration:2.20, dodgeDelay:.45, color:0xffbc42 },
] as const
export type Spell = {name:string;sound:(typeof flareSpells)[number]['sound'];clip:string;cost:number;damage:number;radius:number;release:number;duration:number;dodgeDelay:number;color:number}
export const quickSpells:Spell[]=flareSpells.map((s,i)=>({...s,name:s.name.replace('フレア','速詠フレア'),clip:'Quick'+(i+1),
  damage:Math.round(s.damage*quickSpellPower),radius:[2.25,3.6,5.4][i],release:[.15,.4,.8][i],duration:[.42,.92,1.72][i]}))
