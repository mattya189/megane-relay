import type {Vec,Field} from '../types'
export const distance=(a:Vec,b:Vec)=>Math.hypot(b.x-a.x,b.z-a.z)
export const yawTo=(a:Vec,b:Vec)=>Math.atan2(b.x-a.x,b.z-a.z)
export const forward=(a:Vec,yaw:number,n:number)=>({x:a.x+Math.sin(yaw)*n,z:a.z+Math.cos(yaw)*n})
export const wrap=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x))
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export function bound(v:Vec,f:Field,r=0){
 const R=f.radius-r
 if(f.square){v.x=clamp(v.x,-R,R);v.z=clamp(v.z,-R,R)}
 else{const d=Math.hypot(v.x,v.z);if(d>R){v.x*=R/d;v.z*=R/d}}
}
