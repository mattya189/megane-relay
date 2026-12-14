import type { Character } from '../../types'
import { naganotama, tamaSlots } from './moves'
export default {
  id:'tama',name:'玉',role:'終末型',gain:1,speed:6.35,terminal:'tama',skins:['standard','alt'],
  desc:'毒の範囲は6mから2mへ縮む。交代の0.8秒後にHPを5%消費して大爆発。',
  skills:{
    attack:{name:'眼鏡光線',type:'gain',desc:'長押しで最大0.86秒溜める。射程14m。'},
    main:{name:'劇毒',type:'free',gain:1,cd:naganotama.cooldown,desc:'0.7秒長押しで展開、離して設置。5秒後に累積毒ダメージ＋200pt消費して爆発。'},
    sub:{name:'毒玉',type:'gain',cd:tamaSlots.charge.cooldown,desc:'毒玉を撃つ。命中後1秒間は凝縮で遠隔爆破。'},
    third:{name:'凝縮',type:'gain',cd:tamaSlots.condense.cooldown,desc:'周囲に毒を放つ。劇毒展開中はフィールドを早期爆破。'}
  },
  combo:['光線 → 毒光追撃／毒線破裂','毒玉 → 毒玉凝縮','回避 → 反転毒弾','ジャストガード → 毒返し／劇毒反発','劇毒 → 劇毒拡散弾／劇毒大凝縮']
} satisfies Character
