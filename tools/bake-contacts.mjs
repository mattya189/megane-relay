// Sample any GLB supported by the inspector into combat-space tracks.json.
// All samples are taken with the same loader and mixer as the renderer.
import { AnimationMixer, LoopOnce, Vector3 } from 'three'
import { writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { loadGeometry } from './inspect-glb.mjs'

const { values, positionals } = parseArgs({
  options:{
    fps:{type:'string',default:'30'},
    steps:{type:'string'},
    front:{type:'string',default:'+Z'},
    scale:{type:'string',default:'1'},
    out:{type:'string'},
    clip:{type:'string',multiple:true},
    help:{type:'boolean'}
  },allowPositionals:true
})
if (values.help || !positionals.length) {
  console.log('node tools/bake-contacts.mjs <file.glb> <node[:x,y,z]> ... [--front +Z] [--scale 1] [--fps 30 | --steps count] [--clip name] [--out tracks.json]')
  process.exit(0)
}
const [file,...labels] = positionals
const fps=Number(values.fps), scale=Number(values.scale)
if (!labels.length || !(fps > 0 && fps <= 240) || !(scale > 0 && Number.isFinite(scale))) {
  throw Error('Specify one or more nodes, a positive scale and a sample rate of up to 240 Hz')
}
const fixedSteps = values.steps == null ? undefined : Number(values.steps)
if (fixedSteps !== undefined && (!Number.isSafeInteger(fixedSteps) || fixedSteps < 1))
  throw Error('Steps must be a positive integer')
const rot = { '+X':-Math.PI/2, '-X':Math.PI/2, '+Z':0, '-Z':Math.PI }[values.front]
if (!Number.isFinite(rot)) throw Error('Expected --front +Z, -Z, +X or -X')
if (values.out && !values.out.endsWith('.json')) throw Error('Output should be a JSON file')
const { scene,animations } = await loadGeometry(file)
const points = labels.map(label => {
  const i = label.lastIndexOf(':')
  const hasOffset = i !== -1 && label.slice(i+1).includes(',')
  const name = hasOffset ? label.slice(0,i) : label
  const offset = hasOffset ? label.slice(i+1).split(',').map(Number) : [0,0,0]
  if (offset.length !== 3 || !offset.every(Number.isFinite)) throw Error('Invalid local offset ' + label)
  const part = scene.getObjectByName(name)
  if (!part) throw Error('No node named ' + name)
  return {part,offset:new Vector3(...offset)}
})
const tracks = Object.create(null)
const mixer = new AnimationMixer(scene)
const p = new Vector3()
const sin=Math.sin(rot)*100*scale, cos=Math.cos(rot)*100*scale
function row() {
  scene.updateMatrixWorld(true)
  return points.flatMap(({part,offset}) => {
    p.copy(offset).applyMatrix4(part.matrixWorld)
    return [Math.round(cos*p.x+sin*p.z), Math.round(cos*p.z-sin*p.x)]
  })
}
const rest = row()
for (const clip of animations) {
  if (values.clip && !values.clip.includes(clip.name)) continue
  if (Object.hasOwn(tracks,clip.name)) throw Error('Duplicate clip ' + clip.name)
  const action = mixer.clipAction(clip).setLoop(LoopOnce,1)
  action.clampWhenFinished = true
  action.play()
  action.paused = true
  const steps = fixedSteps ?? Math.max(1,Math.ceil(clip.duration*fps))
  const frames = []
  for (let i=0; i<=steps; i++) {
    action.time = i*clip.duration/steps
    mixer.update(0)
    frames.push(row())
  }
  tracks[clip.name]=frames
  action.stop()
}
for (const clip of values.clip ?? []) if (!tracks[clip]) throw Error('Unknown clip ' + clip)
tracks.Idle ??= [rest, rest]
const text = JSON.stringify(tracks)
if (values.out) {
  await writeFile(values.out,text)
  console.log('Wrote', values.out, Object.keys(tracks).length, 'clips,', points.length, 'contact points')
} else console.log(text)
