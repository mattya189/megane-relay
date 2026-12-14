// Adapted from mattya189/tarunru-hunt game/src at 8361328.
export interface WeaponStrike { windup: number; active: number; recovery: number; damage: number; lunge: number }
export interface WeaponData {
  name: string
  hp: number
  stamina: number
  walk: number
  roll: number
  swings: [WeaponStrike, WeaponStrike, WeaponStrike]
  charge: WeaponStrike
}
export const greatswordCharge = {
  partialTime:.52, fullTime:1.12, autoReleaseTime:1.92,
  partialPower:1.60, fullPower:3.96,
} as const

export const advancingSlash = {
  distanceRatio:1, moveDuration:.34, windup:.32, activeUntil:.42,
  dodgeAfter:.48, duration:.55, cooldown:5, damageRatio:1.27,
  reach:2.86, halfAngle:Math.PI/3, // Horizontal blade reach of the first normal swing.
} as const

export const greatsword: WeaponData = {
  name: '大剣', hp: 130, stamina: 100, walk: 6.35, roll: 9,
  swings: [
    { windup: .23, active: .19, recovery: .26, damage: 49, lunge: 2.9 },
    { windup: .22, active: .2, recovery: .29, damage: 59, lunge: 3.3 },
    { windup: .36, active: .23, recovery: .46, damage: 82, lunge: 3.6 },
  ],
  charge: { windup: .18, active: .26, recovery: .56, damage: 63, lunge: 4.4 },
}

export const clamp=(v:number,low=0,high=1)=>Math.max(low,Math.min(v,high))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
