import {
  Bone, BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Object3D,
  Skeleton, SkinnedMesh, type BufferGeometry
} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * Measurpent has independently keyed nodes. Its hidden, retracted sections have a
 * zero bind scale, so baking their bind matrices and then inverting loses data.
 * Keep the vertices in each pivot's local space. The palette contains the live
 * pivot world matrices, including any zero scales, with identity inverses.
 */
export function batchMeasuringTape(scene: Group) {
  const source: Mesh<BufferGeometry, MeshStandardMaterial>[] = []
  scene.traverse(n => {
    if (n instanceof Mesh && n.material instanceof MeshStandardMaterial && !(n instanceof SkinnedMesh)) {
      source.push(n as Mesh<BufferGeometry, MeshStandardMaterial>)
    }
  })
  const groups = new Map<string, { material: MeshStandardMaterial, parts: BufferGeometry[] }>()
  const pivots = new Map<Object3D, number>()
  const bones: Bone[] = []
  for (const mesh of source) {
    const parent = mesh.parent!
    let index = pivots.get(parent)
    if (index === undefined) {
      const bone = new Bone()
      bone.name = 'batch_' + parent.name
      bone.matrixAutoUpdate = false
      parent.add(bone)
      index = bones.length
      pivots.set(parent, index)
      bones.push(bone)
    }
    mesh.updateMatrix()
    const part = mesh.geometry.clone().applyMatrix4(mesh.matrix)
    const size = part.getAttribute('position').count
    const indices = new Uint16Array(4 * size)
    const weights = new Uint8Array(4 * size)
    for (let j = 0; j < size * 4; j += 4) {
      indices[j] = index
      weights[j] = 255
    }
    part.setAttribute('skinIndex', new BufferAttribute(indices, 4))
    part.setAttribute('skinWeight', new BufferAttribute(weights, 4, true))
    // All 12 luminous scale marks use the same texture / physical parameters.
    const pulse = /^Pulse(\d+)/.exec(mesh.material.name)
    if (pulse) part.setAttribute('mark', new BufferAttribute(new Float32Array(size).fill(Number(pulse[1]) / 12), 1))
    const name = pulse ? 'Pulse' : mesh.material.name
    if (!groups.has(name)) groups.set(name, {material: mesh.material, parts: []})
    groups.get(name)!.parts.push(part)
    mesh.removeFromParent()
  }
  const skeleton = new Skeleton(bones, bones.map(() => new Matrix4()))
  const geometries: BufferGeometry[] = []
  for (const [name, {material, parts}] of groups) {
    const geometry = mergeGeometries(parts)
    for (const part of parts) part.dispose()
    if (!geometry) throw new Error('メジャーペントの属性が一致しません ' + name)
    const batch = new SkinnedMesh(geometry, material)
    batch.name = 'tape_' + name
    batch.bind(skeleton, new Matrix4())
    batch.frustumCulled = false
    geometries.push(geometry)
    scene.add(batch)
  }
  return () => geometries.forEach(g => g.dispose())
}

// One moving band across the twelve scale markings. Only uniforms change in play.
export function installReelLight(material: MeshStandardMaterial) {
  const phase = {value: 0}
  material.onBeforeCompile = shader => {
    shader.uniforms.measurePhase = phase
    shader.vertexShader = 'attribute float mark; varying float vMark;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMark = mark;')
    shader.fragmentShader = 'uniform float measurePhase; varying float vMark;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.4 + pow(0.5 + 0.5 * cos(6.2831853 * (vMark - measurePhase)), 4.0) * 2.6;')
  }
  return phase
}
