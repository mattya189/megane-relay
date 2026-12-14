import {url} from './assets'
// Decode only cues needed by the current participating characters.
export class RelayAudio {
 private context?:AudioContext
 private gain?:GainNode
 private buffers=new Map<string,Promise<AudioBuffer>>()
 private recent=new Map<string,number>()
 private music=new Audio()
 private active=false
 private volume=.6
 constructor(){
  this.music.loop=true
  this.music.preload='none'
  this.music.src=url('audio/shadow-protocol.mp3')
  document.addEventListener('pointerdown',()=>this.unlock(),{once:true})
  document.addEventListener('keydown',()=>this.unlock(),{once:true})
 }
 private unlock(){
  if(!this.context){
   const c=this.context=new AudioContext()
   this.gain=c.createGain()
   this.gain.connect(c.destination)
   this.set(this.volume)
  }
  void this.context.resume().catch(()=>{})
 }
 set(n:number){
  this.volume=n;this.music.volume=n*.44
  if(this.gain)this.gain.gain.value=n*.52
  if(!n)this.music.pause()
  else if(this.active)void this.music.play().catch(()=>{})
 }
 start(){this.active=true;this.unlock();this.music.currentTime=0;this.set(this.volume)}
 pause(flag:boolean){if(flag)this.music.pause();else this.set(this.volume)}
 stop(){this.active=false;this.music.pause();this.recent.clear()}
 play(id:string){
  const c=this.context,output=this.gain
  if(!this.active||!this.volume||!c||!output)return
  if(id==='heal')id='crystal'
  if(c.currentTime-(this.recent.get(id)??-2)<.09)return
  this.recent.set(id,c.currentTime)
  // The same three notes follow every team. The final hit resolves an octave
  // above the first, with a short low impact. No wait on a network fetch.
  if(/^relay-[123]$/.test(id)){
   const level=Number(id.at(-1))
   const tone=(hz:number,end:number,delay:number,decay:number,gain:number)=>{
    const t=c.currentTime+delay, osc=c.createOscillator(),env=c.createGain()
    osc.type='triangle'
    osc.frequency.setValueAtTime(hz,t)
    osc.frequency.exponentialRampToValueAtTime(end,t+.065)
    env.gain.setValueAtTime(.0001,t)
    env.gain.exponentialRampToValueAtTime(gain,t+.007)
    env.gain.exponentialRampToValueAtTime(.0001,t+decay)
    osc.connect(env);env.connect(output)
    osc.onended=()=>{osc.disconnect();env.disconnect()}
    osc.start(t);osc.stop(t+decay+.01)
   }
   const pitch=[0,523.25,783.99,1046.50][level]
   tone(pitch*1.018,pitch,0,level===3?.58:.39,.45)
   tone(pitch*2,pitch*2,.014,.2,.13)
   if(level===3){
    tone(185,49,0,.32,.8)
    tone(783.99,783.99,.05,.4,.21)
    tone(1567.98,1567.98,.106,.46,.22)
    this.play('crystal-burst')
   }
   return
  }
  const file=url('audio/'+id+'.wav')
  if(!this.buffers.has(id))this.buffers.set(id,fetch(file).then(r=>r.arrayBuffer()).then(d=>c.decodeAudioData(d)))
  void this.buffers.get(id)!.then(buffer=>{
   if(!this.active)return
   const source=c.createBufferSource()
   source.buffer=buffer
   const volume=c.createGain()
   volume.gain.value=id==='hit-flesh'?.46:1
   source.connect(volume);volume.connect(output)
   source.onended=()=>{source.disconnect();volume.disconnect()}
   source.start()
  }).catch(()=>this.buffers.delete(id))
 }
}
