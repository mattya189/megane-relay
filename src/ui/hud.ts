import { characters, monsters, terminals } from '../registry'
import { skillView } from '../core/player'
import type { State, Metrics, Input, Options } from '../types'
import { icon } from './art'
import { command, keys, skills, thumb, time, letters } from './fragments'
import { standby,relayTiming } from '../core/switching'
import type { ControlOptions } from '../types'
import { Controls } from './input'

const skillIcon={gain:'＋',cost:'−',free:'◆'}
const lesson=[
  '',
  '左で移動、右の通常攻撃で一撃！',
  '回避で離れるか、ガードを押し続けよう',
  '右の顔をタップして交代（PCは1・2）',
  '技1で合計300 PT消費。通常攻撃で補給',
  '金枠の顔で交代。終末技と始動技が出る',
  '命中直前に回避。光った通常攻撃で反撃',
  '金の輪が重なる時に攻撃を当てて弾こう',
  '敵HPの下のゲージを削り切ると4秒ダウン',
  '攻撃直後の交代で追撃。15秒以内に3人が命中で連携！',
]
const skillMarkup = skills.map(key=>`<button class="action" data-action="${key}"><kbd>${keys[key]}</kbd><i></i><span></span><small></small></button>`).join('')
const defense = (action:'dodge'|'guard'|'potion',text:string) => `<button class="action" data-action="${action}"><kbd>${keys[action]}</kbd>${icon(action)}<span>${text}</span></button>`
export const actionPad = `<div class="actions">
  ${[1,2].map(i=>`<button class="swap-face" data-action="swap${i}"><kbd>${i}</kbd><span></span><i></i><b>⇄</b></button>`).join('')}
  ${skillMarkup}${defense('dodge','回避')}${defense('guard','ガード')}${defense('potion','薬 ×5')}
</div>`
const controls = actionPad+`
<button data-action="lock" class="hud-btn" aria-label="照準" title="照準 Q">${icon('train')}</button>
<button data-action="pause" class="hud-btn" aria-label="一時停止" title="一時停止 Esc">${icon('pause')}</button>
<div class="stickzone"></div><div class="stick"><i></i></div>`

export function padSettings(root:HTMLElement,c:ControlOptions){
  root.style.setProperty('--pad',String(c.buttonSize))
  root.style.setProperty('--opacity',String(c.opacity))
  root.querySelector<HTMLElement>('[data-action=swap2]')!.hidden=c.simple
  for(const button of root.querySelectorAll<HTMLElement>('.actions button')){
    const pt=c.positions[button.dataset.action!]
    button.classList.toggle('custom',!!pt)
    if(pt){
      button.style.setProperty('--px',pt.x*100+'%')
      button.style.setProperty('--py',pt.y*100+'%')
    }
  }
}
function meter(cls:string,text:string) {
  return `<div class="meter ${cls}"><div></div><small class="en">${text}</small><b class="en"></b></div>`
}
function setText(el:HTMLElement,str:string) {
  if(el.textContent!==str) el.textContent=str
}
function showMeter(el:HTMLElement,v:number,max:number,text='') {
  const fill=el.firstElementChild as HTMLElement
  const t='scaleX('+Math.max(0, Math.min(1, v/max)).toFixed(4)+')'
  if(fill.style.transform!==t) fill.style.transform=t
  if (text) setText(el.lastElementChild as HTMLElement,text)
}

export class Hud {
  private input: Controls
  private els:Record<string,HTMLElement>={}
  private skillButtons: {el:HTMLElement;icon:HTMLElement;name:HTMLElement;cost:HTMLElement}[]
  private lastHero=''
  private tutorialStep=-1
  private faces:HTMLElement[]=[]
  private portraits=new Map<string,HTMLImageElement>()
  private lastUpdate=-1
  private lastDebug=-1
  private cache:Partial<State>={}
  private debugOpen=false

  constructor(private readonly root:HTMLElement,pause:()=>void) {
    root.innerHTML=`<div class="vitals">
        ${meter('hp','HP')}${meter('pts','PT')}<div class="under-pt">${meter('st','')}${meter('ready','')}</div>
        <div class="cycle"></div>
        <div class="link"><div><i></i><i></i><i></i></div><span class="en"></span></div>
        <div class="terminal-bar"></div>
      </div>
      <div class="clock en">${icon('time')}<span></span></div>
      <div class="enemy"><div class="enemy-title"><span></span><small></small></div>${meter('boss-hp','')}${meter('posture','')}<p></p></div>
      <div class="lesson"></div><div class="contract"></div><div class="status"></div>
      <div class="debug-tools">${command('debug','検証','hud-btn')}</div>
      <div class="drill" hidden></div>
      ${controls}`
    for(const key of ['ready','posture','vitals','hp','pts','st','cycle','link','clock','enemy','boss-hp','lesson','contract','status','debug-tools','drill','terminal-bar']) this.els[key]=root.querySelector('.'+key)!
    this.els.lock=root.querySelector('[data-action=lock]')!
    this.els.potion=root.querySelector('[data-action=potion] span')!
    this.skillButtons=skills.map(key=>{
      const el=root.querySelector<HTMLElement>('[data-action='+key+']')!
      return {el, icon:el.querySelector('i')!,name:el.querySelector('span')!,cost:el.querySelector('small')!}
    })
    this.faces=Array.from(root.querySelectorAll('.swap-face'))
    this.input=new Controls(root,pause)
  }

