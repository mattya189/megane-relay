import {AnimationMixer, Group, Mesh, type MeshStandardMaterial} from 'three'
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js'
import {boarMotion} from '../../visual/boar-pose'
import type {BossRig} from '../../visual/boss'

export function createRig(_root:Group, {scene, animations}:GLTF):BossRig {
  const mixer = new AnimationMixer(scene)
  const animate = boarMotion(scene, animations, mixer)
  const shell: MeshStandardMaterial[] = []
  scene.traverse(o => {
    if (o instanceof Mesh && o.material.name === 'shell') shell.push(o.material)
  })
  return {
    detailIndices: 'models/monsters/boarscissor.lod.bin',
    replaceClips:true,
    pose(dt,b){
      animate(dt,b)
      if (b.shield > 0) for (const mat of shell) mat.emissive.setHex(0x163976)
    },
    dispose() {
      mixer.stopAllAction()
      mixer.uncacheRoot(scene)
    }
  }
}
