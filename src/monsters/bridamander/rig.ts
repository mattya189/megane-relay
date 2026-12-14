import {AdditiveBlending, BufferAttribute, BufferGeometry, DataTexture, Group, LinearFilter,
  MathUtils, Matrix4, Mesh, MeshStandardMaterial, Object3D, Points, PointsMaterial, Texture, Vector3} from 'three'
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js'
import type {Boss} from '../../types'
import type {BossRig} from '../../visual/boss'

const {smoothstep} = MathUtils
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

export async function createRig(root:Group, gltf:GLTF):Promise<BossRig> {
  const lights = weddingLights(root)
  // GLTFLoader does not apply KHR_materials_variants. Use the supplied black
  // porcelain and crimson veil maps when the encounter enters BlackVows.
  const transitions: {mesh: Mesh, normal: MeshStandardMaterial, dark: MeshStandardMaterial}[] = []
  const privateTextures = new Set<Texture>()
  const models: Mesh[] = []
  gltf.scene.traverse(obj=>{ if(obj instanceof Mesh) models.push(obj) })
  await Promise.all(models.map(async mesh => {
    const normal = mesh.material
    if (!(normal instanceof MeshStandardMaterial)) return
    const primitive = gltf.parser.json.meshes[normal.name === 'Veil' ? 1 : 0].primitives[0]
    const variant = primitive.extensions?.KHR_materials_variants?.mappings[0]?.material
    if (variant === undefined) return
    const dark: MeshStandardMaterial = (await gltf.parser.getDependency('material', variant)).clone()
    dark.vertexColors = normal.vertexColors
    dark.forceSinglePass = normal.forceSinglePass
    for (const texture of [dark.map, dark.emissiveMap]) if (texture) privateTextures.add(texture)
    transitions.push({mesh, normal, dark})
  }))
  let time = 0
  return {
    extraMaterials: transitions.map(t=>t.dark),
    deathClip: {name:'Defeated', seconds:1.6},
    pose(dt,b){
      time += dt
      for (const {mesh, normal, dark} of transitions) mesh.material = b.black ? dark : normal
      lights.update(b, time)
    },
    dispose() {
      lights.dispose()
      privateTextures.forEach(t => t.dispose())
    }
  }
}
