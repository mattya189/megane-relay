export type HunterSkin = {
  id:string
  name:string
  hunterId:string
  model:string
  compactModel?:string
  unlock:{type:string;questId:string|null}
}
