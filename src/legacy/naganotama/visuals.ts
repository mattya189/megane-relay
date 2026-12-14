import { makeFace } from '../../visual/hero-face'
import {
  BufferAttribute, BufferGeometry, Euler, Points, PointsMaterial, Quaternion, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  SphereGeometry, type Texture, TorusGeometry, Vector3,
} from 'three'
import { arts, type TamaArt } from '../../characters/tama/moves'

type Mode='float'|'field'|'spent'|'beam'|'recoil'|'prepare'|'step'|'hurt'|TamaArt

// One reusable point buffer per emitter. A single draw call also covers the low-quality profile.
class PoisonMotes extends Points<BufferGeometry,PointsMaterial> {
  private coords=new Float32Array(96*3)
  constructor(color:number,size:number){
    super(new BufferGeometry(),new PointsMaterial({color,size,transparent:true,opacity:.72,depthWrite:false,toneMapped:false}))
    this.geometry.setAttribute('position',new BufferAttribute(this.coords,3))
    this.material.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',
        'float r=length(gl_PointCoord-0.5)*2.;diffuseColor.a*=1.-smoothstep(0.15,1.,r); if(r>1.)discard;')
    }
    this.frustumCulled=false;this.visible=false
  }
  spiral(t:number,radius:number,height:number,amount:number,inward:boolean){
    const count=Math.min(96,amount)
    this.visible=radius>.015 && count>0
    if(!this.visible)return
    for(let i=0;i<count;i++){
      const age=(i*.618034+t*(inward?.9:.29))%1
      const radial=radius*(inward?1-age:.16+.84*age)
      const a=i*2.39996+t*(inward?5:1.6)+age*2.4
      this.coords[3*i]=Math.cos(a)*radial
      this.coords[3*i+1]=height*(.15+.85*(inward?1-age:Math.sin(age*Math.PI)))
      this.coords[3*i+2]=Math.sin(a)*radial
    }
    this.geometry.setDrawRange(0,count);this.geometry.attributes.position.needsUpdate=true
  }
}

export class NaganotamaModel {
  readonly root=new Group()
  readonly body=new Group()
  private lenses=new MeshStandardMaterial({color:0xcd7af1,emissive:0xe7adff,emissiveIntensity:1.3,transparent:true,opacity:0,depthWrite:false})
  private vent=new MeshStandardMaterial({color:0x332041,emissive:0xc54ffa,emissiveIntensity:.1})
  private readonly euler=new Euler()
  private readonly goal=new Quaternion()
  private readonly motes=new PoisonMotes(0xd5a0fd,.072)
  private readonly core=new Mesh(new SphereGeometry(1,12,8),new MeshBasicMaterial({color:0xd7ffa7,toneMapped:false}))
  private readonly rims:MeshStandardMaterial[]=[]
  private time=0
  budget=11
  constructor(texture:Texture) {
    this.body.add(this.motes,this.core);this.core.visible=false
    const skull=makeFace(texture,.80,.91,.67)
    skull.castShadow=skull.receiveShadow=true
    this.root.add(this.body); this.body.add(skull)
    for (const x of [-.30,.22]) {
      const lens=new Mesh(new SphereGeometry(1,18,12),this.lenses)
      lens.position.set(x,.09,.63); lens.scale.set(.178,.084,.047); this.body.add(lens)
    }
    const casing=new MeshStandardMaterial({color:0x8a5a54,roughness:.71})
    for(const [x,y,z,r] of [[.57,.62,-.13,.105],[.73,.30,-.16,.139],[.77,-.03,-.17,.112]]){
      const mouth=new Group()
      mouth.position.set(x,y,z); mouth.rotation.set(-.21,.99,.24)
      const rim=new Mesh(new TorusGeometry(r,.044,10,22),casing)
      const vent=this.vent.clone();this.rims.push(vent)
      const core=new Mesh(new SphereGeometry(r*.83,14,8),vent)
      core.scale.z=.4; core.position.z=-.035; rim.castShadow=true
      mouth.add(rim,core); this.body.add(mouth)
    }
  }
  pose(dt:number,mode:Mode,value:number,movement:number){
    this.time+=dt
    const t=this.time, bob=Math.sin(t*5), blend=dt?1-Math.exp(-20*dt):1
    let y=1.27,pitch=0,roll=0,yaw=0,glow=0,lens=0,cloud=0,core=0
    let nozzle=false
    if(mode==='beam'){
      pitch=-.09-.16*value;lens=.23+.62*value;cloud=.32+.32*value
    }else if(mode==='recoil'){
      pitch=-.34*Math.exp(-value*13);lens=.28+.43*Math.exp(-value*10)
    }else if(mode==='prepare'){
      y+=.1*Math.sin(value*Math.PI);glow=value*1.8;cloud=.30+.4*value
    }else if(mode==='field'){glow=1.4+.6*Math.sin(t*16)}
    else if(mode==='step'){roll=.26*Math.sin(Math.PI*value);pitch=-.28*value;glow=3;cloud=.6}
    else if(mode==='spent'){y=.87;pitch=.20;cloud=.17}
    else if(mode==='hurt'){pitch=-.24}
    else if(mode==='float'){lens=value*.33}
    else {
      const art=arts[mode],release=art.times[0]
      const gather=Math.min(1,value/release)
      const kick=(at:number)=>value<at?0:Math.exp(-16*(value-at))
      const attack=kick(release),second=mode==='twin'?kick(.28):0
      nozzle=['orb','twin','counter','reverse','scatter'].includes(mode)
      const wind=Math.sin(Math.PI*gather)
      pitch=-.13*wind-(nozzle?.36:.18)*attack-.19*second
      roll=nozzle?(.12*wind+.24*attack-.46*second):.10*wind
      yaw=mode==='reverse'?-.64*(1-gather)**2:mode==='twin'?.20*(attack-second):0
      y+=nozzle?.07*wind:.23*wind-.13*attack
      glow=1.4*wind+2.1*attack+1.7*second
      lens=mode==='counter'||mode==='twin'||mode==='line'?.7*(wind+attack):.18*wind
      cloud=value<release?(nozzle?.48:1.45)*(1-.53*gather):0
      core=value<release?.035+.18*gather:mode==='twin'&&value<.28?.13:0
    }
    this.body.position.y+=(y+bob*.041*(mode==='spent'?.15:1)-this.body.position.y)*blend
    this.goal.setFromEuler(this.euler.set(pitch+bob*.015,yaw,roll+bob*.04*movement))
    this.body.quaternion.slerp(this.goal,blend)
    for(let i=0;i<this.rims.length;i++)this.rims[i].emissiveIntensity=.08+glow*(mode==='prepare'?Math.max(0,Math.min(1,value*3-i)):1)
    this.lenses.opacity+=(Math.min(.91,lens)-this.lenses.opacity)*blend
    this.core.visible=core>.01;this.core.scale.setScalar(core)
    const mouthSide=mode==='twin' && value<.12?-1:1
    this.core.position.set(nozzle?.65*mouthSide:0,.14,nozzle?.34:.77)
    this.motes.position.set(nozzle?.53*mouthSide:0,.06,mode==='beam'||mode==='line'?.65:0)
    this.motes.spiral(t*(mode==='beam'?1+value:1),cloud,.28,this.budget*2,true)
  }
}

