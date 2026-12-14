// Adapted from mattya189/tarunru-hunt game/src at 8361328.
import { greatsword, type WeaponData } from '../weapon'
export const pelletDamageScale = .69
export const pranksterRecovery = .06
export const scatterCooldown=4.5
export const pranksterFollowupGrace=.60
export const pranksterDodgeGrace=.65

export const pranksterWeapon: WeaponData = {
  name:'パチンコ少年', hp:greatsword.hp, stamina:100, walk:7.55, roll:10.4,
  swings:[
    {windup:.12,active:.07,recovery:.18+pranksterRecovery,damage:29,lunge:0},
    {windup:.105,active:.07,recovery:.18+pranksterRecovery,damage:30,lunge:0},
    {windup:.14,active:.07,recovery:.24+pranksterRecovery,damage:46,lunge:0},
  ],
  charge:{windup:.12,active:.09,recovery:.38+pranksterRecovery,damage:57,lunge:0},
}

export const heavyPellet = {
  partialTime:.42, fullTime:.88, autoReleaseTime:1.68, partialPower:1.35, fullPower:1.85,
}

export const quickHeavyPellet = { ...heavyPellet, partialTime:.25, fullTime:.50 }

export const linkedHeavyPellet = { ...heavyPellet, fullTime:.74 }
export const sidePlant = { ...{distanceRatio:.87,moveDuration:.235,cooldown:2.5,reach:1.47},
  windup:.30, activeUntil:.36, dodgeAfter:.40, duration:.48 }
export const shotMoves = {
  spread:{label:'ばら撒き弾', times:[.14], angles:[0,-12.5,12.5,-25,25], damage:29, range:6.5, duration:.44},
  burst:{label:'速射三連弾', times:[.12,.22,.32], angles:[0], damage:17, range:8, duration:.45},
  pass:{label:'すれ違い撃ち', times:[.10,.20], angles:[0], damage:22, range:7.5, duration:.32},
  retreat:{label:'即起爆散弾', times:[.18], angles:[0,-14,14], damage:12, range:6.5, duration:.42},
} as const
export type ShotMove = keyof typeof shotMoves
export type TrickPose = ShotMove | 'quickDraw' | 'quickRelease' | 'sidePlant'
export const firecrackerDamage = { normal:86, full:198 }

export const firecrackerDash = {
  distanceRatio:.87, moveDuration:.235, windup:.20, activeUntil:.36,
  dodgeAfter:.37, duration:.42, cooldown:2.5, reach:1.47,
}
