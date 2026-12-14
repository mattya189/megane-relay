// Release resolves under /<repository>/. The portable build supplies local blobs.
export function url(asset:string){
 const path=asset.replace(/^\//,'')
 if(import.meta.env.MODE==='portable'){
  const get=(globalThis as typeof globalThis & {relayAsset:(path:string)=>string}).relayAsset
  return get(path)
 }
 return import.meta.env.BASE_URL+path
}
