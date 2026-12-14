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
