import type { Character } from '../../types'
import base from '../greatsword/index'

export default {
  ...base,
  id:'dev-sword',
  name:"試験隊員",
  dev:true,
  base:base.id,
  terminal:'dev-pulse',
  desc:'検証用の大剣派生。獲得量が10％増え、強化交代時に衝撃波を放つ。',
  gain:base.gain * 1.1,
  skills:{ ...base.skills }
} satisfies Character
