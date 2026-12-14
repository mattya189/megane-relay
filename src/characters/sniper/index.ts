import type { Character } from '../../types'
import { sniper, analysis } from './moves'
export default {
  id:'sniper',name:'スナイパー',role:'獲得型',gain:1.4,speed:6.35,terminal:'sniper',skins:['standard','alt'],model:'models/characters/hood-sniper.glb',
  desc:'得意距離は6〜8m。通常交代時に敵へ付いた起爆弾は後続の攻撃で最大8回起爆。',
  skills:{
    attack:{name:'速射',type:'gain',desc:'素早く撃つ。次の見極めショットに命中補正。'},
    main:{name:'見極め',type:'cost',gain:0,cost:1,desc:'長押しで3秒かけて500pt消費。最大で必中、威力600。射撃後は同ボタンで再装填。'},
    sub:{name:'計画撤退',type:'free',gain:0,cd:sniper.stepCooldown,desc:'250pt供給して即時交代。終末技は発動しない。'},
    third:{name:'弱点分析',type:'gain',cd:analysis.cooldown,desc:'8秒間、命中による獲得ptが1.5倍。交代しても有効。'}
  },
  combo:['速射 → 観測弾／連携見極め','回避 → 回避分析']
} satisfies Character
