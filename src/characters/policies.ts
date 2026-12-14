// Variable costs are evaluated on confirmation. Quoting a button never mutates state.
import { flareSpells } from './flare/moves'
import { sniper } from './sniper/moves'
export const pointRules = {
  greatsword:{ tap:100, partial:150, full:300, rate:250, powerDenominator:500 },
  reaper:{ mark:100, markTime:8, bloodHP:.1, bloodGain:150 },
  prankster:{ plant:100, hold:.4, interval:.2, boost:1.5, charge:[1,1.35,1.8] },
  sniper:{ max:500, retreat:250 },
  tama:{ fixed:200 },
  mimic:{ cast:100, guard:60 },
  tachi:{ moon:200 }
} as const

// A reserve below one more cast is folded into this move.
export function lastCharge(points:number, minimum:number) {
  return points<minimum ? 0 : points<minimum*2 ? points : minimum
}
export function flareCost(p:number) {
  const tier=p>=flareSpells[2].cost?2:p>=flareSpells[1].cost?1:p>=flareSpells[0].cost?0:-1
  return {tier,cost:tier===1?flareSpells[1].cost:tier<0?0:p}
}
// Charge payments use cumulative rounded totals, so they don't depend on tick size.
export function swordCostAt(time:number, partialTime:number, fullTime:number, released:boolean) {
  const cfg=pointRules.greatsword
  if(time+1e-9>=fullTime) return cfg.full+Math.round((time-fullTime)*cfg.rate)
  if(time+1e-9>=partialTime)return cfg.partial
  return released?cfg.tap:0
}
export const sniperCostAt=(seconds:number)=>Math.round(Math.min(seconds/sniper.fullTime,1)*pointRules.sniper.max)

// The base cost must be available. If only the multiplier would exceed the
// reserve, the boosted shot stays at full strength and empties the remainder.
export function firecrackerCost(points:number,base:number,armed:boolean){
  if(base<=0||points<base)return 0
  return Math.min(points,Math.round(base*(armed?pointRules.prankster.boost:1)))
}
