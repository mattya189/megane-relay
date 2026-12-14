// Scaffolds are playable in ?dev=1, but each new definition must opt into release.
// Run from the project root. No generated definition can overwrite another entry.
import { parseArgs } from 'node:util'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const kinds = {
  character: 'Character', monster: 'Monster', terminal: 'TerminalDef', field: 'Field', quest: 'Quest'
}
const rules = {
  character: ['base','terminal'], monster: ['base','field','manual'],
  field: ['base'], quest: ['monster','field'], terminal: []
}
const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    help:{type:'boolean'}, name:{type:'string'}, base:{type:'string'}, terminal:{type:'string'},
    field:{type:'string'}, monster:{type:'string'}, manual:{type:'boolean'}
  }
})
const [kind,id] = positionals
if (!Object.hasOwn(kinds, kind)) throw Error('Expected ' + Object.keys(kinds).join(', '))
if (args.help || !id) {
  console.log('npm run create:' + kind + ' -- <id> [--name 表示名] ' +
    rules[kind].map(k => '[--' + k + (k === 'manual' ? ']' : ' id]')).join(' '))
  process.exit(0)
}
if (positionals.length !== 2) throw Error('Use --name for the display name')
for (const key of Object.keys(args))
  if (!['name','help',...rules[kind]].includes(key)) throw Error('Unknown option for ' + kind + ' --' + key)
function valid(key) {
  if (!/^[a-z][a-z0-9_-]*$/.test(key) || Object.hasOwn(Object.prototype, key))
    throw Error('ID must start with a lowercase letter. Use only lowercase letters, digits, "-" or "_".')
  return key
}
function lookup(type, key) {
  const source = 'src/' + type + 's/' + valid(key) + '/index.ts'
  if (!existsSync(source)) throw Error('Missing source ' + source)
  return key
}
const folder = 'src/' + kind + 's/' + valid(id)
if (existsSync(folder)) throw Error('Already exists ' + folder)
if ((kind === 'character' && existsSync('src/monsters/' + id)) ||
    (kind === 'monster' && existsSync('src/characters/' + id)))
  throw Error('A character and a monster cannot share a preview ID')
if (kind === 'quest' && existsSync('src/monsters/' + id))
  throw Error('Choose a distinct quest ID to avoid the automatic monster quest')
const name = (args.name ?? id).trim()
if (!name || /[<>&"']/.test(name)) throw Error('Use a nonempty plain-text name')
let source = "import type { " + kinds[kind] + " } from '../../types'\n"
const properties = ["id:'" + id + "'", 'name:' + JSON.stringify(name), 'dev:true']
function inherit(defaultId) {
  const base = lookup(kind,args.base ?? defaultId)
  source += "import base from '../" + base + "/index'\n"
  properties.unshift('...base')
  if (kind !== 'field') properties.push("base:base.id")
}
const ref = (key, value) => properties.push(key + ":'" + lookup(key,value) + "'")
switch (kind) {
  case 'field':
    inherit('heian')
    properties.push('bg:0x49385e', 'fog:0x826386', 'sun:0xff9e66')
    break
  case 'character':
    inherit('greatsword')
    if (args.terminal) ref('terminal',args.terminal)
    properties.push('gain:base.gain * 1.1', 'skills:{ ...base.skills }')
    break
  case 'monster':
    inherit('boarscissor')
    if (args.field) ref('field',args.field)
    properties.push('english:' + JSON.stringify(id.toUpperCase()), 'hp:Math.round(base.hp * .85)',
      'quest:' + (!args.manual), 'attacks:base.attacks.map(a => ({ ...a }))')
    break
  case 'quest':
    ref('monster',args.monster ?? 'boarscissor')
    ref('field',args.field ?? 'heian')
    break
  case 'terminal':
    source += "import { pulse, terminalHit } from '../../core/terminal-skills'\n"
    properties.push("desc:'0.4秒後に半径4.5mの衝撃波を1回放つ。'", 'duration:.95', 'color:0xa5eaff',
      `update(g,t) {
    if (t.elapsed < .4 || t.seq) return
    t.seq++
    pulse(g, t, 'ring', 4.5, .45)
    terminalHit(g, t, 120, 4.5)
  }`)
    break
}
source += '\nexport default {\n  ' + properties.join(',\n  ') + '\n} satisfies ' + kinds[kind] + '\n'
mkdirSync(folder)
writeFileSync(folder + '/index.ts', source, { flag:'wx' })
execFileSync(process.execPath, ['tools/generate.mjs'], {stdio:'inherit'})
console.log('Created ' + folder + '/index.ts (dev:true). Run npm run validate:content and npm test.')
