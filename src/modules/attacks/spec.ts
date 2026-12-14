import type { Attack } from '../../types'

/** All timings are seconds. The strike clock advances in game time, never RAF time. */
export function move(id:string,name:string,damage:number,windup:number,active:number,recovery:number,clip:string,tell:string,desc:string):Attack {
  return {id,name,damage,windup,active,recovery,clip,tell,desc}
}
