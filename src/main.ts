import {prepareEncounter} from './registry'
import {Battle,STEP} from './core/battle'
import {View} from './visual/view'
import {RelayAudio} from './visual/audio'
import {RelayUI} from './ui'
import type {Options} from './types'
const canvas=document.querySelector<HTMLCanvasElement>('#game')!
const root=document.querySelector<HTMLElement>('#ui')!
const audio=new RelayAudio()
let game:Battle|undefined
let view:View
let paused=false,loading=false,carry=0,endTime=0,last=0,generation=0
function error(reason:unknown){
 console.error(reason)
 audio.stop();game=undefined;loading=false
 ui.error(reason instanceof Error?reason.message:'ゲームデータを読み込めませんでした')
}
function exit(){
 generation++;game=undefined;carry=endTime=0;paused=loading=false;audio.stop()
}
async function launch(o:Options){
 const token=++generation
 loading=true;paused=false
 audio.start()
 try{
  await prepareEncounter(o)
  const battle=new Battle(o)
  battle.onSound=id=>audio.play(id)
  await Promise.all([view.battle(battle.s),audio.prepare(o.team),ui.prepareFaces(o.team)])
  if(token!==generation)return
  game=battle
  loading=false;last=performance.now();carry=endTime=0
  audio.play('quest-start')
  ui.ready();ui.update(game.s,view.metrics)
 }catch(e){error(e)}
}
try{view=new View(canvas)}
catch(e){root.textContent='3D表示を開始できません。WebGL 2が有効なブラウザで開いてください。';throw e}
const ui=new RelayUI(root,{
 launch,exit,
 preview:(mode,id,skin)=>{void view.preview(mode,id,skin).catch(error)},
 pause:f=>{paused=f;audio.pause(f);last=performance.now()},
 settings:({volume,quality})=>{audio.set(volume);view.qualityMode(quality)},
 drill:(what,id)=>{
  const b=game
  if(!b)return
  if(what==='attack')b.drill(what,id)
  else void view.prepareDrill(b.s,id).then(()=>{if(game===b)b.drill(what,id)}).catch(error)
 },
 nextLesson:()=>{if(game?.s.tutorial)game.s.tutorial=Math.min(9,game.s.tutorial+1)},
 skipTutorial:()=>{if(game)game.s.tutorial=0}
})
if(import.meta.env.DEV || import.meta.env.MODE==='test'){
 Object.assign(window,{relayTest:{get game(){return game},get view(){return view},ui,launch,exit}})
}
document.addEventListener('visibilitychange',()=>{
 last=performance.now();carry=0;audio.pause(document.hidden||paused)
})
function frame(now:number){
 requestAnimationFrame(frame)
 if(document.hidden||loading||paused){last=now;return}
 const dt=last?Math.min(.5,Math.max(0,(now-last)/1000)):0
 last=now
 if(!game){view.draw(dt);return}
 const s=game.s
 if(!s.outcome){
  carry+=dt
  if(carry>=STEP){
   const i=view.input(ui.input())
   while(carry+1e-9>=STEP&&!s.outcome){
    game.advance(i);i.pressed=[];i.lock=false;carry-=STEP
   }
  }
  ui.update(s,view.metrics)
 }else{
  endTime+=dt;s.p.pt=endTime;s.b.phase=s.p.phase=Math.min(1,endTime/1.25)
  if(endTime>1.4){ui.result(s);audio.stop();paused=true;return}
 }
 view.draw(dt,s)
}
requestAnimationFrame(frame)
