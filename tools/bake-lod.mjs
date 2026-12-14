// Offline-only draw index generation. Does not alter geometry, node IDs, skin
// weights, textures, telegraph emitters or the contact volumes of a monster.
import {writeFile} from 'node:fs/promises'
import optimizer from 'meshoptimizer'
import {loadGeometry} from './inspect-glb.mjs'

const {MeshoptEncoder,MeshoptSimplifier} = optimizer
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
for (const id of ['boarscissor','measurpent']) {
  const path = 'public/models/monsters/'+id
  const {scene} = await loadGeometry(path+'.glb')
  const maps = new Map()
  const snake = id === 'measurpent'
  scene.traverse(mesh=>{
    if (!mesh.isMesh) return
    // Match the traversal order and per-material grouping of measure-batch.ts.
    // Decimate links *separately*, before joining their index ranges, to avoid
    // welding together vertices of different animated segments at rest.
    const key = snake ? mesh.name.split('_').at(-1).replace(/Pulse\d+/,'Pulse') : mesh.name
    const group = maps.get(key) ?? {index:[],vertexCount:0,fullCount:0}
    const g = mesh.geometry, pos = g.attributes.position, idx = Uint32Array.from(g.index.array)
    let compact = idx
    const mark = key==='Pulse' || key==='Iris' || key==='Sense' || key==='LOD1_4'
    if (!mark && idx.length > 540) {
      const fur = !snake && key==='LOD1_1'
      const target = Math.floor(idx.length * (fur ? .44 : .36) / 3) * 3
      const flags = fur ? ['Prune'] : []
      const [out] = MeshoptSimplifier.simplify(idx,pos.array,3,target,fur?.011:.022,flags)
      if(out.length) compact = out
    }
    for (const v of compact) group.index.push(group.vertexCount+v)
    group.vertexCount += pos.count
    group.fullCount += idx.length
    maps.set(key,group)
  })
  const header = Buffer.alloc(8)
  header.write('MRL1')
  header.writeUInt32LE(maps.size,4)
  const chunks = [header]
  let before=0,after=0
  for (const [key,{index,vertexCount,fullCount}] of maps) {
    const data = Uint32Array.from(index)
    const compressed = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(data.buffer),data.length,4)
    const desc = Buffer.alloc(16)
    desc.writeUInt32LE(vertexCount,0)
    desc.writeUInt32LE(fullCount,4)
    desc.writeUInt32LE(data.length,8)
    desc.writeUInt32LE(compressed.length,12)
    chunks.push(desc,compressed)
    before += fullCount/3
    after += data.length/3
    console.log(key,fullCount/3,'->',data.length/3)
  }
  const bytes=Buffer.concat(chunks)
  await writeFile(path+'.lod.bin',bytes)
  console.log(id,before,'->',after,'triangles,',bytes.length,'bytes')
}
