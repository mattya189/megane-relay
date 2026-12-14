import {BufferGeometry, DynamicDrawUsage, Mesh, type Group} from 'three'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {url} from './assets'

/** Lightweight index stream. A single private index buffer is reused when
 * quality changes. Vertex data, animated pivots and contact tracks never move. */
export function drawLod(scene:Group, path?:string) {
  if (!path) return {use(_low:boolean){},dispose(){}}
  const draws: {geometry:BufferGeometry; full:Uint16Array|Uint32Array; low?:Uint32Array}[] = []
  scene.traverse(o => {
    if (!(o instanceof Mesh)) return
    const source: BufferGeometry = o.geometry
    const index = source.index
    if (!index || !(index.array instanceof Uint16Array || index.array instanceof Uint32Array)) return
    const geometry = new BufferGeometry()
    for(const [attr, data] of Object.entries(source.attributes)) geometry.setAttribute(attr,data)
    geometry.setIndex(index.clone().setUsage(DynamicDrawUsage))
    o.geometry = geometry
    draws.push({geometry,full:index.array})
  })
  let requested = false, applied = false, retired = false
  let loading:Promise<void> | undefined
  function apply(){
    if(retired || requested===applied || !draws.length || !draws[0].low) return
    applied = requested
    for(const {geometry,full,low} of draws) {
      const arr = requested ? low! : full
      geometry.index!.array.set(arr)
      geometry.index!.needsUpdate = true
      geometry.setDrawRange(0,arr.length)
    }
  }
  async function fetchIndices(file:string) {
    const [response] = await Promise.all([fetch(url(file)),MeshoptDecoder.ready])
    if (!response.ok || retired) return
    const data = await response.arrayBuffer()
    const header = new DataView(data)
    if (retired || header.getUint32(0)!==0x4d524c31 || header.getUint32(4,true)!==draws.length) return
    let offset=8
    const indices:Uint32Array[]=[]
    for (const {geometry,full} of draws) {
      const vertices=header.getUint32(offset,true), original=header.getUint32(offset+4,true)
      const count=header.getUint32(offset+8,true), bytes=header.getUint32(offset+12,true)
      offset+=16
      if (vertices!==geometry.attributes.position.count || original!==full.length
        || !count || count>original || count%3 || offset+bytes>data.byteLength) return
      const compact = new Uint32Array(count)
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(compact.buffer),count,4,new Uint8Array(data,offset,bytes))
      if (compact.some(i=>i>=vertices)) return
      indices.push(compact)
      offset+=bytes
    }
    draws.forEach((v,i)=>{v.low=indices[i]})
    apply()
  }
  return {
    use(low:boolean){
      if (retired || requested===low) return
      requested=low
      if (low && !loading) {
        // This asset is optional. Leave the original mesh visible on failure.
        loading=fetchIndices(path).catch(()=>{})
        return loading
      }
      apply()
    },
    dispose(){
      retired=true
      draws.forEach(({geometry})=>geometry.dispose())
      draws.length=0
    }
  }
}
