import type { Character } from '../../types'
import { advancingSlash, greatsword } from '../weapon'
import { counterTiming } from './moves'
import { pointRules } from '../policies'
export default {
  id:'greatsword',name:'大剣',role:'消費攻撃型',gain:1,speed:greatsword.walk,terminal:'greatsword',skins:['standard','alt'],
  desc:'最大溜めからさらに毎秒250ptを注ぎ込める。強化交代後は大剣が3秒間回転する。',
  relay:{sounds:['sword-light','sword-heavy','sword-charge','guard-raise'],pace:1.07,
    normal:{impactColor:0xffce80,assist:2.12,parryRange:4.6,posture:6,stop:0.043,gainCap:140},
    technique:{impactColor:0xffce80,assist:2.54,parryRange:0,posture:11,stop:.048,gainCap:170},
    entry:{name:'落星斬り',style:'cleave',clip:'lift',color:0xffbd52,sound:'sword-heavy',range:3.5,power:139,dash:5,hits:1},
    counter:{name:'踏み込み反撃斬り',style:'cleave',clip:'counterHit',color:0xffbd52,sound:'sword-heavy',range:3.5,power:135,dash:4.5,hits:1}
  },
  skills:{
    attack:{name:'斬撃',type:'gain',desc:'3段斬り。回避後は回避斬り、最大溜め後は引き戻し。'},
    main:{name:'溜め斬り',stop:.083,posture:18,windows:{quick:.59,swap:.59,dodge:.56,guard:.61,move:.74,attack:.82,skill:.8},type:'cost',gain:0,cost:pointRules.greatsword.tap,desc:'タップで100、長押しで150→300→毎秒250。追加100ごとに威力＋20%。'},
    sub:{name:'踏み込み',assist:4.5,parryRange:4.7,type:'free',gain:1,cd:advancingSlash.cooldown,desc:'前進しながら斬る。続けて通常で追撃斬り、溜めで突進溜め。'},
    third:{name:'反撃斬り',type:'gain',cd:counterTiming.cooldown,desc:'構えて0.18秒後から0.45秒、攻撃を受けて斬り返す。'}
  },
  combo:['通常 → 連携溜め／旋回斬り／受け流し','ジャストガード → 剛刃反撃','踏み込み → 追撃斬り → 連携溜め']
} satisfies Character
