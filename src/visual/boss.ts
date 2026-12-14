import {
  AdditiveBlending, AnimationAction, AnimationMixer, BufferAttribute, BufferGeometry,
  Color, DataTexture, Group, LinearFilter, LoopOnce, MathUtils, Matrix4, Mesh,
  MeshStandardMaterial, Object3D, Points, PointsMaterial, Skeleton, SkinnedMesh,
  Texture, Vector3
} from 'three'
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js'
import type {Boss} from '../types'
import {boarMotion} from './boar-pose'
import {batchMeasuringTape, installReelLight} from './measure-batch'

const {clamp, smoothstep} = MathUtils
const emitters: Record<string, RegExp> = {
  kiss: /^(Throat|Breath)$/,
  bite: /^Breath$/,
  rings: /^Ring/,
  vow: /^(Ring|Vows)/,
  finale: /^(Finale|Ring|Jet)/,
  black: /^(Finale|Vows|Rose|Jet)/,
  aisle: /^Shoulder/,
  stomp: /^Sole_F/,
  bells: /^Bell_/,
  veil: /^Jet_/,
  petals: /^Petal_/,
  bouquet: /^(Rose|Bud)/,
  tail: /^Rose$/,
}

/** The authored emitter locators are animated along with the wedding veil.
 * Draw the local warning lights as a single batch, independent of floor telegraphs. */
function weddingLights(root: Group) {
  const nodes = new Map<string, Object3D[]>()
  for (const [key, filter] of Object.entries(emitters)) {
    const points: Object3D[] = []
    root.traverse(o => {
      if (o.name.startsWith('FX_') && filter.test(o.name.slice(3))) points.push(o)
    })
    nodes.set(key, points)
  }
  const image = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < 32 * 32; i++) {
    const d = Math.hypot((i % 32) - 15.5, (i >> 5) - 15.5) / 16
    image.set([255, 255, 255, 255 * Math.max(0, 1 - d) ** 2.7], i * 4)
  }
  const map = new DataTexture(image, 32, 32)
  map.magFilter = LinearFilter
  map.needsUpdate = true
  const mat = new PointsMaterial({
    map, size: 1.59, depthWrite: false, blending: AdditiveBlending, transparent: true,
    toneMapped: false,
  })
  const geo = new BufferGeometry()
  const capacity = Math.max(...Array.from(nodes.values(), g => g.length))
  const position = new BufferAttribute(new Float32Array(capacity * 3), 3)
  geo.setAttribute('position', position)
  const cloud = new Points(geo, mat)
  cloud.frustumCulled = false
  cloud.visible = false
  root.add(cloud)
  const toLocal = new Matrix4(), p = new Vector3()
  return {
    update(b: Boss, time: number) {
      const active = nodes.get(b.attack)
      cloud.visible = !!active && (b.stage === 'windup' || b.stage === 'active') && !b.dead
      if (!cloud.visible || !active) return
      root.updateMatrixWorld(true)
      toLocal.copy(root.matrixWorld).invert()
      let i = 0
      for (const slot of active) {
        p.setFromMatrixPosition(slot.matrixWorld).applyMatrix4(toLocal)
        position.setXYZ(i++, p.x, p.y, p.z)
      }
      position.needsUpdate = true
      geo.setDrawRange(0, i)
      const power = b.stage === 'active' ? 1 : smoothstep(b.timer / b.duration, 0, 1)
      mat.color.setHex(b.black ? 0xff182c : 0xffb657).multiplyScalar(2.3)
      mat.opacity = .49 + .43 * power + .08 * Math.sin(28 * time)
      mat.size = (i > 6 ? .55 : 1.1) * (1.1 + power * 1.8)
    },
    dispose() { geo.dispose(); mat.dispose(); map.dispose() }
  }
}

function snakeOverlay(scene: Group) {
  const sections = scene.getObjectByName('root')!.children.filter(o => /^(body_|neck_|head$)/.test(o.name))
  const drum = scene.getObjectByName('reel_root')!
  const offsets = new Float32Array(sections.length)
  let roll = 0
  return {
    before() {
      if (!offsets[offsets.length - 1]) return
      sections.forEach((s, i) => { s.position.y -= offsets[i] })
      offsets.fill(0)
    },
    after(b: Boss, dt: number) {
      if (b.attack === 'roll' && b.stage === 'active') roll -= dt * 9.3
      else roll = MathUtils.damp(roll, Math.round(roll / (2 * Math.PI)) * (2 * Math.PI), 7, dt)
      drum.rotation.z = roll
      if (b.attack !== 'hammer') return
      const ratio = b.timer / (b.duration || 1)
      const up = b.stage === 'windup' ? smoothstep(ratio, .15, .83)
        : b.stage === 'active' ? 1 - smoothstep(ratio, 0, .26) : 0
      sections.forEach((s, i) => {
        offsets[i] = up * 3.9 * smoothstep(i / sections.length, .29, .98)
        s.position.y += offsets[i]
      })
    }
  }
}

