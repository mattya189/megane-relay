// Validates both the shipping catalogue and the developer-only entries.
// Run after tools/generate.mjs to check the same modules the browser imports.
import 'tsx/esm'
import { existsSync, statSync, realpathSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { parseGlb } from './inspect-glb.mjs'

const catalog = await import('../src/registry.ts')
const { characters, monsters, fields, quests, terminals } = catalog
const errors = [], models = new Map()
const root = realpathSync('public') + sep
const populated = x => typeof x === 'string' && !!x.trim()
const positive = x => Number.isFinite(x) && x > 0
const nonnegative = x => Number.isFinite(x) && x >= 0
const color = x => Number.isInteger(x) && x >= 0 && x <= 0xffffff
const idPattern = /^[a-z][a-z0-9_-]*$/
function check(ok, msg) { if (!ok) errors.push(msg) }
function unique(entries, prefix) {
  const seen = new Set()
  for (const entry of entries) {
    check(populated(entry), prefix + ' missing ID')
    check(!seen.has(entry), prefix + ' duplicate ID ' + entry)
    seen.add(entry)
  }
}
function asset(path, ctx) {
  if (!populated(path) || /(^\/|\\|[?#:]|(^|\/)\.{1,2}(\/|$))/.test(path)) {
    errors.push(ctx + ' expects a path relative to public, got ' + path)
    return false
  }
  const file = resolve(root, path)
  if (!file.startsWith(root) || !existsSync(file) || !realpathSync(file).startsWith(root)
    || !statSync(file).isFile() || !statSync(file).size) {
    errors.push(ctx + ' missing or empty public/' + path)
    return false
  }
  return true
}
function model(path, ctx) {
  if (models.has(path)) return models.get(path)
  if (!asset(path, ctx)) return
  try {
    const { d } = parseGlb(readFileSync(resolve(root, path)))
    check(d.meshes?.length && d.scenes?.length, ctx + ' GLB has no meshes or scenes')
    const clips = (d.animations ?? []).map(a => a.name).filter(Boolean)
    unique(clips, path + ' clips')
    for (const s of d.skins ?? []) for (const idx of s.joints)
      check(d.nodes?.[idx], ctx + ' unknown bone index ' + idx)
    const record = { clips: new Set(clips) }
    models.set(path, record)
    return record
  } catch (e) { errors.push(ctx + ' ' + path + ' — ' + e.message) }
}
function reference(item, key, list, ctx) {
  const target = list[item[key]]
  check(target, ctx + ' unknown ' + key + ' ' + item[key])
  if (target?.dev && !item.dev) errors.push(ctx + ' references developer-only ' + key + ' ' + item[key])
  return target
}
const kinds = ['characters', 'monsters', 'fields', 'quests', 'terminals']
for (const kind of kinds) {
  const entries = catalog[kind]
  const source = 'src/' + kind + '/'
  for (const folder of readdirSync(source)) {
    const file = source + folder + '/index.ts'
    if (!existsSync(file)) continue
    const item = (await import('../' + file)).default
    check(item.id === folder, file + ' expected id ' + folder + ', got ' + item.id)
    check(entries[item.id], file + ' not registered')
  }
  for (const item of Object.values(entries)) {
    const ctx = kind + '/' + item.id
    check(idPattern.test(item.id) && populated(item.name), ctx + ' invalid ID or name')
    if (kind === 'characters' || kind === 'monsters')
      asset(item.thumb ?? 'thumbs/' + (item.base ?? item.id) + '.webp', ctx)
    else if (item.thumb != null) asset(item.thumb, ctx)
    if (item.model != null || kind === 'monsters' || kind === 'fields') model(item.model, ctx)
    if (item.base != null) {
      const base = reference(item, 'base', entries, ctx)
      check(item.id !== item.base && !base?.base, ctx + ' base must reference a root definition')
    }
  }
}
unique([...Object.keys(characters), ...Object.keys(monsters)], 'preview')
for (const c of Object.values(characters)) {
  const ctx = 'characters/' + c.id
  check(populated(c.role) && nonnegative(c.gain) && positive(c.speed), ctx + ' invalid role, gain or speed')
  const profile=c.relay
  for(const file of profile?.sounds??[])asset('audio/'+file+'.wav',ctx)
  for(const flow of [profile?.normal,profile?.technique,...Object.values(c.skills??{})]){
    if(flow?.impactSound)asset('audio/'+flow.impactSound+'.wav',ctx)
    if(flow?.impactColor!=null)check(color(flow.impactColor),ctx+' invalid hit color')
  }
  check(positive(profile?.pace),ctx+' missing relay pace')
  for(const key of ['normal','technique']){
    const flow=profile?.[key]
    check(positive(flow?.posture)&&nonnegative(flow?.assist)&&nonnegative(flow?.parryRange)
      &&positive(flow?.gainCap)&&positive(flow?.stop)&&flow.stop<=.12,ctx+' invalid '+key+' combat tuning')
  }
  for(const key of ['entry','counter']){
    const art=profile?.[key]
    check(populated(art?.name)&&positive(art?.range)&&positive(art?.power)&&nonnegative(art?.dash)
      &&color(art?.color)&&['cleave','flank','bite','draw','fire','scatter','toxin','pierce'].includes(art?.style)
      &&(art.hits==null||Number.isInteger(art.hits)&&art.hits>0&&art.hits<=10),ctx+' invalid '+key)
    if(art?.sound)asset('audio/'+art.sound+'.wav',ctx)
    if(art?.voice)asset('audio/'+art.voice+'.wav',ctx)
  }
  reference(c, 'terminal', terminals, ctx)
  const kit = catalog.playerKits[c.id] ?? catalog.playerKits[c.base ?? '']
  check(typeof kit?.run === 'function', ctx + ' missing combat.ts or base Kit')
  unique(c.skins ?? [], ctx + ' skins')
  for (const key of ['attack', 'main', 'sub', 'third']) {
    const s = c.skills?.[key]
    check(populated(s?.name) && populated(s?.desc) && ['gain', 'cost', 'free'].includes(s?.type), ctx + ' invalid ' + key)
    for (const [k,v] of Object.entries(s?.windows??{}))
      check(['attack','skill','guard','dodge','swap','move','quick'].includes(k)&&nonnegative(v),ctx+' invalid cancel window '+k)
    for (const k of ['cost', 'gain', 'cd','posture','assist','stop','parryRange','gainCap']) if (s?.[k] != null)
      check(nonnegative(s[k]), ctx + ' invalid ' + key + '.' + k)
  }
}
for (const m of Object.values(monsters)) {
  const ctx = 'monsters/' + m.id
  check(positive(m.hp) && positive(m.radius) && nonnegative(m.speed) && positive(m.stars)
    && Number.isInteger(m.stars) && populated(m.english), ctx + ' invalid stats or English name')
  if (m.flashResist != null) check(nonnegative(m.flashResist) && m.flashResist <= 1, ctx + ' invalid flash resistance')
  reference(m, 'field', fields, ctx)
  const behavior = m.behavior ?? monsters[m.base ?? '']?.behavior
  for (const key of ['weights','pose','body','strike'])
    check(typeof behavior?.[key] === 'function', ctx + ' missing behavior.' + key)
  const attacks = m.attacks ?? []
  check(attacks.length, ctx + ' no attacks')
  const r=m.resolve
  check(positive(r?.max)&&positive(r.down)&&positive(r.resist)&&positive(r.window)&&positive(r.stagger)
    &&positive(r.tilt)&&nonnegative(r.rest)&&Array.isArray(r.parry),ctx+' invalid posture')
  for(const id of r?.parry??[])check(attacks.some(a=>a.id===id&&a.windup>=r.window&&a.damage>0),ctx+' invalid parry '+id)
  for(const id of r?.inviolable??[])check(attacks.some(a=>a.id===id),ctx+' invalid special phase '+id)
  unique(attacks.map(a => a.id), ctx + ' attacks')
  for (const a of attacks) {
    const move = ctx + '/' + a.id
    check(populated(a.name) && populated(a.tell), move + ' missing name or tell')
    check(nonnegative(a.damage) && nonnegative(a.windup) && positive(a.active) && nonnegative(a.recovery), move + ' invalid timing or damage')
    if (a.clip && models.has(m.model))
      check(models.get(m.model).clips.has(a.clip), move + ' missing animation ' + a.clip)
  }
}
for (const f of Object.values(fields)) {
  check(positive(f.radius) && positive(f.scale) && nonnegative(f.light), 'fields/' + f.id + ' invalid dimensions or lighting')
  check([f.bg, f.fog, f.sky, f.ground, f.sun].every(color), 'fields/' + f.id + ' invalid RGB value')
}
for (const q of Object.values(quests)) {
  reference(q, 'monster', monsters, 'quests/' + q.id)
  reference(q, 'field', fields, 'quests/' + q.id)
}
for (const t of Object.values(terminals)) {
  if (t.sound) asset('audio/' + t.sound + '.wav', 'terminals/' + t.id)
  check(positive(t.duration) && color(t.color) && typeof t.update === 'function' && populated(t.desc),
    'terminals/' + t.id + ' invalid duration, color, update or description')
}
// Assets requested by the runtime outside the main character, field and boss slots.
if (characters.mimic) {
  const { meganeColors } = await import('../src/characters/mimic/moves.ts')
  for (const color of meganeColors) model('models/characters/summons/meganesama-' + color + '.glb', 'mimic summons')
}
asset('textures/face.jpeg', 'shared face texture')
asset('audio/shadow-protocol.mp3', 'battle music')
for (const path of ['fonts/OFL.txt','licenses/credits.html','licenses/three.txt','licenses/meshoptimizer.txt',
  'licenses/vite.txt','licenses/ancient-temple.txt']) asset(path, 'credits')
if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  const stats = kinds.map(k => k + '=' + Object.keys(catalog[k]).length)
  console.log('Content validated (including development entries)', ...stats, 'GLBs=' + models.size)
}
