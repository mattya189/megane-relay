import type { Kit,Key,PlayerController } from '../../core/player'
import { branches,reapCombo,lowHealthPower,shadowReap,soulSiphon,deathline,markSlash,markReap,bloodDuration,isHarvest,isMarkCut,type ReaperStrike } from './moves'
import { pointRules } from '../policies'

const cfg=pointRules.reaper
function cut(c:PlayerController,key:Key,strike:ReaperStrike,i=3){
  const src=c.source(key,strike.label)
  const finisher=strike===deathline||strike===branches.underworld
  const harvesting=isHarvest(strike)
  const stacks=harvesting?(c.vars.stacks||0):0
  const blood=c.vars.blood>c.now&&strike!==soulSiphon
  const power=lowHealthPower(c.p.hp/130)*(blood?1.25:1)
  const damage=finisher?c.g.spend(c.meter,strike.label):strike.damage+stacks*(strike===branches.burial?36:26)
  if(finisher){src.exact=true;src.gain=0}
  const clip=strike.branch??(strike===soulSiphon?'siphon':strike===shadowReap?'shadow':strike===markSlash?'mark':strike===markReap?'harvest':finisher?'deathline':undefined)
  const heal=harvesting?.02+stacks*(strike===branches.burial?.02:.015):strike===soulSiphon?.14:strike.heal
  c.swing({...strike,damage},src,strike===branches.underworld?3.65:3.04,strike.color??(blood?0xff2449:0xfca0db),{
    combo:i,chain:i<3,clip,confirmed:true,boost:finisher?1:power,heal,
    travel:strike===branches.pin?2.5:undefined,
    next:i<3?'normal'+i:strike===shadowReap?'shadow':'',
    onHit:()=>{
      if(isMarkCut(strike)){
        c.s.mark=cfg.markTime
        c.vars.stacks=strike===markSlash?0:1
        c.fx('ring',c.b,0xd65dff,1.8,.35)
      }else if(harvesting){
        c.s.mark=0;c.vars.stacks=0
      }else if(c.s.mark>0)c.vars.stacks=Math.min(4,(c.vars.stacks??0)+1)
    }
  })
}
export default {
  hold:{attack:.30},
  status:c=>c.vars.blood>c.now?'血装 '+(c.vars.blood-c.now).toFixed(1)+'s':'',
  view(c,key,v){
    const normal=c.last.startsWith('normal')
    if(key==='main'){
      if(c.last==='normal2')v.name='冥界断ち'
      v.amount='全て'
    }
    if(key==='sub'){
      v.disabled=c.p.hp<=130*cfg.bloodHP||c.vars.blood>c.now
      if(normal)v.name='血鎌斬り'
      v.amount='HP13'
    }
    if(key==='third'){
      if(c.s.mark>0){
        v.name=c.last==='normal2'?'魂葬刈り':'刻印回収'
        v.amount='';v.disabled=false;v.cd=0;v.cost=0;v.type='gain'
      }else if(c.last==='shadow')v.name='影縫い'
      else if(normal)v.name='追命刻印'
    }
  },
  run(c,key){
    const normal=c.last.startsWith('normal')
    const third=c.last==='normal2'
    if(key==='attack'){
      if(c.last==='roll'&&c.stamina(7))return cut(c,key,shadowReap)
      if(c.held.includes(key)&&c.heldTime(key)<.3)return
      if(c.heldTime(key)>=.3){if(c.stamina(12))cut(c,key,soulSiphon);return}
      if(!c.stamina(5))return
      const n=c.combo
      cut(c,key,reapCombo[n],n)
    }else if(key==='main'){
      if(c.meter>0)cut(c,key,third?branches.underworld:deathline)
    }else if(key==='sub'){
      if(c.p.hp<=130*cfg.bloodHP||c.vars.blood>c.now)return
      if(!c.s.options.infiniteHp){
        c.p.hp-=130*cfg.bloodHP
        c.s.log.push({kind:'hurt',time:c.now,owner:c.p.id,name:'血装',value:-130*cfg.bloodHP})
      }
      c.g.gain(cfg.bloodGain,'血装');c.vars.blood=c.now+bloodDuration
      c.lock(key);c.fx('ring',c.p,0xff244b,1.5,.34);c.g.sound('sword-charge')
      if(normal)cut(c,key,branches.bloodArc)
    }else{
      if(c.s.mark>0)return cut(c,key,third?branches.burial:markReap)
      if(c.meter<cfg.mark)return
      c.g.spend(cfg.mark,'刻印');c.lock(key)
      cut(c,key,c.last==='shadow'?branches.pin:normal?branches.pursuit:markSlash)
    }
  }
} satisfies Kit
