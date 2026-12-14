import type { Character } from '../../types'
import { emberHop, flareSpells, focusCooldown } from './moves'
export default {
  id:'flare',name:'フレア',role:'獲得型',gain:1.4,speed:6.35,terminal:'flare',skins:['standard','alt'],model:'models/characters/mobile.glb',
  desc:'近いほど魔弾が強い。強化交代後は巨大な火球が敵に向かって25m直進する。',
  relay:{sounds:['flare-1','flare-2','flare-3','flare-embers','magic-charge','magic-shot'],pace:1.12,
    normal:{impactColor:0xff7532,assist:0,parryRange:8.5,posture:4,stop:0.026,gainCap:140},
    technique:{impactColor:0xff7532,assist:0.0,parryRange:0,posture:14,stop:.048,gainCap:170},
    entry:{name:'星環爆裂弾',style:'fire',clip:'Quick1',color:0xff852c,sound:'flame-shot',range:16,power:122,dash:0,hits:1},
    counter:{name:'紅蓮三連弾',style:'fire',clip:'Twin',color:0xff852c,sound:'flame-shot',range:16,power:112,dash:0,hits:3}
  },
  skills:{
    attack:{name:'魔弾',type:'gain',cd:.9,desc:'押し続けて連射。射程8m、2m以内で威力最大。'},
    main:{name:'フレア',stop:.079,type:'cost',gain:0,cost:flareSpells[0].cost,desc:'自分の周囲を爆破。250〜399でⅠ、400〜999でⅡ、満タンでⅢ。Ⅱだけ400固定。'},
    sub:{name:'残火跳び',type:'free',gain:1,cd:emberHop.cooldown,desc:'跳んだ場所に残った炎が0.6秒後に爆発する。'},
    third:{name:'集火弾',parryRange:8.5,type:'gain',cd:focusCooldown,desc:'火を集めて威力68の弾を撃つ。'}
  },
  combo:['魔弾後に指を離す → 速詠フレア／交差残火／連火弾','速詠は威力75%と引き換えに発動が早い']
} satisfies Character
