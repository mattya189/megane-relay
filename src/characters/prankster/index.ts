import type { Character } from '../../types'
import { pranksterWeapon, firecrackerDash, scatterCooldown } from './moves'
import { pointRules } from '../policies'
export default {
  id:'prankster',name:'パチンコ少年',role:'バランス型',gain:1.1,speed:pranksterWeapon.walk,terminal:'prankster',skins:['standard','alt'],
  desc:'移動が速いが被ダメージは1.15倍。交代時は半径9mの閃光で敵の動きを止める。',
  skills:{
    attack:{name:'パチンコ',type:'gain',desc:'3連射。射程7.2m、近距離で高威力。'},
    main:{name:'溜め撃ち',type:'gain',desc:'移動しながら溜める。獲得倍率は中溜め1.35、最大1.8。射程10.5m。'},
    sub:{name:'爆竹つけ',type:'cost',gain:0,cost:pointRules.prankster.plant,cd:firecrackerDash.cooldown,desc:'タップで100。長押し0.4秒から0.2秒ごとに最大100追加して交代。次の技の獲得・消費は一律1.5倍、爆発は1回。'},
    third:{name:'ばら撒き弾',type:'free',gain:1,cd:scatterCooldown,desc:'扇状に5発放つ。至近距離では複数命中する。'}
  },
  combo:['通常 → 速射三連弾／横付け／速溜め','回避 → すれ違い撃ち','爆竹つけ → 即起爆散弾','背後やジャスト回避後の爆竹で高速溜め']
} satisfies Character
