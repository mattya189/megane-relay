// CHROMIUM_PATH=/path/to/chromium node tools/check-boss-rigs.mjs
// Compare actual Three.js animation samples against the gameplay XZ contacts.
// The check measures centre positions. It does not imply pixel-perfect outlines.
import {strict as assert} from 'node:assert'
import {existsSync, mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const cacheDir = mkdtempSync(join(tmpdir(),'relay-rig-regression-'))
const entry = join(process.cwd(),'__rig.js')
const vite = await createServer({
  configFile:false, server:{host:'127.0.0.1',port:0,hmr:false,watch:null}, cacheDir,
  plugins:[{
    name:'rig-regression',
    resolveId(id){ if(id==='/__rig.js'||id===entry) return entry },
    load(id){
      if(id===entry) return `
        export * as T from 'three'
        export {createBoss} from '/src/visual/boss.ts'
        export {loadGLB,trimAssets} from '/src/visual/assets.ts'
      `
    }
  }],
  optimizeDeps:{include:['three','three/examples/jsm/loaders/GLTFLoader.js',
    'three/examples/jsm/libs/meshopt_decoder.module.js','three/examples/jsm/utils/SkeletonUtils.js',
    'three/addons/utils/SkeletonUtils.js','three/addons/utils/BufferGeometryUtils.js']}
})
let browser
try {
  await vite.listen()
  const executablePath = [process.env.CHROMIUM_PATH,chromium.executablePath(),
    '/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p && existsSync(p))
  browser = await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']})
  const errors = []
  const page = await browser.newPage()
  page.on('console',m=>{if (m.type()==='error') errors.push(m.text())})
  page.on('pageerror',e=>errors.push(String(e)))
  await page.route('**/__test',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto(vite.resolvedUrls.local[0]+'__test')
  const output = await page.evaluate(async () => {
    const {T,loadGLB,trimAssets,createBoss} = await import('/__rig.js')
    const renderer = new T.WebGLRenderer()
    renderer.setSize(290,190)
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(46,290/190,.1,100)
    camera.position.set(7,3,8)
    camera.lookAt(0,1,0)
    scene.add(new T.HemisphereLight(0xffffff,0x99ccff,3))
    const samples = {
      measurpent: [
        ...Array.from({length:20},(_,i)=>['body_'+String(3*(i+1)).padStart(2,'0')]),
        ['neck_03'],['neck_06'],['head',.42],
      ],
      bridamander: [
        ['Pelvis'],['Spine'],['Chest'],['Head',0,.91],
        ['Foot_FL'],['Foot_FR'],['Foot_HL'],['Foot_HR'],
        ...[0,2,4,6,8,10,12].map(i=>['Tail_'+String(i).padStart(2,'0')]),
      ],
    }
    const result = {}
    for(const id of ['boarscissor','measurpent','bridamander']) {
      const data = (await import('/src/monsters/'+id+'/index.ts')).default
      const gltf = await loadGLB(data.model)
      const obj = await createBoss(id,gltf)
      scene.add(obj.root)
      // Nontrivial rotation + translation catches axis / handedness errors.
      const b = {x:1,z:-.46,yaw:.78,stage:'idle',attack:'',timer:0,duration:1,
        hit:0,shield:0,stun:0,dead:false,black:false,pose:'Idle',phase:0,parts:[]}
      obj.root.position.set(b.x,0,b.z)
      obj.root.rotation.y = b.yaw
      const out = result[id] = {clips:{},maxDelta:0,n:0,draws:[]}
      const vec = new T.Vector3()
      function compare(node, x, z, part) {
        const p = vec.set(x,0,z).applyMatrix4(node.matrixWorld)
        const d = Math.hypot(p.x-part.x,p.z-part.z)
        out.n++
        out.maxDelta = Math.max(out.maxDelta,d)
        return d
      }
      if (samples[id]) {
        const nodes = samples[id].map(([name,x=0,z=0])=>[obj.root.getObjectByName(name),x,z])
        const clips = (await import('/src/monsters/'+id+'/tracks.json')).default
        for(const key of Object.keys(clips)) {
          b.pose = key
          let peak = 0
          for(let i=0;i<=120;i++) {
            b.phase = i/120
            obj.pose(1/60,b)
            data.behavior.body(b)
            obj.root.updateMatrixWorld(true)
            nodes.forEach(([node,x,z],j)=>{ peak = Math.max(peak,compare(node,x,z,b.parts[j])) })
          }
          out.clips[key] = +peak.toFixed(4)
        }
      } else {
        // Local rest-centre of the giant right claw in shoulder coordinates.
        const shoulder = obj.root.getObjectByName('RightShoulder')
        for (const attack of ['snap','slam','shield','charge','combo']) {
          b.attack=attack
          b.stage='active'
          b.timer=['charge','combo'].includes(attack)?.83:.32
          obj.pose(1/60,b)
          data.behavior.body(b)
          obj.root.updateMatrixWorld(true)
          const p = vec.set(-2.46,-1.66,.235).applyMatrix4(shoulder.matrixWorld)
          const delta = Math.hypot(p.x-b.parts[3].x,p.z-b.parts[3].z)
          out.maxDelta = Math.max(out.maxDelta,delta)
          out.n++
          out.clips[attack] = +delta.toFixed(4)
        }
      }
      for(const attack of data.attacks) {
        Object.assign(b,{pose:attack.clip,phase:.48,attack:attack.id,stage:'windup',timer:.79})
        if (attack.id==='black') b.black=true
        obj.pose(1/60,b)
        renderer.render(scene,camera)
        out.draws.push(renderer.info.render.calls)
      }
      if (id==='bridamander') out.black = obj.root.getObjectByName('Bridamander').material.name
      out.full = renderer.info.render.triangles
      await obj.lod(true)
      renderer.render(scene,camera)
      out.low = renderer.info.render.triangles
      obj.lod(false)
      renderer.render(scene,camera)
      out.restored = renderer.info.render.triangles
      out.gpu = renderer.getContext().getError()
      obj.dispose()
      trimAssets(new Set())
      await new Promise(resolve=>setTimeout(resolve,10))
      out.mem = {...renderer.info.memory}
    }
    renderer.dispose()
    return result
  })
  console.log(JSON.stringify(output,null,2))
  assert.deepEqual(errors,[])
  const budgets = {
    boarscissor:{delta:.25,calls:5,points:5}, measurpent:{delta:.045,calls:7,points:16698},
    bridamander:{delta:.045,calls:3,points:36300}
  }
  for (const [id,{delta,calls,points}] of Object.entries(budgets)) {
    const data = output[id]
    assert.equal(data.gpu,0,id+' WebGL errors')
    assert.equal(data.full,data.restored,id+' LOD restoration')
    if(id!=='bridamander') assert.ok(data.low>0 && data.low<data.full*.6,id+' LOD reduction')
    assert.ok(data.n>=points,id+' insufficient samples')
    assert.ok(data.maxDelta<=delta,id+' contact alignment')
    assert.ok(data.draws.every(n=>n>0 && n<=calls),id+' draw budget')
    assert.deepEqual(data.mem,{geometries:0,textures:0},id+' GPU asset disposal')
  }
  assert.equal(output.bridamander.black,'Obsidian')
} finally {
  await browser?.close()
  await vite.close()
  rmSync(cacheDir,{recursive:true,force:true})
}
