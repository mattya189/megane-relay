import type { Monster } from '../../types'
import base from '../boarscissor/index'

export default {
  ...base,
  id:'dev-boar',
  name:"試験獣・朱鋏",
  dev:true,
  base:base.id,
  field:'dev-dusk',
  english:"DEV-BOAR",
  hp:370,
  quest:false,
  attacks:base.attacks.map(a => ({ ...a, damage:Math.ceil(a.damage*.5) }))
} satisfies Monster
