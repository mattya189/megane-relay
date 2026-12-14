import type { Character } from '../../types'
import { flightCooldown, tachiWeapon } from './moves'
import { pointRules } from '../policies'
export default {
  id:'tachi',name:'太刀',role:'通常攻撃型',gain:1.2,speed:tachiWeapon.walk,terminal:'tachi',skins:['standard','alt'],model:'models/characters/kogetsu.glb',
  desc:'見切り成功から手数で押す。強化交代すると5連撃から月形の斬撃へつなぐ。',
  relay:{sounds:['tachi-draw','tachi-cut','tachi-moon','tachi-parry','tachi-sheathe','tachi-kiai-ha','tachi-kiai-sei'],pace:1.13,
    normal:{impactColor:0xf85685,assist:2.8,parryRange:4.65,posture:4,stop:0.026,gainCap:140},
    technique:{impactColor:0xf85685,assist:3.36,parryRange:0,posture:11,stop:.048,gainCap:170},
    entry:{name:'紅蓮一閃',style:'draw',clip:'DrawCut',color:0xff4779,sound:'tachi-draw',range:4,power:122,dash:7,hits:1,voice:'tachi-kiai-ha'},
    counter:{name:'居合返し',style:'draw',clip:'Riposte',color:0xff4779,sound:'tachi-draw',range:4,power:116,dash:4.8,hits:1,voice:'tachi-kiai-sei'}
  },
  skills:{
    attack:{name:'連続斬り',type:'gain',desc:'3連撃。回避後0.65秒以内は抜刀一閃に派生。'},
    main:{name:'断月斬',type:'cost',gain:0,cost:pointRules.tachi.moon,desc:'3回斬る。400pt未満なら全消費、400以上なら200消費。'},
    sub:{name:'見切り',type:'gain',cd:4,desc:'0.26秒以内に攻撃を受けると無効化して斬り返す。'},
    third:{name:'飛翔斬り',type:'free',gain:1,cd:flightCooldown,desc:'跳躍して2連撃。連携中は旋花斬、月技後は散花離脱斬。'}
  },
  combo:['通常3段 → 連月斬','見切り斬り → 返し断月斬','断月斬 → 散花離脱斬']
} satisfies Character
