import type { Character } from '../../types'
import { naganotama, tamaSlots } from './moves'
export default {
  id:'tama',name:'玉',role:'終末型',gain:1,speed:6.35,terminal:'tama',skins:['standard','alt'],
  desc:'毒の範囲は6mから2mへ縮む。強化交代の0.8秒後にHPを5%消費して大爆発。',
  relay:{sounds:['beam-release','magic-charge','magic-shot','tama-collapse'],pace:1.11,
    normal:{impactColor:0x92e747,assist:0,parryRange:11,posture:5,stop:0.026,gainCap:140},
    technique:{impactColor:0x92e747,assist:0.0,parryRange:0,posture:10,stop:.048,gainCap:170},
    entry:{name:'毒沼大玉',style:'toxin',clip:'orb',color:0x9af14d,sound:'tama-draw',range:14,power:134,dash:0,hits:1},
    counter:{name:'猛毒速射',style:'toxin',clip:'twin',color:0x9af14d,sound:'tama-draw',range:14,power:109,dash:0,hits:3}
  },
  skills:{
    attack:{name:'眼鏡光線',type:'gain',desc:'長押しで最大0.86秒溜める。射程14m。'},
    main:{name:'劇毒',type:'cost',cost:200,gain:0,gainCap:0,cd:naganotama.cooldown,desc:'0.7秒長押しで展開、離して設置。設置時に200pt消費。交代後も5秒で爆発。'},
    sub:{name:'毒玉',parryRange:10,type:'gain',cd:tamaSlots.charge.cooldown,desc:'毒玉を撃つ。命中後1秒間は凝縮で遠隔爆破。'},
    third:{name:'凝縮',type:'gain',cd:tamaSlots.condense.cooldown,desc:'周囲に毒を放つ。劇毒展開中はフィールドを早期爆破。'}
  },
  combo:['光線 → 毒光追撃／毒線破裂','毒玉 → 毒玉凝縮','回避 → 反転毒弾','ジャストガード → 毒返し／劇毒反発','劇毒 → 劇毒拡散弾／劇毒大凝縮']
} satisfies Character
