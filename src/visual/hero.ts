// Relay adapter for tarunru-hunt game/src (8361328). No title state, saved
// data, audio services or network clients are shared with the original game.
import {
  Color, Group, InstancedMesh, Mesh, MeshStandardMaterial, Points, SkinnedMesh,
  SRGBColorSpace, type Material, type Object3D, type Texture,
} from 'three'
import type {Actor} from '../types'
import {HunterModel, type HunterPose} from '../legacy/hunter'
import {ReaperModel} from '../legacy/reaper/model'
import {TachiModel} from '../legacy/tachi/model'
import {FlareModel} from '../legacy/flare/model'
import {NaganotamaModel} from '../legacy/naganotama/visuals'
import {branches, type Branch} from '../characters/reaper/moves'
import {swordNames, type SwordPose} from '../characters/greatsword/moves'
import {shotMoves, type TrickPose} from '../characters/prankster/moves'
import {arts} from '../characters/tama/moves'
import {smooth} from '../legacy/math'
import {makeMimic} from './hero-mimic'
import {makeFace} from './hero-face'
import {loadTex} from './assets'

export type HeroRig = {root:Group; pose(dt:number,a:Actor,charge?:number):void}
export type Hero = HeroRig & {dispose():void}
const swing=(a:Actor)=>a.swing??Math.max(0,Math.min(3,a.phase*3))
const tachiClips:Record<string,string>={
  idle:'BattleIdle',guard:'Guard',run:'Run',hit:'Hit',down:'Down',rise:'Rise',
  dodge:'RollF',drink:'Drink',select:'Select',victory:'Victory',defeat:'Defeat',
}
const flareClips:Record<string,string>={
  idle:'Idle',guard:'Guard',run:'Run',hit:'Hit',down:'Death',rise:'Hit',
  dodge:'Dodge',swing:'EnergyShot',skill:'Dodge',victory:'Victory',defeat:'Death',
}
function makeTama(portrait:Texture):HeroRig {
  const tama=new NaganotamaModel(portrait)
  const modes=['float','field','spent','beam','recoil','prepare','step','hurt']
  return {root:tama.root,pose(dt,a,charge=0){
    const t=a.phase, terminal=a.pose==='terminal'
    type Mode=Parameters<NaganotamaModel['pose']>[1]
    const mode:Mode=terminal?'prepare':a.clip&&(Object.hasOwn(arts,a.clip)||modes.includes(a.clip))?a.clip as Mode:
      a.pose==='charge'?'beam':a.pose==='swing'?'recoil':a.pose==='dodge'?'step':
      a.pose==='guard'?'field':a.pose==='hit'||a.pose==='down'?'hurt':'float'
    const q=terminal?t:mode==='step'?t:mode==='beam'||mode==='prepare'?charge:mode==='float'?0:a.pt??t
    tama.pose(dt,mode,q,a.pose==='run'?1:0)
    tama.body.scale.setScalar(terminal?1-.63*smooth(t/.82)+.73*smooth((t-.82)/.18):1)
  }}
}
async function makeTachi(portrait:Texture):Promise<HeroRig> {
  const model=await TachiModel.load()
  const head=model.root.getObjectByName('Head')!
  model.root.traverse(n=>{
    if(n instanceof Mesh&&n.material.name?.includes('porcelain')&&n.material.name.includes('face')) n.visible=false
  })
  const face=makeFace(portrait,.099,.136,.099)
  face.position.set(0,.127,.045)
  head.add(face)
  let last=''
  return {root:model.root,pose(dt,a){
    const t=a.phase,terminal=a.pose==='terminal'
    let name=a.clip||tachiClips[a.pose]||'BattleIdle'
    let time=['run','guard','idle','select'].includes(a.pose)?undefined:a.pt??t
    if(terminal) {
      name=t<.30?'Whirl':t<.63?'TwinMoon':'Moon'
      time=t<.30?t/.30*.58:t<.63?(t-.30)/.33*.85:(t-.63)/.37*1.05
    }
    const moon=name.includes('Moon')
    if((moon||terminal||name==='Riposte')&&name!==last)model.petalsBurst()
    model.pose(name,dt,terminal||moon?100:name==='BattleIdle'?30:56,16,time)
    last=name
  }}
}
async function makeFlare(portrait:Texture,alt:boolean):Promise<HeroRig> {
  const model=await FlareModel.load()
  if(alt)model.setDarkSkin(true)
  const head=model.root.getObjectByName('head')!
  for(const n of head.children) {
    if(n.name==='face'||n.name==='Blink_eyelid') n.visible=false
  }
  const face=makeFace(portrait,.155,.191,.147)
  face.position.set(0,.121,.048)
  head.add(face)
  return {root:model.root,pose(dt,a){
    const t=a.phase
    model.root.position.y=0
    if(a.pose==='drink')return model.drink(a.pt??1.5*t)
    const terminal=a.pose==='terminal'
    const name=terminal?'Quick1':a.clip&&model.hasClip(a.clip)?a.clip:flareClips[a.pose]||'Idle'
    const jump=name==='Cross'||name==='Dodge'
    if(jump)model.root.position.y=.32*Math.sin(Math.PI*t)
    model.pose(name,dt,terminal?Math.min(.42,t*.78):
      name==='Run'||name==='Guard'||name==='Idle'?undefined:name==='Dodge'?.60*t:a.pt??t)
  }}
}

