import {
  AnimationAction, AnimationMixer, Color, Group, LoopOnce, MathUtils, Mesh,
  MeshStandardMaterial, Skeleton, SkinnedMesh
} from 'three'
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js'
import type {Boss} from '../types'
import {drawLod} from './boss-lod'

export interface BossRig {
  /** Override built-in clip playback for procedural or mixed motions. */
  replaceClips?: boolean
  detailIndices?: string
  deathClip?: {name:string; seconds:number}
  extraMaterials?: MeshStandardMaterial[]
  beforePose?(dt: number, b: Boss): void
  pose(dt: number, b: Boss): void
  dispose(): void
}
type RigFactory = (root:Group, gltf:GLTF, id:string) => BossRig | Promise<BossRig>
const extensions = import.meta.glob<{createRig: RigFactory}>('../monsters/*/rig.ts')

/** A species can override the visual rig, add local motion on top of a clip,
 * or use the supplied GLB tracks directly. Only the chosen rig is imported.
 * Asset cache owns original geometry and textures; this instance owns poses. */
export async function createBoss(id: string, gltf: GLTF) {
  const root = new Group()
  const scene = cloneRig(gltf.scene) as Group
  root.add(scene)
  const copies = new Map<MeshStandardMaterial, MeshStandardMaterial>()
  function privateMaterial(m: MeshStandardMaterial) {
    let mat = copies.get(m)
    if (!mat) {
      mat = m.clone()
      if (mat.transparent) mat.forceSinglePass = true
      copies.set(m, mat)
    }
    return mat
  }
  scene.traverse(obj => {
    if (!(obj instanceof Mesh)) return
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(m => m instanceof MeshStandardMaterial ? privateMaterial(m) : m)
    } else if (obj.material instanceof MeshStandardMaterial) {
      obj.material = privateMaterial(obj.material)
    }
  })
  const extension = extensions['../monsters/' + id + '/rig.ts']
  const rig = extension ? await (await extension()).createRig(root, {...gltf, scene, scenes:[scene]}, id) : undefined
  const detail = drawLod(scene,rig?.detailIndices)
  const mixer = new AnimationMixer(scene)
  const actions = new Map<string, AnimationAction>()
  if (!rig?.replaceClips) {
    for (const c of gltf.animations) {
      const action = mixer.clipAction(c).setLoop(LoopOnce, 1)
      action.clampWhenFinished = true
      actions.set(c.name, action)
    }
  }
  const skeletons = new Set<Skeleton>()
  scene.traverse(obj => {
    if (obj instanceof SkinnedMesh) {
      skeletons.add(obj.skeleton)
      obj.frustumCulled = false
    }
  })
  const materials = [...copies.values(), ...rig?.extraMaterials ?? []].map(mat => ({
    mat, base:mat.color.clone(), glow:mat.emissive.clone(), power:mat.emissiveIntensity
  }))
  const tint = new Color()
  let current: AnimationAction | undefined
  let time = 0, deathTime = 0
  function pose(dt: number, b: Boss) {
    time += dt
    deathTime = b.dead ? deathTime + dt : 0
    rig?.beforePose?.(dt, b)
    const name = b.dead ? rig?.deathClip?.name ?? 'Defeated' : b.pose
    const action = actions.get(name) ?? actions.get('Idle') ?? actions.values().next().value
    if (action) {
      if (action !== current) {
        current?.stop()
        current = action
        current.reset().play()
        current.paused = true
      }
      // Follow exactly the same timeline as the sampled combat contact tracks.
      const duration = action.getClip().duration
      const progress = b.dead ? deathTime / (rig?.deathClip?.seconds ?? duration) : b.phase
      action.time = MathUtils.clamp(progress || 0, 0, 1) * duration
      mixer.update(0)
    }
    const flash = MathUtils.clamp(b.hit * 6 || 0, 0, 1)
    for (const m of materials) {
      m.mat.color.copy(m.base)
      m.mat.emissive.copy(m.glow)
      m.mat.emissiveIntensity = m.power
    }
    rig?.pose(dt, b)
    if (b.stun > 0 || flash > 0) for (const {mat} of materials) {
      if (b.stun > 0) mat.emissive.add(tint.setRGB(.13, .094 + .04 * Math.sin(time * 14), .016))
      if (flash > 0) {
        mat.color.lerp(tint.setHex(0xffffff), flash * .34)
        mat.emissive.add(tint.setRGB(.36, .13, .065).multiplyScalar(flash))
      }
    }
  }
  function dispose() {
    root.removeFromParent()
    mixer.stopAllAction()
    mixer.uncacheRoot(scene)
    detail.dispose()
    rig?.dispose()
    skeletons.forEach(s => s.dispose())
    materials.forEach(m => m.mat.dispose())
    root.clear()
  }
  return {root, pose, lod:detail.use, dispose}
}
