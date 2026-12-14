import {TextureLoader,Texture,Mesh,Material,SRGBColorSpace,type Object3D} from 'three'
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'

export const url=(path:string)=>import.meta.env.BASE_URL + path.replace(/^\//,'')
const images=new Map<string,Promise<Texture>>()
const models=new Map<string,Promise<GLTF>>()
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export function loadTex(path:string) {
 let promise=images.get(path)
 if(!promise){
  promise=new TextureLoader().loadAsync(url(path)).then(t=>{t.colorSpace=SRGBColorSpace;return t}).catch(e=>{images.delete(path);throw e})
  images.set(path,promise)
 }
 return promise
}
export function disposeTree(tree:Object3D,textures=false) {
 const visited=new Set<unknown>()
 tree.traverse(o=>{
  if(!(o instanceof Mesh))return
  if(!visited.has(o.geometry)){o.geometry.dispose(); visited.add(o.geometry)}
  for(const m of (Array.isArray(o.material)?o.material:[o.material]) as Material[]){
   if(!m||visited.has(m))continue
   if(textures)for(const prop of Object.values(m))if(prop instanceof Texture&&!visited.has(prop)){prop.dispose();visited.add(prop)}
   m.dispose()
   visited.add(m)
  }
  if('skeleton' in o)(o as import('three').SkinnedMesh).skeleton?.dispose()
 })
}
export async function loadGLB(path:string):Promise<GLTF>{
 let promise=models.get(path)
 if(!promise)promise=loader.loadAsync(url(path)).catch(err=>{models.delete(path);throw err})
 models.delete(path);models.set(path,promise)
 const src=await promise
 const scene=clone(src.scene) as GLTF['scene']
 const copies=new Map<Material,Material>()
 function copy(m:Material){let c=copies.get(m);if(!c){c=m.clone();copies.set(m,c)}return c}
 scene.traverse(o=>{if(o instanceof Mesh)o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material)})
 return {...src,scene,scenes:[scene]}
}
export function trimAssets(keep:Set<string>){
 for(const [path,promise] of models){
  if(keep.has(path))continue
  models.delete(path)
  void promise.then(g=>disposeTree(g.scene,true)).catch(()=>{})
 }
}