/** Asset loader owns the immutable GLTF. Per-fight skeletons and effects are private. */
export async function createBoss(id: string, gltf: GLTF) {
  const root = new Group()
  const scene = cloneRig(gltf.scene) as Group
  root.add(scene)
  const serpent = id === 'measurpent', bride = id === 'bridamander'
  if (serpent) scene.rotation.y = -Math.PI / 2
  const disposeTape = serpent ? batchMeasuringTape(scene) : undefined
  const tape = serpent ? snakeOverlay(scene) : undefined
  const lights = bride ? weddingLights(root) : undefined
  const mixer = new AnimationMixer(scene)
  const boar = id === 'boarscissor' ? boarMotion(scene, gltf.animations, mixer) : undefined
  const actions = new Map<string, AnimationAction>()
  if (!boar) {
    for (const c of gltf.animations) {
      const action = mixer.clipAction(c).setLoop(LoopOnce, 1)
      action.clampWhenFinished = true
      actions.set(c.name, action)
    }
  }
  const skeletons = new Set<Skeleton>()
  const materials = new Map<MeshStandardMaterial, {base: Color, glow: Color, power: number}>()
  const privateMaterial = (material: MeshStandardMaterial) => {
    const mat = material.clone()
    if (mat.transparent) mat.forceSinglePass = true
    materials.set(mat, {base: mat.color.clone(), glow: mat.emissive.clone(), power: mat.emissiveIntensity})
    return mat
  }
  const models: Mesh[] = []
  let phase: {value: number} | undefined
  scene.traverse(obj => {
    if (!(obj instanceof Mesh)) return
    if (obj instanceof SkinnedMesh) {
      skeletons.add(obj.skeleton)
      obj.frustumCulled = false
    }
    models.push(obj)
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(m => m instanceof MeshStandardMaterial ? privateMaterial(m) : m)
    } else if (obj.material instanceof MeshStandardMaterial) {
      obj.material = privateMaterial(obj.material)
      if (serpent && obj.name === 'tape_Pulse') phase = installReelLight(obj.material)
    }
  })
  // GLTFLoader does not apply KHR_materials_variants. Use the supplied black
  // porcelain and crimson veil maps when the encounter enters BlackVows.
  const transitions: {mesh: Mesh, normal: MeshStandardMaterial, dark: MeshStandardMaterial}[] = []
  const privateTextures = new Set<Texture>()
  if (bride) {
    await Promise.all(models.map(async mesh => {
      const original = mesh.material
      if (!(original instanceof MeshStandardMaterial)) return
      const assoc = gltf.parser.associations.get(gltf.scene.getObjectByName(mesh.name)!)
      const primitive = gltf.parser.json.meshes[assoc?.meshes ?? (original.name === 'Veil' ? 1 : 0)].primitives[0]
      const variant = primitive.extensions?.KHR_materials_variants?.mappings[0]?.material
      if (variant === undefined) return
      const dark = privateMaterial(await gltf.parser.getDependency('material', variant))
      dark.vertexColors = original.vertexColors
      for (const texture of [dark.map, dark.emissiveMap]) if (texture) privateTextures.add(texture)
      transitions.push({mesh, normal: original, dark})
    }))
  }
  const glow = new Color()
  let current: AnimationAction | undefined
  let time = 0, deathTime = 0
  function pose(dt: number, b: Boss) {
    time += dt
    if (b.dead) deathTime += dt
    else deathTime = 0
    for (const {mesh, normal, dark} of transitions) mesh.material = b.black ? dark : normal
    if (boar) boar(dt, b)
    else {
      const name = b.dead ? (bride ? 'Defeated' : 'Exhaust') : b.pose
      const action = actions.get(name) ?? actions.get('Idle') ?? actions.values().next().value
      if (action) {
        tape?.before()
        if (action !== current) {
          current?.stop()
          current = action
          current.reset().play()
          current.paused = true
        }
        const duration = action.getClip().duration
        const progress = b.dead ? deathTime / (bride ? 1.6 : 1.1) : b.phase
        action.time = clamp(progress || 0, 0, 1) * duration
        mixer.update(0)
        tape?.after(b, dt)
      }
    }
    if (phase) phase.value = time * (b.attack === 'limit' ? 3.2 : .83)
    const flash = clamp(b.hit * 6 || 0, 0, 1)
    const charge = b.stage === 'windup' ? smoothstep(b.timer / b.duration, .03, .98) : b.stage === 'active' ? 1 : 0
    for (const [mat, saved] of materials) {
      mat.color.copy(saved.base).lerp(glow.setHex(0xffffff), flash * .34)
      mat.emissive.copy(saved.glow)
      mat.emissiveIntensity = saved.power
      if (serpent && (mat.name.startsWith('Pulse') || mat.name === 'Core')) {
        const hot = b.attack === 'limit' || b.attack === 'hammer'
        mat.emissive.setHex(hot ? 0xff1106 : 0xff9318)
        mat.emissiveIntensity = .31 + (hot ? 5 : 1.9) * charge
      }
      if (mat.name === 'shell' && b.shield > 0) mat.emissive.setHex(0x163976)
      if (b.stun > 0) mat.emissive.add(glow.setRGB(.13, .094 + .04 * Math.sin(time * 14), .016))
      if (flash > 0) mat.emissive.add(glow.setRGB(.36, .13, .065).multiplyScalar(flash))
    }
    lights?.update(b, time)
  }
  function dispose() {
    root.removeFromParent()
    mixer.stopAllAction()
    mixer.uncacheRoot(scene)
    skeletons.forEach(s => s.dispose())
    materials.forEach((_, m) => m.dispose())
    privateTextures.forEach(t => t.dispose())
    lights?.dispose()
    disposeTape?.()
    root.clear()
  }
  return {root, pose, dispose}
}
