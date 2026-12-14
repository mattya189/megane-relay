// Run with "node src/monsters/bake.mjs" after replacing a rig.
// Capture the battle-plane projection of the actual animated nodes. The browser and
// headless replays use the same centimetre tracks without a second GLTF scene.
import {readFileSync, writeFileSync} from 'node:fs'
import {Object3D, Vector3, Quaternion} from 'three'
function sample(path, select, excluded = []) {
  const bin = readFileSync(new URL('../../public/models/monsters/'+path+'.glb',import.meta.url))
  const length = bin.readUInt32LE(12)
  const gltf = JSON.parse(bin.subarray(20,20+length))
  const data = i => {
    const a=gltf.accessors[i], v=gltf.bufferViews[a.bufferView]
    if(a.componentType!==5126||v.byteStride) throw Error('Expected packed floats')
    return new Float32Array(bin.buffer,bin.byteOffset+length+28+(v.byteOffset||0)+(a.byteOffset||0),
      a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]))
  }
  const nodes = gltf.nodes.map(n=>{const o=new Object3D(); o.name=n.name; return o})
  gltf.nodes.forEach((n,i)=>n.children?.forEach(j=>nodes[i].add(nodes[j])))
  const byName=Object.fromEntries(nodes.map(n=>[n.name,n]))
  const root = nodes[0]
  const tracks = {}
  for (const a of gltf.animations) {
    if(excluded.includes(a.name))continue
    gltf.nodes.forEach((n,i)=>{
      nodes[i].position.fromArray(n.translation??[0,0,0])
      nodes[i].quaternion.fromArray(n.rotation??[0,0,0,1])
      nodes[i].scale.fromArray(n.scale??[1,1,1])
    })
    const channels=a.channels.map(c=>{
      const s = a.samplers[c.sampler], o=nodes[c.target.node], times=data(s.input), values=data(s.output)
      const prop=({translation:'position',rotation:'quaternion',scale:'scale'})[c.target.path]
      if(!prop||(s.interpolation??'LINEAR')!=='LINEAR') throw Error('Unsupported GLTF animation')
      let j=0
      const elem=o[prop], other=elem.clone(), q=elem instanceof Quaternion, size=q?4:3
      return {end:times.at(-1),first:times.find(t=>t>0)??Infinity,tick:t=>{
        while(j+1<times.length && times[j+1]<=t)j++
        elem.fromArray(values,j*size)
        if(j+1===times.length)return
        other.fromArray(values,(j+1)*size)
        elem[q?'slerp':'lerp'](other,Math.max(0,(t-times[j])/(times[j+1]-times[j])))
      }}
    })
    const duration=Math.max(...channels.map(c=>c.end))
    const rows=[]
    // Keep every source key, including a compressed hold in Strike. An
    // integer multiple improves the accuracy of curved joint trajectories.
    const first=Math.min(...channels.map(c=>c.first))
    const count=Math.max(1,Math.round(duration/first))*({TailSweep:3,BodyCheck:2,Spiral:5}[a.name]??1)
    for(let frame=0;frame<=count;frame++){
      channels.forEach(c=>c.tick(duration*frame/count))
      root.updateMatrixWorld(true)
      const row=[]
      for(const [node, x=0, z=0] of select(byName)){
        const p=new Vector3(x,0,z).applyMatrix4(node.matrixWorld)
        const [right,front] = path==='measurpent'?[-p.z,p.x]:[p.x,p.z]
        row.push(Math.round(right*100),Math.round(front*100))
      }
      rows.push(row)
    }
    tracks[a.name]=rows
  }
  writeFileSync(new URL('./'+path+'/tracks.json',import.meta.url),JSON.stringify(tracks))
}
sample('measurpent',n=>[
  ...Array.from({length:20},(_,i)=>[n['body_'+String(3*(i+1)).padStart(2,'0')]]),
  [n.neck_03],[n.neck_06],[n.head,.42],
])
sample('bridamander',n=>[
  [n.Pelvis],[n.Spine],[n.Chest],[n.Head,0,.91],
  [n.Foot_FL],[n.Foot_FR],[n.Foot_HL],[n.Foot_HR],
  ...[0,2,4,6,8,10,12].map(i=>[n['Tail_'+String(i).padStart(2,'0')]]),
  [n.FX_Breath],[n.FX_Jet_L2],[n.FX_Jet_R2]
], ['Breathe','Threat','Roar','TurnL','TurnR','Backstep','TwinSpin','VeilLift','Hit','Stagger','Down','Rise','Defeated'])
