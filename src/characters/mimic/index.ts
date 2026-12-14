import type { Character } from '../../types'
import { mimicWeapon, leapCooldown, mimicCooldown } from './moves'
import { pointRules } from '../policies'
export default {
  id:'mimic',name:'ミミック',role:'消費攻撃型',gain:.9,speed:mimicWeapon.walk,terminal:'mimic',skins:['standard','alt'],
  desc:'ジャストガードは1秒受付、成功すると60pt獲得。強化交代後は箱の中の怪物が4秒間暴れる。',
  relay:{sounds:['mimic-snap','mimic-launch','mimic-charge','mimic-counter','summon'],pace:1.12,
    normal:{impactColor:0x8be8bd,assist:2.25,parryRange:3.8,posture:6,stop:0.026,gainCap:140},
    technique:{impactColor:0x8be8bd,assist:2.7,parryRange:0,posture:9,stop:.048,gainCap:170},
    entry:{name:'捕食跳躍',style:'bite',clip:'leap',color:0x72ffbd,sound:'mimic-snap',range:3.2,power:130,dash:5.4,hits:1},
    counter:{name:'飛び噛み返し',style:'bite',clip:'revenge',color:0x72ffbd,sound:'mimic-snap',range:3.2,power:126,dash:4.8,hits:1}
  },
  skills:{
    attack:{name:'噛みつき',type:'gain',desc:'近距離で3連続噛みつき。'},
    main:{name:'召喚',type:'cost',gain:0,cost:pointRules.mimic.cast,cd:mimicCooldown,desc:'緑は回復、青は強撃、紫は毒。長押しで連続召喚。5体ごとに8秒待機。'},
    sub:{name:'大噛み',type:'gain',desc:'0.77秒の溜めで最大威力。通常命中直後のタップで連続噛み。'},
    third:{name:'飛び噛み',type:'free',gain:1,cd:leapCooldown,desc:'最大3.5m前方へ飛びかかる。'}
  },
  combo:['通常命中 → 巻き込み噛み／追撃召喚','大噛み命中 → 強襲召喚','回避 → 潜り噛み','ジャストガード → 怨返し／即応召喚']
} satisfies Character
