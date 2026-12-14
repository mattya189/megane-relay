import {AdditiveBlending,BoxGeometry,BufferGeometry,CircleGeometry,DoubleSide,Group,Mesh,MeshBasicMaterial,NormalBlending,PerspectiveCamera,PlaneGeometry,RingGeometry,SphereGeometry,Vector3} from 'three'
import {Summons} from './summons'
import type {State} from '../types'
import {distance} from '../core/math'
const tau=Math.PI*2
const disc=new CircleGeometry(1,64).rotateX(-Math.PI/2)
const arc=new RingGeometry(.85,1,60,1,-1.45,2.9).rotateX(Math.PI/2).rotateY(-Math.PI/2)
const ring=new RingGeometry(.968,1,72).rotateX(-Math.PI/2)
const ball=new SphereGeometry(1,16,10)
const rect=new PlaneGeometry(1,1).rotateX(-Math.PI/2)
const shard=new BoxGeometry(.033,.033,1)
const temp=new Vector3()
const css=(n:number)=>'#'+n.toString(16).padStart(6,'0')

/** Bounded geometry reuse. The HUD projects only text, so even long beams and
 * hazards are depth tested in the 3D world. */
export class FX {
 root=new Group()
 private summons=new Summons()
 private hints=new Map<string,State['effects'][number]>()
 prepare(s:State){return this.summons.prepare(s)}
 get summonPaths(){return this.summons.assets}
 private pool:Mesh<BufferGeometry,MeshBasicMaterial>[]=[]
 private cursor=0
 private wedges=new Map<number,BufferGeometry>()
 readonly overlay=document.createElement('canvas')
 private ctx=this.overlay.getContext('2d')!
 private w=0
 private h=0
 constructor(canvas:HTMLCanvasElement){
  this.root.add(this.summons.root)
  canvas.after(this.overlay)
  this.overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 }
 resize(w:number,h:number){
  const ratio=Math.min(devicePixelRatio,1.5)
  this.w=w;this.h=h
  this.overlay.width=w*ratio;this.overlay.height=h*ratio
  this.ctx.setTransform(ratio,0,0,ratio,0,0)
 }
 private take(geo:BufferGeometry,color:number,opacity:number,x:number,y:number,z:number,add=false){
  let m=this.pool[this.cursor++]
  if(!m){
   m=new Mesh(geo,new MeshBasicMaterial({side:DoubleSide,depthWrite:false,transparent:true,toneMapped:false}))
   m.material.forceSinglePass=true;this.pool.push(m);this.root.add(m)
  }
  m.visible=true;m.geometry=geo;m.material.color.setHex(color)
  m.material.opacity=opacity;m.material.blending=add?AdditiveBlending:NormalBlending
  m.position.set(x,y,z);m.rotation.set(0,0,0);m.scale.setScalar(1)
  return m
 }
 clear(){this.summons.clear();this.ctx.clearRect(0,0,this.w,this.h);for(const m of this.pool)m.visible=false}
 private text(str:string,x:number,y:number,color:number,size:number,a:number,italic=false){
  const c=this.ctx
  c.save();c.translate(x,y);c.globalAlpha=Math.max(0,Math.min(1,a))
  if(italic)c.transform(1,0,-.16,1,0,0)
  c.font='900 '+size+'px Barlow,"Noto Sans CJK JP",sans-serif'
  c.textAlign='center';c.lineJoin='round'
  c.lineWidth=Math.max(3,size*.17);c.strokeStyle='#130f1e';c.strokeText(str,0,0)
  c.fillStyle=css(color);c.fillText(str,0,0);c.restore()
 }
 private parry(x:number,y:number,u:number,open:boolean,burst=-1){
  const c=this.ctx,r=Math.max(14,Math.min(31,this.h*.043))
  const outer=r*(1+.96*(1-u))
  c.save();c.translate(x,y);c.lineCap='round'
  if(burst>=0)c.globalAlpha=Math.max(0,1-burst)
  const ring=(radius:number,width:number,color:string,marks=false)=>{
    c.beginPath()
    for(let i=0;i<4;i++){
      const a=i*tau/4
      c.moveTo(Math.cos(a+.09)*radius,Math.sin(a+.09)*radius)
      c.arc(0,0,radius,a+.09,a+tau/4-.09)
      if(marks){c.moveTo(Math.cos(a)*(radius-3),Math.sin(a)*(radius-3));c.lineTo(Math.cos(a)*(radius+5),Math.sin(a)*(radius+5))}
    }
    c.lineWidth=width+2.5;c.strokeStyle='#170e06d9';c.stroke()
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  if(burst>=0){
    ring(r*(1+burst*1.45),2,'#ffe480')
    for(let i=0;i<12;i++){
      c.rotate(tau/12)
      c.fillStyle=i%2?'#ffb83f':'#fffce9'
      c.fillRect(r*(1+burst*1.8),-1,(1-burst)*r*.85,2)
    }
  }else{
    ring(r,open?4:1.7,open?'#ffbe23':'#fff2ba',true)
    if(open){
      c.shadowBlur=7;c.shadowColor='#ffbb26'
      ring(r,1.8,'#fffef1')
      for(let i=0;i<4;i++){
        c.rotate(tau/4);c.beginPath();c.moveTo(0,-r-4);c.lineTo(-4,-r-10);c.lineTo(4,-r-10)
        c.fillStyle='#ffdd52';c.fill()
      }
    }else ring(outer,2.3,'#ffc139')
  }
  c.restore()
 }
 render(s:State,camera:PerspectiveCamera,low:boolean){
  const {w,h,ctx:c}=this
  c.clearRect(0,0,w,h)
  this.cursor=0
  this.summons.frame(s)
  const b=s.b,p=s.p
  const shade=(x:number,z:number,r:number)=>this.take(disc,0x110a21,.28,x,.04,z).scale.set(r,1,r*.78)
  shade(p.x,p.z,.74)
  shade(b.x,b.z,b.parts.length>10?1.53:2)
  for(const t of s.terminals)shade(t.x,t.z,.64)
  if(p.charge>0)this.take(ring,0xffd740,.85,p.x,.085,p.z,true).scale.setScalar(1.5-.58*p.charge)
  const project=(x:number,y:number,z:number)=>temp.set(x,y,z).project(camera)
  if(s.lock&&!s.outcome){
   const v=project(b.x,1.55,b.z)
   if(v.z<1&&v.z>0){
    const x=(1+v.x)*w/2,y=(1-v.y)*h/2
    c.save();c.translate(x,y);c.rotate(Math.PI/4)
    const r=Math.max(5,.014*h)
    c.strokeStyle='#241620be';c.lineWidth=4;c.strokeRect(-r,-r,2*r,2*r)
    c.strokeStyle=s.chain?'#6ff8ff':'#fff4b7';c.lineWidth=1.8;c.strokeRect(-r,-r,2*r,2*r)
    if(s.chain>0){c.fillStyle='#68fff9';c.fillRect(-r/2,-r/2,r,r)}
    c.restore()
   }
  }
  if(s.chain>0||s.mark>0||s.analysis>0)this.take(ring,s.mark?0xbc56ff:0x66efff,.89,b.x,.09,b.z).scale.setScalar(2.04)
  let label=0
  const hints=this.hints;hints.clear()
  const particles=Math.max(1,Math.round((low?3:7)*s.controls.effects))
  const budget=low?62:98
  const telegraph=!!b.parry
  // The final overlay pass is independent of the 3D particle budget.
  for(const e of s.effects){
   const q=Math.min(1,(e.age??0)/e.life),a=1-q,{x,z,kind,radius:r,color,yaw=0}=e
   if(kind==='link'||kind==='handoff'||kind==='info'||kind==='shatter'){hints.set(kind,e);continue}
   const v=project(x,e.y??1,z)
   if((Math.abs(v.x)>1.34||Math.abs(v.y)>1.4||v.z>1)&&!e.end&&r<2.3)continue
   if(e.text&&v.z<1){
    const u=(1+v.x)*w/2,dy=(1-v.y)*h/2
    this.text(e.text,u+(telegraph?h*.117:0)+Math.sin((s.time-(e.age??0))*38)*h*.054,dy-h*(.08*q+.026*(label++%2)),color,Math.max(18,h*.047)*r*(1+.31*Math.exp(-q*8)),a*2.8,true)
   }
   if(this.cursor>=budget&&!['line','warn','ring','beam','orb','summon'].includes(kind))continue
   if(kind==='warn'){
    let geo:BufferGeometry=disc
    if(e.arc&&e.arc<tau-.02){
     const k=Math.round(e.arc*50)
     if(!this.wedges.has(k))this.wedges.set(k,new CircleGeometry(1,40,Math.PI/2-e.arc/2,e.arc).rotateX(Math.PI/2))
     geo=this.wedges.get(k)!
    }
    const m=this.take(geo,color,.29+.09*Math.sin(s.time*16),x,.076,z)
    m.scale.setScalar(r);m.rotation.y=yaw
    if(geo===disc)this.take(ring,color,.9,x,.086,z).scale.setScalar(r)
   }else if(kind==='ring'){
    const m=this.take(ring,color,Math.min(1,2*a),x,.1,z)
    m.scale.setScalar(r)
   }else if((kind==='line'||kind==='beam')&&e.end){
    const u=(x+e.end.x)/2,t=(z+e.end.z)/2,len=distance(e,e.end)
    const angle=Math.atan2(e.end.x-x,e.end.z-z),width=e.width??r
    const beam=kind==='beam'
    const m=this.take(beam?ball:rect,color,beam?.67:.38,u,beam?e.y??1:.078,t)
    m.rotation.y=angle
    if(beam){
     m.scale.set(width*.5,width*.5,len*.5)
     const core=this.take(ball,0xfff8b6,.8,u,e.y??1,t,true)
     core.scale.set(width*.21,width*.21,len*.51);core.rotation.y=angle
    }else m.scale.set(width,1,len)
   }else if(kind==='orb'||kind==='summon'){
    if(kind==='summon'&&this.summons.show(e))continue
    this.take(ball,color,.9,x,e.y??1,z).scale.setScalar(r)
    this.take(ball,0xffebb4,.23,x,e.y??1,z,true).scale.setScalar(r*1.3)
   }else if(kind==='slash'){
    const m=this.take(arc,color,a*.94,x,e.y??1.05,z,true)
    m.rotation.order='YXZ';m.rotation.y=yaw+(q-.5)*1.65;m.rotation.z=.29*Math.sin(2*yaw+1.15)
    m.scale.setScalar(r*(.66+.34*Math.sin(q*2.1)))
    if(!low&&s.controls.effects>.5&&!telegraph){
     const trail=this.take(arc,color,a*.36,x,(e.y??1.05)-.115,z,true)
     trail.rotation.copy(m.rotation);trail.rotation.y-=.31
     trail.scale.copy(m.scale).multiplyScalar(.935)
    }
   }else if(kind==='blast'||kind==='burst'){
    if(kind==='blast'){
     this.take(ball,color,(telegraph?.14:.35)*a,x,.5,z,true).scale.setScalar(r*(1-a**3))
     this.take(ring,color,a,x,.119,z).scale.setScalar(r*Math.sqrt(q))
    }
    for(let j=0;j<particles&&this.cursor<budget;j++){
     const angle=j*2.3999,k= Math.sqrt(q)*r*(.5+.055*j)
     const m=this.take(shard,j%3?color:0xffebe2,a,x+Math.sin(angle)*k,(e.y??.7)+k*(.32+.35*(j%3))-.6*q*q,z+Math.cos(angle)*k,true)
     m.rotation.order='YXZ';m.rotation.y=angle;m.rotation.x=-.45-.2*(j%3)+q*.6
     m.scale.set(a*1.4,a*1.4,k*.32)
    }
   }
  }
  for(let i=this.cursor;i<this.pool.length;i++)this.pool[i].visible=false
  if(s.slow>0){
   c.save();c.strokeStyle='rgba(101,235,255,'+s.slow*2.6+')';c.lineWidth=8
   c.shadowColor='#6eeaff';c.shadowBlur=26;c.strokeRect(0,0,w,h);c.restore()
  }
  if(b.parry&&!s.outcome){
   const at=project(b.x,1.55,b.z)
   if(at.z<1&&at.z>0)this.parry((1+at.x)*w/2,(1-at.y)*h/2,b.parry.progress,b.parry.open)
  }
  for(const e of hints.values()){
   if(e.kind==='shatter'){
    const at=project(e.x,1.55,e.z)
    if(at.z<1)this.parry((1+at.x)*w/2,(1-at.y)*h/2,1,true,(e.age??0)/e.life)
    continue
   }
   const link=e.kind==='link',info=e.kind==='info',t=(e.age??0)/e.life
   this.text(e.text??'',w*.5,h*(link?.24:info?.69:.239)-t*h*.038,e.color,
    Math.max(14,h*(link?.044:info?.032:.045))*(1+.21*Math.exp(-t*8)),Math.min(1,(1-t)*3),true)
  }
 }
}
