import {ConeGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, type Texture} from 'three'
import {MimicModel} from '../legacy/mimic/model'
import {spec, type Move} from '../characters/mimic/moves'
import {smooth} from '../legacy/math'
import type {Actor} from '../types'
import type {HunterPose} from '../legacy/hunter'
import {makeFace} from './hero-face'

/** The original box, animated tongue and teeth stay on the chest rig.
 * The inhabitant unfolds from inside it and never inherits a billboard rotation. */
export function makeMimic(portrait:Texture) {
  const box=new MimicModel()
  const inside=new Group()
  const sphere=new SphereGeometry(1,12,9)
  const claw=new ConeGeometry(.05,.29,6)
  const skin=new MeshStandardMaterial({color:0x653652,roughness:.47})
  const gold=new MeshStandardMaterial({color:0xbd964d,roughness:.33,metalness:.45})
  const bone=new MeshStandardMaterial({color:0xffedce,roughness:.49})
  const seams=new MeshStandardMaterial({color:0x0f2533,emissive:0x37ffc4,emissiveIntensity:1.25})
  const chest=new Mesh(sphere,skin)
  chest.scale.set(.42,.53,.28)
  const collar=new Mesh(sphere,gold)
  collar.position.y=.342;collar.scale.set(.32,.08,.30)
  const jewel=new Mesh(sphere,seams)
  jewel.position.set(0,.336,.28);jewel.scale.set(.08,.08,.05)
  const face=makeFace(portrait,.298,.327,.249)
  face.position.set(0,.67,.085)
  inside.add(chest,collar,jewel,face)
  box.chest.add(inside)
  const arms=[-1,1].map(side=>{
    const arm=new Group(), elbow=new Group()
    arm.position.set(side*.335,.242,.04)
    const upper=new Mesh(sphere,skin)
    upper.position.y=-.28;upper.scale.set(.19,.385,.195)
    const joint=new Mesh(sphere,gold)
    joint.scale.set(.165,.118,.16)
    const fore=new Mesh(sphere,skin)
    fore.scale.set(.16,.35,.176);fore.position.y=-.303
    const fist=new Mesh(sphere,skin)
    fist.position.y=-.57;fist.scale.set(.211,.215,.2)
    for(let i=-1;i<=1;i++) {
      const nail=new Mesh(claw,bone)
      nail.rotation.set(2.88,0,.27*i)
      nail.position.set(.126*i,-.792,.095)
      elbow.add(nail)
    }
    elbow.position.y=-.56
    elbow.add(joint,fore,fist)
    arm.add(upper,elbow)
    inside.add(arm)
    return {arm,elbow,side}
  })
  box.reset()
  let time=0
  return {
    root:box.root,
    pose(dt:number,a:Actor,charge=0){
      time+=dt
      const t=a.phase
      const terminal=a.pose==='terminal'
      const state=terminal||a.pose==='select'||a.pose==='victory'?'idle':a.pose==='skill'?'swing':a.pose==='defeat'?'down':a.pose as HunterPose
      const move=a.clip&&Object.hasOwn(spec,a.clip)?a.clip as Move:undefined
      box.animate(state,state==='swing'?a.swing??3*t:state==='charge'?charge:t,dt,state==='run'?1:0,
        a.combo??0,charge>.02||a.combo===3,move,a.pt??t)
      const emerge=terminal?smooth(t/.10)*(1-smooth((t-.918)/.082)):0
      const pulse=Math.sin(time*3.94)
      const resting=state==='idle'||state==='run'
      if(resting)box.lid.rotation.x=-.78-.045*pulse-.90*emerge
      const open=smooth((-box.lid.rotation.x-.24)/.5)
      const leap=terminal?Math.sin(Math.PI*Math.min(1,t/.23)):0
      const bite=terminal?Math.max(0,1-Math.abs(t-.636)*13):0
      const windup=terminal?smooth((t-.685)/.111):0
      const slam=terminal?smooth((t-.803)/.077):0
      const sweep=Math.sin((t-.24)*Math.PI*6)*emerge
      inside.visible=open>.01
      chest.visible=emerge>.01
      inside.scale.setScalar((.29+.48*open)*(1+1.04*emerge+.28*bite))
      inside.position.set(.10*sweep,.63+.12*open+.015*pulse+.84*emerge+.44*leap+.37*windup-.95*slam,
        .196+.109*open+.53*emerge+.47*bite+.42*slam)
      inside.rotation.set(.32*bite-.46*windup+1.14*slam,-.86*sweep,.07*pulse)
      face.rotation.x=-.065+.025*pulse+.27*bite
      for(const {arm,elbow,side} of arms){
        const reach=emerge*(1+side*sweep)
        arm.visible=inside.visible&&emerge>.01
        arm.rotation.set(-.61-reach*.61-1.58*windup+1.21*slam,0,side*(.42+.57*reach-.58*windup))
        elbow.rotation.set(-1.11+.52*emerge+.32*slam,.09*side,side*(.34+.17*reach))
      }
    }
  }
}
