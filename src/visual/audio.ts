import {url} from './assets'
import {characters,terminals} from '../registry'
const cues:Record<string,[number,number,number,number,number][]>={
  'parry-cue':[[988,1318,0,.16,.35]],
  parry:[[1870,1730,0,.35,.54],[3200,2670,.013,.26,.27],[545,113,.008,.13,.51]],
  evade:[[630,1460,0,.19,.45],[1480,1740,.068,.21,.25]],
  empower:[[330,660,0,.22,.47],[554,1108,.052,.28,.35],[1108,1318,.1,.3,.21]],
  break:[[150,38,0,.52,.9],[82,36,.065,.44,.72],[208,54,.11,.23,.56]]
}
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
 private buffer(id:string){
  const c=this.context!,file=url('audio/'+id+'.wav')
  if(!this.buffers.has(id))this.buffers.set(id,fetch(file).then(r=>r.arrayBuffer()).then(d=>c.decodeAudioData(d)))
  return this.buffers.get(id)!
 }
 async prepare(team:string[]){
  if(!this.volume||!this.context)return
  const ids=new Set(['hit-armor','hit-flesh','magic-hit','earth-slam','dodge','guard-hit','just-guard','shield-break','crystal-burst','quest-start'])
  for(const id of ['guard-raise','hit-player','crystal','quest-failed','quest-clear'])ids.add(id)
  for(const id of team){
   const data=characters[id]
   for(const sound of data.relay.sounds??[])ids.add(sound)
   for(const attack of [data.relay.normal,data.relay.technique,...Object.values(data.skills)]){
    if(attack.impactSound)ids.add(attack.impactSound)
   }
   for(const art of [data.relay.entry,data.relay.counter]){
    ids.add(art.sound);if(art.voice)ids.add(art.voice)
   }
   const sound=terminals[data.terminal].sound
   if(sound)ids.add(sound)
  }
  await Promise.all([...ids].map(id=>this.buffer(id).catch(()=>this.buffers.delete(id))))
 }
 play(id:string){
  const c=this.context,output=this.gain
  if(!this.active||!this.volume||!c||!output)return
  if(id==='heal')id='crystal'
  if(c.currentTime-(this.recent.get(id)??-2)<.09)return
  this.recent.set(id,c.currentTime)
  // The same three notes follow every team. The final hit resolves an octave
  // above the first, with a short low impact. No wait on a network fetch.
  if(cues[id]||/^relay-[123]$/.test(id)){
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
   if(cues[id]){
    for(const cue of cues[id])tone(...cue)
    if(id==='break')this.play('shield-break')
    if(id==='parry')this.play('metal-swipe')
    return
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
  void this.buffer(id).then(buffer=>{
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
