import type { TerminalDef } from '../../types'
import { pulse, terminalHit } from '../../core/terminal-skills'

export default {
  id:'dev-pulse',
  name:"試験・残光波",
  dev:true,
  desc:'0.4秒後に半径4.5mの衝撃波を1回放つ。',
  duration:.95,
  color:0xa5eaff,
  update(g,t) {
    if (t.elapsed < .4 || t.seq) return
    t.seq++
    pulse(g, t, 'ring', 4.5, .45)
    terminalHit(g, t, 120, 4.5)
  }
} satisfies TerminalDef
