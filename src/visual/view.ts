import {
 Raycaster,Box3,AmbientLight, CanvasTexture, Color, DirectionalLight, FogExp2, Group,HemisphereLight,Mesh,PerspectiveCamera,
 Scene,SRGBColorSpace,Vector3,WebGLRenderer, CircleGeometry, MeshBasicMaterial, MeshStandardMaterial
} from 'three'
import {characters,monsters,terminals} from '../registry'
import {relayTiming} from '../core/switching'
import type {Actor,Boss,State,Metrics,Input} from '../types'
import {initialState,defaults} from '../core/team'
import {clamp,distance,wrap,yawTo} from '../core/math'
import {createHero,type Hero} from './hero'
import {createBoss} from './boss'
import {disposeTree,loadGLB,trimAssets} from './assets'
import {FX} from './fx'
import type {Quality} from '../save'
type Rig=Awaited<ReturnType<typeof createBoss>>
type Mode='off'|'title'|'hero'|'boss'|'battle'
function scenery(title:boolean){
 const canvas=document.createElement('canvas')
 canvas.width=1536;canvas.height=840
 const ctx=canvas.getContext('2d')!
 const gradient=ctx.createRadialGradient(title?1100:370,335,8,title?1100:370,335,770)
 if(title){
  gradient.addColorStop(0,'#fff7b9');gradient.addColorStop(.21,'#ffcd5c');gradient.addColorStop(.46,'#d15523')
  gradient.addColorStop(.69,'#561f28');gradient.addColorStop(1,'#16121f')
 }else{gradient.addColorStop(0,'#586177');gradient.addColorStop(.77,'#191b25');gradient.addColorStop(1,'#0b0c12')}
 ctx.fillStyle=gradient;ctx.fillRect(0,0,1536,840)
 if(title){
  // A broken sun with diagonal print cuts, behind the live 3D rigs.
  ctx.save();ctx.translate(1090,350);ctx.rotate(-.2)
  ctx.beginPath();ctx.arc(0,0,304,0,Math.PI*2);ctx.fillStyle='#ffffaca8';ctx.fill();ctx.clip()
  for(let i=0;i<12;i++){ctx.fillStyle='#ff682955';ctx.fillRect(-310,24+i*24,620,i*1.5)}
  ctx.restore()
 }
 let n=91
 function random(){n=n*16807%2147483647;return n/2147483647}
 for(let k=0;k<5;k++){
  ctx.fillStyle=title?['#8b2a2d45','#751e2f75','#48172d77','#210f21a1','#0b0d16'][k]:'#080a181c'
  ctx.beginPath();ctx.moveTo(0,840)
  for(let x=0;x<=1584;x+=42) ctx.lineTo(x,495+k*78-Math.abs(Math.cos(x/180+k*1.12))*87-random()*41)
  ctx.lineTo(1584,840);ctx.fill()
 }
 for(let i=0;i<480;i++){
  const x=random()*1536,y=random()*840,f=random()
  ctx.fillStyle=random()>.48?'#fff8a866':'#ffca5a6b'
  ctx.save();ctx.translate(x,y);ctx.rotate(-.55)
  ctx.fillRect(0,0,f*f*12+.2,1+f);ctx.restore()
 }
 if(title)for(let i=0;i<78;i++){
  const y=random()*1100,x=1536-random()*200
  ctx.beginPath();ctx.moveTo(x+300,y-130);ctx.lineTo(x+300,y-120+random()*16);ctx.lineTo(x-180*random(),y+50)
  ctx.fillStyle='#fffdd233';ctx.fill()
 }
 const shade=ctx.createLinearGradient(0,0,0,840)
 shade.addColorStop(0,'#16112496');shade.addColorStop(.3,'#00000000');shade.addColorStop(.67,'#00000000');shade.addColorStop(1,'#090916ea')
 ctx.fillStyle=shade;ctx.fillRect(0,0,1536,840)
 const tex=new CanvasTexture(canvas);tex.colorSpace=SRGBColorSpace
 return tex
}
const idle:Actor={x:0,z:0,yaw:0,pose:'idle',phase:0,move:''}
const focus=new Vector3()
export class View{
 readonly renderer:WebGLRenderer
 private scene=new Scene()
 private camera=new PerspectiveCamera(46,1,.08,240)
 private fx:FX
 private mode:Mode='off'
 private generation=0
 private heroes=new Map<string,Hero>()
 private enemy?:Rig
 private field?:Group
 private menuBoss?:Boss
 private menuId=''
 private clock=0
 private lastW=0
 private lastH=0
 private quality:Quality='auto'
 private resizePending=false
 private ratio=1
 private yaw=Math.PI
 private extra=new Map<string,Hero>()
 private orbit=0
 private shake=0
 private duration=0
 private lastSwap=0
 private rail=0
 private sensitivity=1
 private walls:Mesh[]=[]
 private ray=new Raycaster()
 private direction=new Vector3()
 private clearance=20
 private probeTime=0
 private anchor=new Vector3()
 private lastSim=0
 private backdrop=scenery(true)
 private studio=scenery(false)
 readonly metrics:Metrics={fps:60,calls:0,triangles:0,memory:0,objects:0}
 constructor(private canvas:HTMLCanvasElement){
  this.renderer=new WebGLRenderer({canvas,antialias:devicePixelRatio<1.6,powerPreference:'high-performance',alpha:false})
  this.fx=new FX(canvas)
  this.scene.background=this.backdrop
  this.resize()
  window.addEventListener('resize',()=>{this.resizePending=true})
 }
 qualityMode(q:Quality){this.quality=q;this.ratio=q==='low'?.68:1;this.resizePending=true}
 private resize(){
  this.resizePending=false
  const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight
  const px=this.quality==='high'?Math.min(2,devicePixelRatio):Math.min(devicePixelRatio,1.45,Math.sqrt(2100000/(w*h)))*this.ratio
  this.renderer.setPixelRatio(px)
  this.renderer.setSize(w,h,false)
  this.fx.resize(w,h)
  this.lastW=w;this.lastH=h
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
 }
 private release(){
  this.generation++
  for(const hero of this.heroes.values())hero.dispose()
  this.heroes.clear()
  for(const h of this.extra.values())h.dispose()
  this.extra.clear()
  this.enemy?.dispose();this.enemy=undefined
  if(this.field){disposeTree(this.field);this.field=undefined}
  this.walls.length=0;this.scene.clear();this.scene.fog=null
  this.renderer.renderLists.dispose()
  this.fx.clear()
  this.menuBoss=undefined;this.mode='off'
  this.camera.clearViewOffset();this.clock=0
 }
 private light(color:number,power:number,x:number,y:number,z:number){
  const light=new DirectionalLight(color,power);light.position.set(x,y,z);this.scene.add(light)
 }
 private poseCamera(shift:number,vertical=0){
  const w=this.lastW,h=this.lastH
  this.camera.setViewOffset(w,h,w*shift,h*vertical,w,h)
 }
 private async hero(id:string,skin?:string){
  return createHero(id,skin,characters[id].base)
 }
 private async monster(id:string){
  const m=monsters[id]
  return createBoss(m.base??m.id,await loadGLB(m.model))
 }
 async preview(mode:Exclude<Mode,'battle'>,id:string,skin?:string){
  this.release()
  if(mode==='off'){this.renderer.clear();return}
  const gen=this.generation,title=mode==='title',boss=mode==='boss'
  this.mode=mode;this.menuId=id
  this.scene.background=title?this.backdrop:this.studio
  this.scene.add(new HemisphereLight(0xfff7ed,0x766882,1.95))
  this.light(0xffefd4,2.22,-4,6,5)
  this.light(title?0xffb324:0x9bbfff,4.3,1,3,-3)
  this.light(0xb6ecff,1.1,3,0,3)
  this.draw(0)
  const monsterId=title?'boarscissor':id
  const [rig,hero]=await Promise.all([boss||title?this.monster(monsterId):undefined,boss?undefined:this.hero(id,skin)])
  if(gen!==this.generation){rig?.dispose();hero?.dispose();return}
  if(rig){
   this.enemy=rig;this.scene.add(rig.root)
   this.menuBoss=initialState({...defaults,monster:monsterId}).b
   this.menuBoss.z=0
  }
  if(hero){this.heroes.set(id,hero);this.scene.add(hero.root)}
  trimAssets(new Set([monsters[monsterId]?.model,characters[id]?.model].filter((x):x is string=>!!x)))
 }
 async prepareDrill(s:State,id:string){
  if(!s.team.includes(id)||this.extra.has(id))return
  const gen=this.generation
  const hero=await this.hero(id,s.options.skins?.[id])
  if(this.generation!==gen||this.extra.has(id)){hero.dispose();return}
  this.extra.set(id,hero);hero.root.visible=false;this.scene.add(hero.root)
 }
 private previewFrame(dt:number){
  const {camera:cam,clock:t,enemy:rig,menuBoss:b}=this
  const hero=this.heroes.get(this.menuId)
  const aspect=cam.aspect
  cam.fov=38;cam.updateProjectionMatrix()
  const title=this.mode==='title'
  this.poseCamera(title?-.212:.247,title?-.057:-.048)
  if(title){
   cam.position.set(-.9+.125*Math.sin(t*.28),2.3,8.42+Math.max(0,1.8-aspect)*3.9)
   cam.lookAt(0,1.96,0)
   if(hero){
    hero.root.position.set(-1.28*Math.min(1,aspect/1.8),.15,4.12)
    hero.root.rotation.y=.29+.09*Math.sin(t*.33)
    hero.root.scale.setScalar(1.23)
   }
  }else if(hero){
   cam.position.set(1.2*Math.sin(t*.33),1.38,4.54)
   cam.lookAt(0,1.1,0)
  }
  if(rig&&b){
   const kind=monsters[b.id].base??b.id
   b.phase=(t%4)/4
   if(kind==='boarscissor'){
    b.stage='windup';b.attack='snap';b.timer=.79+.07*Math.sin(t*1.5);b.duration=1;b.pose='ClawSnap';b.phase=b.timer
    if(title){rig.root.position.set(1.02,.12,-.32);rig.root.rotation.y=-.31+.045*Math.sin(t*.6);rig.root.scale.setScalar(1.14)}
    else{cam.position.set(-2+Math.sin(t*.26)*2,2.6,12.9);cam.lookAt(-.68,1.94,0)}
   }else if(kind==='bridamander'){
    cam.position.set(4.25+Math.sin(t*.3)*2,3.5,10.6);cam.lookAt(0,1.9,2)
    b.pose='VeilSpread';b.phase=.52+.15*Math.sin(t*.7)
   }else{cam.position.set(8.8,3.3,6.75+Math.sin(t*.33));cam.lookAt(0,1.45,1.1)}
   rig.pose(dt,b)
  }
  if(hero)hero.pose(dt,{...idle,phase:t%1,pt:t,pose:this.menuId==='tachi'?'select':'idle'})
 }
 async battle(s:State){
  this.release()
  const gen=this.generation,o=s.options,f=s.field
  this.yaw=Math.PI;this.orbit=this.shake=this.duration=this.rail=this.lastSwap=0
  this.sensitivity=s.controls.camera;this.lastSim=0;this.clearance=20;this.probeTime=0
  this.anchor.set(s.p.x,0,s.p.z)
  const [enemy,field,team]=await Promise.all([this.monster(o.monster),loadGLB(f.model),
    Promise.all(o.team.map(id=>this.hero(id,o.skins?.[id]))),this.fx.prepare(s)])
  await enemy.lod(this.quality==='low'||this.ratio<.89)
  if(gen!==this.generation){enemy.dispose();team.forEach(h=>h.dispose());return}
  this.enemy=enemy;this.field=field.scene
  field.scene.scale.setScalar(f.scale)
  field.scene.updateMatrixWorld(true)
  const bounds=new Box3()
  field.scene.traverse(n=>{
   n.updateMatrix();n.matrixAutoUpdate=false
   if(n instanceof Mesh){
    bounds.setFromObject(n)
    if(bounds.max.y>1.8&&bounds.min.y<7&& !/sky|stars/i.test(n.name))this.walls.push(n)
   }
  })
  this.scene.background=new Color(f.bg)
  this.scene.fog=new FogExp2(f.fog,f.id==='night'?.0018:.015)
  this.scene.add(field.scene,enemy.root,this.fx.root,new HemisphereLight(f.sky,f.ground,f.light),new AmbientLight(0xffffff,.22))
  this.light(f.sun,f.id==='night'?1.65:2.55,-25,35,-24)
  this.light(0xd8e9ff,.95,12,18,19)
  team.forEach((h,i)=>{this.heroes.set(o.team[i],h);this.scene.add(h.root)})
  // Direct swaps can return to the same fighter after one cooldown, while
  // their terminal still plays. Reuse the loaded GLB and a dormant rig.
  await Promise.all(o.team.filter(id=>terminals[characters[id].terminal].duration>relayTiming.cooldown)
    .map(id=>this.prepareDrill(s,id)))
  if(gen!==this.generation)return
  this.mode='battle'
  this.camera.clearViewOffset()
  this.draw(0,s)
  trimAssets(new Set([f.model,...this.fx.summonPaths,monsters[o.monster].model,...o.team.map(id=>characters[id].model)].filter((x):x is string=>!!x)))
 }
 input(input:Input):Input{
  if(input.look){this.orbit=1.45;this.yaw-=input.look*4*this.sensitivity/this.lastW}
  const c=Math.cos(this.yaw),s=Math.sin(this.yaw)
  return {...input,x:-c*input.x-s*input.z,z:s*input.x-c*input.z}
 }
 private follow(s:State,dt:number){
  const {p,b}=s,cam=this.camera
  const d=distance(p,b)
  this.orbit=Math.max(0,this.orbit-dt)
  if(this.lastSwap!==s.turn){this.lastSwap=s.turn;this.orbit=Math.max(.13,this.orbit)}
  this.rail=s.pulse/.36
  if(!this.orbit&&s.lock&&d>1){
   const delta=wrap(yawTo(p,b)-this.yaw)
   const speed=d<3?3.1:4.7
   this.yaw+=clamp(delta*(1-Math.exp(-dt*7)),-dt*speed,dt*speed)
  }
  s.yaw=this.yaw
  const large=monsters[b.id].stars>=3
  const standoff=(large?9.35:7.5)+Math.min(2,d*.072)+Math.max(0,4-d)*.28
  const lift=(large?5.65:4.45)+Math.max(0,5-d)*.29
  const f=Math.sin(this.yaw),z=Math.cos(this.yaw)
  let back=standoff
  const R=s.field.radius+(s.field.id==='heian'?3.9:0)
  if(s.field.square){
   if(Math.abs(f)>.0001)back=Math.min(back,(R+Math.sign(f)*p.x)/Math.abs(f))
   if(Math.abs(z)>.0001)back=Math.min(back,(R+Math.sign(z)*p.z)/Math.abs(z))
  }
  else{
   const dot=p.x*f+p.z*z
   back=Math.min(back,dot+Math.sqrt(Math.max(0,dot*dot+R*R-p.x*p.x-p.z*p.z)))
  }
  this.probeTime-=dt
  if(this.probeTime<=0){
   this.probeTime=.085
   this.direction.set(-f*standoff,lift-1.2,-z*standoff)
   const length=this.direction.length()
   this.ray.set(focus.set(p.x,1.2,p.z),this.direction.normalize())
   this.ray.far=length
   const hit=this.ray.intersectObjects(this.walls,false)[0]
   this.clearance=hit?Math.max(1.6,(hit.distance-.46)*standoff/length):20
  }
  back=Math.max(1.7,Math.min(back,this.clearance))
  this.anchor.lerp(focus.set(p.x,0,p.z),1-Math.exp(-dt*22))
  if(b.hit>.14)this.shake=.086
  if(p.pose==='hit'&&p.phase<.09)this.shake=.16
  this.shake*=Math.exp(-dt*17)
  cam.fov=49+this.rail*3.4+Math.max(0,standoff-back)*1.32
  cam.updateProjectionMatrix()
  const shake=this.shake*s.controls.shake
  cam.position.set(this.anchor.x-f*back+shake*Math.cos(s.time*102),lift+shake*Math.sin(s.time*132),this.anchor.z-z*back)
  const track=clamp(d*.34,1.68,4.9)
  const bias=s.lock&&!this.orbit?Math.max(0,1-d/5)*.44:0
  focus.set(this.anchor.x+f*track,1.2+Math.min(1,d*.074),this.anchor.z+z*track)
  focus.x+=(b.x-focus.x)*bias;focus.z+=(b.z-focus.z)*bias
  cam.lookAt(focus);cam.updateMatrixWorld()
 }
 private gameFrame(dt:number,s:State){
  this.follow(s,dt)
  const sim=s.outcome?dt:Math.max(0,s.time-this.lastSim);this.lastSim=s.time
  const {b,p}=s
  for(const [id,hero] of this.heroes){
   const echo=s.echo?.owner===id?s.echo:undefined
   const a=id===p.id?p:s.terminals.find(t=>t.owner===id)??echo
   hero.root.visible=!!a
   if(!a)continue
   hero.root.position.set(a.x,0,a.z);hero.root.rotation.y=a.yaw
   hero.root.scale.setScalar(echo&&a===echo?Math.min(1,echo.life/.14):a!==p?Math.min(1,(1-a.phase)*9):1)
   hero.pose(sim,a,a===p?p.charge:1)
  }
  for(const [id,hero] of this.extra){
   const t=id===p.id?s.terminals.find(t=>t.owner===id):undefined
   hero.root.visible=!!t
   if(t){
    hero.root.position.set(t.x,0,t.z);hero.root.rotation.y=t.yaw;hero.root.scale.setScalar(Math.min(1,(1-t.phase)*9));hero.pose(sim,t,1)
   }
  }
  const rig=this.enemy!
  void rig.lod(this.ratio<.89||this.quality==="low"||distance(p,b)>14)
  const spec=monsters[b.id].resolve
  const sink=b.down?clamp(Math.min((spec.down-b.down)/.24,b.down/.42),0,1):0
  const roll=sink*spec.tilt
  const recoil=b.stagger>0?.13*Math.sin(Math.PI*b.stagger/spec.stagger):b.hit*.17
  rig.root.position.set(b.x,-.34*sink,b.z)
  rig.root.rotation.set(-recoil,b.yaw,roll,'YXZ')
  rig.root.scale.y=1-.17*sink
  rig.pose(sim,b)
  this.fx.render(s,this.camera,this.ratio<.89||this.quality==='low')
 }
 draw(dt:number,s?:State){
  if(this.mode==='off')return
  // Resizing a WebGL canvas clears its backbuffer. Select the render size
  // first, then draw both 3D and the parry overlay into their final buffers.
  const stats=this.metrics
  if(dt>0)stats.fps+=((1/dt)-stats.fps)*.1
  this.duration+=dt
  const sample=this.duration>.85
  if(sample&&this.quality==='auto'){
   const before=this.ratio
   if(stats.fps<36)this.ratio=Math.max(.62,this.ratio-.12)
   if(stats.fps>55)this.ratio=Math.min(1,this.ratio+.04)
   if(before!==this.ratio)this.resizePending=true
  }
  if(this.resizePending||this.canvas.clientWidth!==this.lastW||this.canvas.clientHeight!==this.lastH)this.resize()
  this.clock+=dt
  if(this.mode==='battle'&&s)this.gameFrame(dt,s)
  else this.previewFrame(dt)
  this.renderer.render(this.scene,this.camera)
  if(!dt)return
  const info=this.renderer.info
  stats.calls=info.render.calls;stats.triangles=info.render.triangles
  if(sample){
   this.duration=0
   let objects=0;this.scene.traverseVisible(n=>{if(n instanceof Mesh)objects++})
   stats.objects=objects
   stats.memory=((performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??0)/1048576
  }
 }
}
