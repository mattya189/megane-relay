import type { Character } from '../../types'
import { mimicWeapon, leapCooldown, mimicCooldown } from './moves'
import { pointRules } from '../policies'
export default {
  id:'mimic',name:'ミミック',role:'消費攻撃型',gain:.9,speed:mimicWeapon.walk,terminal:'mimic',skins:['standard','alt'],
  desc:'ジャストガードは1秒受付、成功すると60pt獲得。交代後は箱の中の怪物が4秒間暴れる。',
  skills:{
    attack:{name:'噛みつき',type:'gain',desc:'近距離で3連続噛みつき。'},
    main:{name:'召喚',type:'cost',gain:0,cost:pointRules.mimic.cast,cd:mimicCooldown,desc:'緑は回復、青は強撃、紫は毒。長押しで連続召喚。5体ごとに8秒待機。'},
    sub:{name:'大噛み',type:'gain',desc:'0.77秒の溜めで最大威力。通常命中直後のタップで連続噛み。'},
    third:{name:'飛び噛み',type:'free',gain:1,cd:leapCooldown,desc:'最大3.5m前方へ飛びかかる。'}
  },
  combo:['通常命中 → 巻き込み噛み／追撃召喚','大噛み命中 → 強襲召喚','回避 → 潜り噛み','ジャストガード → 怨返し／即応召喚']
} satisfies Character
