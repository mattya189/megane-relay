import type { Character } from '../../types'
import { markCooldown } from './moves'
import { pointRules } from '../policies'
export default {
  id:'reaper',name:'死神使い',role:'終末型',gain:.9,speed:6.35,terminal:'reaper',skins:['standard','alt'],model:'models/characters/reaper.glb',
  desc:'HPが減るほど通常の鎌が強くなる。死神解放の総威力は直前の消費量の60%。',
  skills:{
    attack:{name:'鎌斬り',type:'gain',desc:'通常3段。長押しで魂啜り、回避直後に影刈り。'},
    main:{name:'死線断ち',type:'cost',gain:0,cost:1,desc:'全ポイントを同じ数値の基準ダメージに変換して交代。'},
    sub:{name:'血装',type:'gain',cd:4,desc:'HP13と引き換えに150pt獲得。通常の鎌を4秒間1.25倍に強化。'},
    third:{name:'刻印',type:'free',gain:1,cost:pointRules.reaper.mark,cd:markCooldown,desc:'8秒間、味方の有効打に実ダメージの50%の追加pt。再入力で刻印回収。'}
  },
  combo:['通常命中 → 血鎌斬り／追命刻印','影刈り → 影縫い','3段目命中 → 魂葬刈り／冥界断ち']
} satisfies Character
