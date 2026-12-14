import type { Character } from '../../types'
import { sniper, analysis } from './moves'
export default {
  id:'sniper',name:'スナイパー',role:'獲得型',gain:1.4,speed:6.35,terminal:'sniper',skins:['standard','alt'],model:'models/characters/hood-sniper.glb',
  desc:'得意距離は6〜8m。強化リレー時に敵へ付いた起爆弾は後続の攻撃で最大8回起爆。',
  relay:{sounds:['sniper-snap','sniper-ready','sniper-blast','sniper-hum','metal-swipe','sniper-scan','sniper-cell'],pace:1.11,
    normal:{impactColor:0x7be0fa,assist:0,parryRange:12,posture:4,stop:0.026,gainCap:140},
    technique:{impactColor:0x7be0fa,assist:0.0,parryRange:0,posture:10,stop:.048,gainCap:170},
    entry:{name:'間合い撃ち',style:'pierce',clip:'escape',color:0x4edfff,sound:'sniper-blast',range:30,power:119,dash:3.25,hits:1},
    counter:{name:'零秒狙撃',style:'pierce',clip:'quick',color:0x4edfff,sound:'sniper-blast',range:30,power:116,dash:0,hits:1}
  },
  skills:{
    attack:{name:'速射',type:'gain',desc:'素早く撃つ。次の見極めショットに命中補正。'},
    main:{name:'見極め',type:'cost',gain:0,cost:1,desc:'長押しで3秒かけて500pt消費。最大で必中、威力600。射撃後は同ボタンで再装填。'},
    sub:{name:'計画撤退',type:'free',gain:0,cd:sniper.stepCooldown,desc:'後退して250ptを補給する。交代先は自分で選べる。'},
    third:{name:'弱点分析',type:'gain',cd:analysis.cooldown,desc:'8秒間、命中による獲得ptが1.5倍。交代しても有効。'}
  },
  combo:['速射 → 観測弾／連携見極め','回避 → 回避分析']
} satisfies Character