async function makeHunter(id:string,portrait:Texture):Promise<HeroRig>{
  const model=new HunterModel()
  const frame=new Group()
  frame.add(model.root)
  let joint:Object3D=model.head
  let face
  if(id==='reaper'){
    model.equipReaper(await ReaperModel.load())
    joint=model.head.getObjectByName('Mask')!
    joint.traverse(n=>{
      if(n instanceof Mesh&&['Ivory mask','Eye sockets','Bloodstone'].includes(n.material.name))n.visible=false
    })
    face=makeFace(portrait,.214,.236,.166)
    face.position.set(0,.213,.116)
  }else if(id==='sniper'){
    await model.prepareSniper()
    model.equipSniper(true)
    joint=model.head.getObjectByName('Head')!
    face=makeFace(portrait,.173,.207,.154)
    face.position.set(-.008,.112,.085)
  }else if(id==='prankster'){
    model.equipPrankster(true)
    face=makeFace(portrait,.296,.269,.243)
    face.position.set(0,.095,.096)
  }else{
    face=makeFace(portrait,.237,.251,.188)
    face.position.set(0,.135,.121)
  }
  joint.add(face)
  let clock=0
  return {root:frame,pose(dt,a,charge=0){
    clock+=dt
    const terminal=a.pose==='terminal', t=a.phase, time=a.pt??t
    const state:HunterPose=a.pose==='reload'||a.pose==='select'?'idle':a.pose==='skill'||terminal?'swing':
      a.pose==='defeat'?'down':a.pose as HunterPose
    const run=state==='run'?1:0
    const phase=state==='swing'?swing(a):state==='charge'?charge:t
    const clip=a.clip
    model.root.scale.setScalar(1)
    model.root.rotation.y=0
    model.root.position.y=state==='idle'?.013*Math.sin(clock*3.5):0
    if(id==='reaper'){
      model.reaperBlood=terminal||('status' in a&&String(a.status).includes('血装'))
      model.reaperBranch=terminal?'bloodArc':clip&&Object.hasOwn(branches,clip)?clip as Branch:
        clip==='deathline'?'underworld':clip==='siphon'?'burial':clip==='mark'?'pursuit':clip==='shadow'?'pin':undefined
      if(terminal){
        model.root.scale.setScalar(1+1.04*smooth(t/.089)*(1-smooth((t-.925)/.075)))
        model.root.rotation.y=Math.PI*8*t
        model.pose('swing',3*((t*8)%1),dt,0,0)
        return
      }
    }
    if(id==='sniper') {
      const motion=terminal?'fire':a.pose==='reload'?'reload':clip==='scan'||clip==='observe'||clip==='evadeScan'||
        clip==='escape'||clip==='recoil'||clip==='step'||clip==='linked'||clip==='reaim'?clip:
        state==='charge'?'focus':state==='swing'?'fire':'idle'
      model.setSniperMotion(motion,terminal?.75*t:time,terminal?1:charge)
    }
    if(id==='prankster') {
      const move=terminal?'quickRelease':clip&&(Object.hasOwn(shotMoves,clip)||['sidePlant','quickDraw','quickRelease'].includes(clip))?
        clip as TrickPose:undefined
      model.setTrickPose(move,terminal?.58*t:time,terminal?1:charge,1,0,1,false)
      model.lightPrankster(terminal?1-t:charge*.7)
      if(terminal)model.root.position.y=.31*Math.sin(Math.PI*t)
    }
    const drawing=clip==='linked'||clip==='rushCharge'
    const art=clip&&(!drawing||state==='charge')&&Object.hasOwn(swordNames,clip)&&id==='greatsword'?clip as SwordPose:undefined
    if(terminal&&id==='greatsword'){
      model.root.rotation.y=12*Math.PI*t
      model.pose('swing',1.38+.105*Math.sin(t*12*Math.PI),dt,0,0,false,false,false,'wheel')
      model.spinBlade(t)
      return
    }
    model.pose(state,art==='counter'||art==='parry'?time:phase,dt,a.combo??0,run,false,clip==='sidePlant',a.pose==='reload',art)
  }}
}