  async prepareFaces(team:string[]) {
    // Reparent these same three decoded images on swap, even with HTTP cache disabled.
    const portraits=new Map<string,HTMLImageElement>()
    this.portraits=portraits
    await Promise.all(team.map(async id=>{
      const holder=document.createElement('div')
      holder.innerHTML=thumb(characters[id])
      const image=holder.firstElementChild as HTMLImageElement
      try{
        await image.decode()
        if(image.naturalWidth>0)portraits.set(id,image)
      }catch{ /* Keep the character name usable if an image cannot be decoded. */ }
    }))
  }

  start(options:Options,sensitivity:number) {
    this.lastHero=''; this.lastUpdate=-1; this.lastDebug=-1;
    this.tutorialStep=-1; this.cache={}; this.debugOpen=false
    if(options.controls)padSettings(this.root,options.controls)
    const m=monsters[options.monster]
    this.els.enemy.querySelector('span')!.textContent=m.name
    this.els['terminal-bar'].textContent=''
    this.els.lesson.textContent=''
    this.els['debug-tools'].hidden=!options.training||!!options.tutorial
    this.els.drill.hidden=true
    if(options.training && !options.tutorial) {
      this.els.drill.innerHTML=`<div>
        <label>終末技<select name="terminal">${options.team.map(id=>`<option value="${id}">${terminals[characters[id].terminal]?.name||characters[id].name}</option>`).join('')}</select></label>${command('terminal','発動')}
        <label>敵の攻撃<select name="attack">${m.attacks.map(a=>`<option value="${a.id}">${a.name}</option>`).join('')}</select></label>${command('attack','実行')}
        </div><pre></pre>`
    }
    this.resume(sensitivity)
  }

  resume(sensitivity:number) {
    this.root.hidden=false
    this.input.enable(true,sensitivity)
  }

  hide() { this.input.enable(false); this.root.hidden=true }
  sample():Input {return this.input.sample()}
  toggleDebug() { this.debugOpen=!this.debugOpen; this.els.drill.hidden=!this.debugOpen }
  choice(what:string) { return this.els.drill.querySelector<HTMLSelectElement>('select[name='+what+']')!.value }

  update(s:State,metrics:Metrics) {
    if(this.root.hidden || (this.lastHero===s.p.id && this.lastUpdate+.03>s.time && !s.outcome))return
    this.lastUpdate=s.time
    const {p,b}=s
    const ui=this.els
    const heroChange=p.id!==this.lastHero
    this.lastHero=p.id
    if (heroChange || this.cache.index!==s.index) {
      this.cache.index=s.index
      const c=characters[p.id]
      ui.cycle.innerHTML=`<span><i class="en">${letters[s.index]}</i><b>${c.name}</b></span>`
      const current=this.portraits.get(p.id)
      if(current)ui.cycle.firstElementChild!.prepend(current)
      standby(s).forEach((slot,n)=>{
        const button=this.faces[n],hero=characters[s.team[slot]]
        const slotFace=button.querySelector('span')!,image=this.portraits.get(hero.id)
        if(image)slotFace.replaceChildren(image)
        else slotFace.textContent=hero.name
        button.setAttribute('aria-label',hero.name+'へ交代')
        button.dataset.hero=hero.id
      })
    }
    showMeter(ui.hp,p.hp,130,Math.ceil(p.hp)+' / 130')
    ui.hp.classList.toggle('danger',p.hp<35)
    showMeter(ui.pts,s.points,1000,Math.floor(s.points)+' / 1000')
    showMeter(ui.st,p.stamina,100)
    const charged=s.chargeSpent>=relayTiming.threshold
    showMeter(ui.ready,s.chargeSpent,relayTiming.threshold)
    ui.ready.classList.toggle('gold',charged)
    showMeter(ui.posture,b.posture,monsters[b.id].resolve.max)
    ui.posture.classList.toggle('resist',b.resist>0)
    if(b.down>0)showMeter(ui.posture,b.down,monsters[b.id].resolve.down)
    ui.posture.classList.toggle('broken',b.down>0)
    const complete=s.pulse>0
    ui.link.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('lit',complete||s.time-s.contributed[i]<relayTiming.linkWindow))
    ui.link.classList.toggle('complete',complete)
    setText(ui.link.lastElementChild as HTMLElement,charged?'強化 ⇄':s.chargeSpent?Math.min(relayTiming.threshold,s.chargeSpent)+' / '+relayTiming.threshold:'')
    for(const button of this.faces){
      button.classList.toggle('cooling',s.switchCd>0)
      // Keep taps enabled for the short input buffer, but show when a hit or
      // committed move still prevents an immediate handoff.
      button.classList.toggle('waiting',!p.canSwitch&&s.switchCd<=0)
      button.classList.toggle('quick',s.quick&&!s.switchCd)
      button.classList.toggle('charged',charged)
      button.classList.toggle('lesson-guide',s.tutorial===3||s.tutorial===5)
      setText(button.querySelector('i')!,s.switchCd>0?Math.max(.1,s.switchCd).toFixed(1):'')
    }

