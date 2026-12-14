import type { Character } from '../../types'
import { advancingSlash, greatsword } from '../weapon'
import { counterTiming } from './moves'
import { pointRules } from '../policies'
export default {
  id:'greatsword',name:'大剣',role:'消費攻撃型',gain:1,speed:greatsword.walk,terminal:'greatsword',skins:['standard','alt'],
  desc:'最大溜めからさらに毎秒250ptを注ぎ込める。交代後は大剣が3秒間回転する。',
  skills:{
    attack:{name:'斬撃',type:'gain',desc:'3段斬り。回避後は回避斬り、最大溜め後は引き戻し。'},
    main:{name:'溜め斬り',type:'cost',gain:0,cost:pointRules.greatsword.tap,desc:'タップで100、長押しで150→300→毎秒250。追加100ごとに威力＋20%。'},
    sub:{name:'踏み込み',type:'free',gain:1,cd:advancingSlash.cooldown,desc:'前進しながら斬る。続けて通常で追撃斬り、溜めで突進溜め。'},
    third:{name:'反撃斬り',type:'gain',cd:counterTiming.cooldown,desc:'構えて0.18秒後から0.45秒、攻撃を受けて斬り返す。'}
  },
  combo:['通常 → 連携溜め／旋回斬り／受け流し','ジャストガード → 剛刃反撃','踏み込み → 追撃斬り → 連携溜め']
} satisfies Character