const idle:Actor={pose:'idle',phase:0,move:'',yaw:0,x:0,z:0}
function palette(root:Object3D) {
  const seen=new Set<Material>()
  const veil=new Color(0x76caff)
  root.traverse(n=>{
    if(!(n instanceof Mesh)||n.name==='RelayPortrait')return
    for(const m of Array.isArray(n.material)?n.material:[n.material]) {
      if(!(m instanceof MeshStandardMaterial)||seen.has(m))continue
      seen.add(m)
      m.color.lerp(veil,.30)
      m.emissive.lerp(veil,.04)
    }
  })
}
type RigFactory = (portrait:Texture,skin:string)=>HeroRig|Promise<HeroRig>
const extensions=import.meta.glob<{default:RigFactory}>('../characters/*/rig.ts')
export async function createHero(id:string,skin='standard',base?:string):Promise<Hero>{
  const portrait=await loadTex('textures/face.jpeg')
  portrait.colorSpace=SRGBColorSpace
  const alt=skin==='alt'
  const entry=extensions['../characters/'+id+'/rig.ts']
  const key=base??id
  const rig=entry?await (await entry()).default(portrait,skin):
      key==='flare'?await makeFlare(portrait,alt):
      key==='tachi'?await makeTachi(portrait):
      key==='tama'?makeTama(portrait):
      key==='mimic'?makeMimic(portrait):
      await makeHunter(key,portrait)
  if(!entry&&alt&&key!=='flare')palette(rig.root)
  rig.pose(0,key==='tachi'?{...idle,pose:'select'}:idle)
  const root=new Group()
  root.name='Hero_'+id
  root.add(rig.root)
  root.updateMatrixWorld(true)
  return {root,pose:rig.pose,dispose(){
    root.removeFromParent()
    const resources=new Set<{dispose():void}>()
    root.traverse(n=>{
      if(n instanceof SkinnedMesh)resources.add(n.skeleton)
      if(n instanceof InstancedMesh)resources.add(n)
      if(n instanceof Mesh||n instanceof Points){
        resources.add(n.geometry)
        for(const m of Array.isArray(n.material)?n.material:[n.material])resources.add(m)
      }
    })
    resources.forEach(r=>r.dispose())
    root.clear()
  }}
}