    setText(ui.clock.lastElementChild as HTMLElement,time(s.elapsed||s.time))
    showMeter(ui['boss-hp'],b.hp,b.maxHp)
    const statuses=[b.shield>0?'防御':'',b.black?'黒婚':'',b.down>0?b.down.toFixed(1)+'s':b.stun>0?'気絶':'',s.mark>0?'刻印':'',s.analysis>0?'分析':'',s.chain>0?'起爆 '+s.stacks:''].filter(Boolean)
    setText(ui.enemy.querySelector('small')!,statuses.join('　'))
    setText(ui.enemy.querySelector('p')!,b.warning)
    setText(ui.contract,s.contract>0?(s.contractWarning?'距離を戻せ！ ':'婚約中 ')+'4〜10 m　'+s.contract.toFixed(1)+'s':'')
    ui.contract.classList.toggle('danger',s.contractWarning)
    setText(ui.status,p.charge>0?p.move+'　'+Math.floor(p.charge*100)+'%':p.status||'')
    ui.lock.setAttribute('aria-pressed',String(s.lock))
    setText(ui.potion,'薬 ×'+p.potions)
    ui.potion.parentElement!.setAttribute('aria-disabled',String(!p.potions || p.hp>=130))
    for(let i=0;i<skills.length;i++) {
      const key=skills[i]
      const view=skillView(s,key)
      const {el,icon,name,cost}=this.skillButtons[i]
      if(el.dataset.type!==view.type) el.dataset.type=view.type
      const counter=key==='attack'&&s.counterUntil>s.time
      const disabled=String(!counter&&view.disabled)
      if(el.getAttribute('aria-disabled')!==disabled) el.setAttribute('aria-disabled',disabled)
      setText(icon,(i?'技'+i+' ':'')+skillIcon[view.type])
      el.classList.toggle('counter',counter)
      setText(name,counter?'反撃':view.name)
      name.classList.toggle('long',view.name.length>5)
      setText(cost,counter?'':(view.cd??0)>0?view.cd!.toFixed(1)+'s':view.amount||'')
      const lessonKey=[1,6,7].includes(s.tutorial)?'attack':s.tutorial===4?'main':''
      el.classList.toggle('lesson-guide',lessonKey===key)
      el.classList.toggle('charging',p.charge>0 && el.classList.contains('held'))
    }
    if(s.tutorial!==this.tutorialStep) {
      this.tutorialStep=s.tutorial
      this.root.dataset.step=String(s.tutorial)
      const step=Math.min(9,s.tutorial)
      ui.lesson.innerHTML=step>0?`<b class="en">${step} / 9</b>${lesson[step]}${step<9?command('nextLesson','次へ'):''}${command('skip',step===9?'終了':'退出')}`:''
    }
    if(this.debugOpen && s.time-this.lastDebug>.16) {
      this.lastDebug=s.time
      const term=s.terminals.map(t=>t.name+' '+(Math.max(0,t.duration-t.elapsed)).toFixed(1)+'s').join(' / ')
      const rows=[
        s.team.map((id,i)=>(s.index===i?'▶ ':'')+characters[id].name).join('　'),
        'HP '+p.hp.toFixed(1)+'　PT '+s.points+'　強化 '+s.chargeSpent+'　交代 '+s.switchCd.toFixed(1)+'s',
        '終末 '+(term||'なし')+'　DPS '+(Object.values(s.totals).reduce((a,x)=>a+x,0)/Math.max(.01,s.elapsed||s.time)).toFixed(1),
        s.team.map(id=>characters[id].name+' '+Math.round(s.totals[id]||0)).join('　'),
        'FPS '+Math.round(metrics.fps)+'　メモリ '+(metrics.memory>0?Math.round(metrics.memory)+' MB':'取得不可'),
        '描画 '+metrics.calls+'回 / '+metrics.objects+'個 / '+Math.round(metrics.triangles/1000)+'k 三角形',
        'PT　＋'+s.pointsGained+'　−'+s.pointsSpent,
        ...s.log.slice(-64).reverse().map(e=>e.time.toFixed(1)+'s　'+(characters[e.owner]?.name||'')+' '+e.name+'　'+({hurt:'被弾 ',damage:'ダメージ ',info:'',switch:'交代 ',gain:'PT＋',spend:'PT−'}[e.kind])+(Math.abs(e.value)||'')),
      ]
      this.els.drill.querySelector('pre')!.textContent=rows.join('\n')
    }
  }
}
