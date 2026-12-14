// node tools/thumbs-monsters.mjs [monster-id ...]
// Set CHROMIUM_PATH to a local Chromium binary if Playwright has no browser.
import {existsSync, mkdtempSync, rmSync, mkdirSync, readdirSync, writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const wanted = process.argv.slice(2)
const ids = wanted.length ? wanted : readdirSync('src/monsters').filter(id => existsSync('src/monsters/' + id + '/index.ts'))
for (const id of ids) if (!/^[a-z][a-z0-9_-]*$/.test(id)) throw Error('Invalid monster ID ' + id)
const shots = {
  boarscissor: {camera:[-3.4, 2.92, 7.9], target:[-.57,2.3,.48], fov:41, roll:-.13,
    pose:{stage:'windup',attack:'snap',timer:.8}},
  measurpent: {camera:[6.1,3.42,5.7], target:[0,1.46,1.17], fov:36, roll:-.13,
    pose:{pose:'Strike',phase:.165}},
  bridamander: {camera:[4.3,3.43,7.1], target:[0,2.04,2.68], fov:41, roll:.18,
    pose:{pose:'Roar',phase:.48}}
}
const cacheDir = mkdtempSync(join(tmpdir(),'relay-monster-thumbs-'))
const server = await createServer({
  configFile:false, cacheDir,
  server:{host:'127.0.0.1', port:0, hmr:false, watch:null},
  optimizeDeps:{include:['three','three/addons/libs/meshopt_decoder.module.js','three/addons/loaders/GLTFLoader.js','three/addons/utils/BufferGeometryUtils.js','three/addons/utils/SkeletonUtils.js']},
  plugins:[{
    name:'relay-monster-thumbs',
    configureServer(s) {
      s.middlewares.use((req,res,next)=>{
        if (req.url !== '/thumbs') return next()
        res.setHeader('Content-Type','text/html')
        res.end('<!doctype html><script type="module" src="/__shots.js"></script>')
      })
    },
    resolveId(id) { if (id === '/__shots.js') return process.cwd() + '/__shots.js' },
    load(path) { if (path.endsWith('/__shots.js')) return `
      import * as T from 'three'
      import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
      import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
      import {createBoss} from '/src/visual/boss.ts'
      const renderer = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true})
      renderer.setSize(1536,1536)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 768
      const painter = canvas.getContext('2d')
      painter.imageSmoothingEnabled = true
      painter.imageSmoothingQuality = 'high'
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      window.draw = async (id, presets) => {
        const {default:data} = await import(/* @vite-ignore */ '/src/monsters/' + id + '/index.ts')
        if(data.dev && !presets.force) return null
        const path = data.model
        if (!/^[a-z\\d_\\-./]+\\.glb$/i.test(path) || path.includes('..')) throw Error('Expected local GLB ' + path)
        const gltf = await loader.loadAsync('/' + path)
        const key = data.base || data.id
        const model = await createBoss(key, gltf)
        const shot = data.thumbnailShot || presets[id] || presets[key] || {}
        const scene = new T.Scene()
        const camera = new T.PerspectiveCamera(shot.fov || 38,1,.05,500)
        function light(color, strength, x, y, z) {
          const l = new T.DirectionalLight(color,strength)
          l.position.set(x,y,z)
          scene.add(l)
        }
        scene.add(model.root,new T.HemisphereLight(0xe1f6ff,0x957e9b,1.88))
        light(0xfff0d2, 3.93, -3, 6, 3)
        light(0x73dcff, 3.67, 3, 4, -5)
        light(0xff7528, 2.28, -6, 1, -5)
        light(0xffd7bd, 1.32, 1, .4, 4)
        model.pose(1/60, {stage:'idle', attack:'', timer:0, duration:1, dead:false,
          black:false, pose:'Idle', phase:0, hit:0, stun:0, shield:0, ...shot.pose})
        if (shot.camera) {
          camera.position.fromArray(shot.camera)
          camera.lookAt(...shot.target)
        } else {
          const bounds = new T.Box3().setFromObject(model.root, true)
          const centre = bounds.getCenter(new T.Vector3())
          const r = bounds.getSize(new T.Vector3()).length() / 2
          camera.position.set(.39,.21,1).normalize().multiplyScalar(2.77*r).add(centre)
          camera.lookAt(centre)
        }
        camera.rotateZ(shot.roll || 0)
        renderer.render(scene,camera)
        painter.clearRect(0,0,768,768)
        painter.drawImage(renderer.domElement,0,0,768,768)
        const img = canvas.toDataURL('image/webp',.92)
        model.dispose()
        gltf.scene.traverse(o=>{
          if (!o.isMesh) return
          o.geometry.dispose()
          for(const m of [o.material].flat()) {
            for(const t of Object.values(m)) if (t?.isTexture) t.dispose()
            m.dispose()
          }
        })
        return img
      }` }
  }]
})
const executablePath = [process.env.CHROMIUM_PATH,chromium.executablePath(),'/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p && existsSync(p))
let browser
try {
  await server.listen()
  browser = await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']})
  const page = await browser.newPage()
  page.on('pageerror',e=>console.error(e))
  page.on('console',m=>{if(m.type()==='error') console.error(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'thumbs')
  await page.waitForFunction(()=>typeof window.draw==='function')
  mkdirSync('public/thumbs',{recursive:true})
  for (const id of ids) {
    const data = await page.evaluate(([id,presets])=>window.draw(id,presets),[id,{...shots,force:wanted.length>0}])
    if (!data) continue
    if (!data.startsWith('data:image/webp;base64,')) throw Error('WebP export failed')
    const file = 'public/thumbs/'+id+'.webp'
    writeFileSync(file,Buffer.from(data.split(',')[1],'base64'))
    console.log(file)
  }
} finally {
  await browser?.close()
  await server.close()
  rmSync(cacheDir,{recursive:true, force:true})
}
