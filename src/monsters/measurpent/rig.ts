import {Group, MathUtils, Mesh, type MeshStandardMaterial} from 'three'
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js'
import type {Boss} from '../../types'
import type {BossRig} from '../../visual/boss'
import {batchMeasuringTape, installReelLight} from '../../visual/measure-batch'

const {smoothstep} = MathUtils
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

export function createRig(_root:Group, {scene}:GLTF):BossRig {
  scene.rotation.y = -Math.PI / 2
  const dispose = batchMeasuringTape(scene)
  const tape = snakeOverlay(scene)
  const lights: MeshStandardMaterial[] = []
  let phase: {value: number} | undefined
  scene.traverse(obj => {
    if (!(obj instanceof Mesh)) return
    if (obj.name === 'tape_Pulse') phase = installReelLight(obj.material)
    if (obj.name === 'tape_Pulse' || obj.name === 'tape_Core') lights.push(obj.material)
  })
  return {
    detailIndices: 'models/monsters/measurpent.lod.bin',
    deathClip: {name:'Exhaust', seconds:1.1},
    beforePose: tape.before,
    pose(dt,b){
      tape.after(b,dt)
      if (phase) phase.value += dt * (b.attack === 'limit' ? 3.2 : .83)
      const charge = b.stage === 'windup' ? smoothstep(b.timer / b.duration, .03, .98) : b.stage === 'active' ? 1 : 0
      const hot = b.attack === 'limit' || b.attack === 'hammer'
      for (const mat of lights) {
        mat.emissive.setHex(hot ? 0xff1106 : 0xff9318)
        mat.emissiveIntensity = .31 + (hot ? 5 : 1.9) * charge
      }
    },
    dispose,
  }
}
