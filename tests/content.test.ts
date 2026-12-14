import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'

test('5 scaffolds register in development only, broken content fails validation', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'megane-catalog-'))
  function run(args:string[], expectError?:RegExp) {
    const { status, stdout, stderr } = spawnSync(process.execPath, args, {cwd,encoding:'utf8'})
    if (expectError) {
      assert.notEqual(status,0,stdout)
      assert.match(stderr, expectError)
    } else assert.equal(status,0,stderr)
  }
  try {
    cpSync('src',join(cwd,'src'),{recursive:true})
    mkdirSync(join(cwd,'tools'))
    for(const file of ['generate','create','validate-content','inspect-glb'])
      cpSync('tools/'+file+'.mjs',join(cwd,'tools',file+'.mjs'))
    for(const path of ['node_modules','public']) symlinkSync(resolve(path),join(cwd,path),'junction')
    cpSync('package.json',join(cwd,'package.json'))
    const create = (key:string, ...args:string[])=>run(['tools/create.mjs',key,'qa-'+key,...args])
    create('field')
    create('monster','--field','qa-field','--manual')
    create('quest','--monster','qa-monster','--field','qa-field')
    create('terminal')
    create('character','--terminal','qa-terminal')
    run(['tools/validate-content.mjs'])
    run(['tools/create.mjs','field','qa-field'], /Already exists/)
    run(['tools/create.mjs','field','..'], /ID must/)
    for (const dev of [false,true]) {
      run(['--import','tsx','--input-type=module','--eval',`
        import assert from 'node:assert/strict'
        globalThis.location = {search: ${JSON.stringify(dev?'?dev=1':'')}}
        const catalog = await import('./src/registry.ts')
        for (const type of ['monster','character','field','quest','terminal']) {
          assert.equal(!!catalog[type+'s']['qa-'+type], ${dev})
        }
        assert.equal(catalog.quests['qa-monster'], undefined)
        if (${dev}) {
          const {Battle} = await import('./src/core/battle.ts')
          const q = catalog.quests['qa-quest']
          const battle = new Battle({team:['qa-character','flare','tachi'], training:true,
            monster:q.monster, field:q.field, enemyOff:true, points:300, seed:3})
          battle.s.p.z=1.3
          battle.step({x:0,z:0,look:0,pressed:['main'],held:['main']})
          for (let i=0;i<75;i++) battle.step({x:0,z:0,look:0,pressed:[],held:['main']})
          for (let i=0;i<70;i++) battle.step()
          battle.step({x:0,z:0,look:0,pressed:['swap1'],held:[]})
          for(let i=0;i<80;i++) battle.step()
          assert.equal(battle.s.field.id, 'qa-field')
          assert.equal(battle.s.b.id, 'qa-monster')
          assert.equal(battle.s.p.id, 'flare')
          assert.equal(battle.s.terminalCount, 1)
          assert.equal(battle.s.terminals.length, 0)
          assert.equal(battle.s.points, 0)
          const hits = battle.s.log.filter(e=>e.kind==='damage' && e.name==='qa-terminal')
          assert.deepEqual(hits.map(h=>h.value), [120])
        }
      `])
    }
    const mutate = (path:string, edit:(original:string)=>string, failure:RegExp) => {
      const file = join(cwd,'src',path,'index.ts')
      const text = readFileSync(file,'utf8')
      writeFileSync(file,edit(text))
      run(['tools/validate-content.mjs'], failure)
      writeFileSync(file,text)
    }
    mutate('fields/qa-field', t=>t.replace("id:'qa-field'","id:'heian'"), /Duplicate ID heian/)
    mutate('fields/qa-field', t=>t.replace('...base,',"...base, model:'not-here.glb',"), /missing or empty/)
    mutate('quests/qa-quest', t=>t.replace('dev:true','dev:false'), /developer-only/)
    mutate('monsters/qa-monster', t=>t.replace('...a }',"...a, clip:'missing' }"), /missing animation/)
  } finally {
    rmSync(cwd,{force:true,recursive:true})
  }
})

test('GLB intake and general contact baker agree with the authored serpent strike', () => {
  const model = 'public/models/monsters/measurpent.glb'
  const report = spawnSync(process.execPath, ['tools/inspect-glb.mjs',model], {encoding:'utf8'})
  assert.equal(report.status,0,report.stderr)
  const [d] = JSON.parse(report.stdout)
  assert.equal(d.forward.axis,'+X')
  assert.equal(d.meshes,163)
  assert.equal(d.clips.length,6)
  assert.equal(d.memoryMiB.unknownImages,0)
  assert.ok(d.triangles > 0 && d.groundY < .1)
  const reference = JSON.parse(readFileSync('src/monsters/measurpent/tracks.json','utf8'))
  const baked = spawnSync(process.execPath, ['tools/bake-contacts.mjs',model,'--front','+X',
    '--steps',String(reference.Strike.length-1),'--clip','Strike','body_03','neck_03','head:0.42,0,0'], {encoding:'utf8'})
  assert.equal(baked.status,0,baked.stderr)
  const actual = JSON.parse(baked.stdout).Strike
  assert.equal(actual.length,reference.Strike.length)
  const joints = [0,1,40,41,44,45]
  actual.forEach((row:number[],i:number)=>{
    assert.equal(row.length,6)
    joints.forEach((k,j)=>assert.ok(Math.abs(reference.Strike[i][k]-row[j])<=1))
  })
})
