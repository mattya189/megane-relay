import { Group, type Object3D } from 'three'
import { characters } from '../registry'
import type { Effect, State } from '../types'
import { meganeColors, megane } from '../characters/mimic/moves'
import { disposeTree, loadGLB } from './assets'

const paths=meganeColors.map(id=>'models/characters/summons/meganesama-'+id+'.glb')
type Pool={origin:Object3D,copies:Object3D[],cursor:number}

/** Reuse each spirit's mesh and materials across casts. A stale load may
 * complete after a retry, but must never attach to the next encounter. */
export class Summons {
  readonly root=new Group()
  private pools=new Map<number,Pool>()
  private session?:State
  get assets(){return this.session?paths:[]}
  async prepare(s:State){
    this.session=s
    if(!s.team.some(id=>(characters[id]?.base??id)==='mimic'))return
    await Promise.all(paths.map((path,i)=>{
      return loadGLB(path).then(({scene})=>{
        if(this.session!==s){disposeTree(scene);return}
        this.pools.set(megane[meganeColors[i]].color,{origin:scene,copies:[],cursor:0})
      }).catch(()=>{/* The FX renderer keeps a matching colored orb if offline. */})
    }))
  }
  frame(s:State){
    for(const pool of this.pools.values()){
      for(let i=0;i<pool.cursor;i++)pool.copies[i].visible=false
      pool.cursor=0
    }
  }
  show(e:Effect){
    const pool=this.pools.get(e.color)
    if(!pool)return false
    const index=pool.cursor++
    if(!pool.copies[index]){
      pool.copies[index]=pool.origin.clone()
      this.root.add(pool.copies[index])
    }
    const body=pool.copies[index]
    body.visible=true
    body.position.set(e.x,e.y??1.02,e.z)
    body.rotation.y=(e.yaw??0)+Math.PI
    body.scale.setScalar(e.radius/.32*.6)
    return true
  }
  clear(){
    this.session=undefined
    this.root.clear()
    for(const pool of this.pools.values())disposeTree(pool.origin)
    this.pools.clear()
  }
}
