import { characters, monsters, terminals } from '../registry'
import { skillView } from '../core/player'
import type { State, Metrics, Input, Options } from '../types'
import { icon } from './art'
import { command, keys, skills, thumb, time, letters } from './fragments'
import { Controls } from './input'

const skillIcon={gain:'＋',cost:'−',free:'◆'}
const lesson=[
  '',
  '前へ進み、斬撃でポイントを獲得',
  '溜め斬りを長押しで使い切ろう',
  '残り 0 PT で自動交代',
  '旋刃暴走と同時に太刀で攻撃',
  '近接を続けて編成。交代後3秒以内の命中を3回つなぐと追撃！',
]
const skillMarkup = skills.map(key=>`<button class="action" data-action="${key}"><kbd>${keys[key]}</kbd><i></i><span></span><small></small></button>`).join('')
const defense = (action:'dodge'|'guard'|'potion',text:string) => `<button class="action" data-action="${action}"><kbd>${keys[action]}</kbd>${icon(action)}<span>${text}</span></button>`
const controls = `<div class="actions">
  ${skillMarkup}${defense('dodge','回避')}${defense('guard','ガード')}${defense('potion','薬 ×5')}
</div>
<button data-action="lock" class="hud-btn" aria-label="照準" title="照準 Q">${icon('train')}</button>
<button data-action="pause" class="hud-btn" aria-label="一時停止" title="一時停止 Esc">${icon('pause')}</button>
<div class="stickzone"></div><div class="stick"><i></i></div>`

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
  private waitingForCharge=false
  private lastUpdate=-1
  private lastDebug=-1
  private lastTerm=''
  private team=''
  private cache:Partial<State>={}
  private debugOpen=false

  constructor(private readonly root:HTMLElement,pause:()=>void) {
    root.innerHTML=`<div class="vitals">
        ${meter('hp','HP')}${meter('pts','PT')}${meter('st','')}
        <div class="cycle"></div>
        <div class="link"><div><i></i><i></i><i></i></div><span class="en"></span></div>
        <div class="terminal-bar"></div>
      </div>
      <div class="clock en">${icon('time')}<span></span></div>
      <div class="enemy"><div class="enemy-title"><span></span><small></small></div>${meter('boss-hp','')}<p></p></div>
      <div class="lesson"></div><div class="contract"></div><div class="status"></div>
      <div class="debug-tools">${command('debug','検証','hud-btn')}</div>
      <div class="drill" hidden></div>
      ${controls}`
    for(const key of ['vitals','hp','pts','st','cycle','link','clock','enemy','boss-hp','lesson','contract','status','debug-tools','drill','terminal-bar']) this.els[key]=root.querySelector('.'+key)!
    this.els.lock=root.querySelector('[data-action=lock]')!
    this.els.potion=root.querySelector('[data-action=potion] span')!
    this.skillButtons=skills.map(key=>{
      const el=root.querySelector<HTMLElement>('[data-action='+key+']')!
      return {el, icon:el.querySelector('i')!,name:el.querySelector('span')!,cost:el.querySelector('small')!}
    })
    this.input=new Controls(root,pause)
  }

  start(options:Options,sensitivity:number) {
    this.lastHero=''; this.lastUpdate=-1; this.lastDebug=-1; this.lastTerm=''; this.team=''
    this.tutorialStep=-1; this.cache={}; this.debugOpen=false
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
  // Keep the tutorial from spending its last PT before the first successful hit.
  // The regular battle always receives the unmodified edge and hold sets.
  sample():Input {
    const sample=this.input.sample()
    if(this.tutorialStep>=1 && this.tutorialStep<=3) {
      const allowed=(k:string)=>k==='attack' || (k==='main'&&this.tutorialStep===2)
      sample.pressed=sample.pressed.filter(allowed)
      sample.held=sample.held.filter(allowed)
      // The lesson advances on impact, before the first slash can branch.
      // A held K at this instant should reach the first legal charge window.
      if (this.waitingForCharge && sample.held.includes('main') && !sample.pressed.includes('main')) sample.pressed.push('main')
    }
    return sample
  }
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
      this.team=s.team.map((_,n)=>s.team[(n+s.index)%3]).map(id=>characters[id].name).join(' → ')
      ui.cycle.innerHTML=[0,1,2].map((n)=>{
        const i=(n+s.index)%3,c=characters[s.team[i]]
        return `<span>${thumb(c)}<i class="en">${letters[i]}</i><b>${c.name}</b></span>`
      }).join('›')
    }
    showMeter(ui.hp,p.hp,130,Math.ceil(p.hp)+' / 130')
    ui.hp.classList.toggle('danger',p.hp<35)
    showMeter(ui.pts,s.points,1000,Math.floor(s.points)+' / 1000')
    showMeter(ui.st,p.stamina,100)
    const lit=s.effects.some(e=>e.kind==='link'&&e.text==='TRIPLE RELAY')?3:s.link
    if (this.cache.link!==lit) {
      this.cache.link=lit
      Array.from(ui.link.querySelectorAll('i')).forEach((el,i)=>el.classList.toggle('lit',i<lit))
      ui.link.classList.toggle('complete',lit===3)
    }
    ui.link.classList.toggle('active',s.linkWindow>0)
    const cd=s.switchCd>0?'交代 '+s.switchCd.toFixed(1)+'s':''
    const combo=s.linkWindow>0?'一撃で連携 '+s.linkWindow.toFixed(1)+'s':lit===3?'TRIPLE RELAY':s.link?'LINK '+s.link+' / 3':''
    setText(ui.link.lastElementChild as HTMLElement,[s.pending?'交代待機':cd,combo].filter(Boolean).join('　'))
    const term=s.terminals.map(t=>t.name+' '+(Math.max(0,t.duration-t.elapsed)).toFixed(1)+'s').join(' / ')
    if(this.lastTerm!==term) {ui['terminal-bar'].textContent=term; this.lastTerm=term}
    setText(ui.clock.lastElementChild as HTMLElement,time(s.time))
    showMeter(ui['boss-hp'],b.hp,b.maxHp)
    const statuses=[b.shield>0?'防御':'',b.black?'黒婚':'',b.stun>0?'気絶':'',s.mark>0?'刻印':'',s.analysis>0?'分析':'',s.chain>0?'起爆 '+s.stacks:''].filter(Boolean)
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
      if(el.getAttribute('aria-disabled')!==String(view.disabled)) el.setAttribute('aria-disabled',String(view.disabled))
      setText(icon,skillIcon[view.type])
      setText(name,view.name)
      name.classList.toggle('long',view.name.length>5)
      setText(cost,(view.cd??0)>0?view.cd!.toFixed(1)+'s':view.amount||'')
      const lessonKey=s.tutorial===1||s.tutorial===4?'attack':s.tutorial===2?'main':''
      el.classList.toggle('lesson-guide',lessonKey===key)
      el.classList.toggle('charging',p.charge>0 && el.classList.contains('held'))
    }
    this.waitingForCharge=s.tutorial===2 && p.pose!=='charge'
    if(s.tutorial!==this.tutorialStep) {
      this.tutorialStep=s.tutorial
      this.root.dataset.step=String(s.tutorial)
      const step=Math.min(5,s.tutorial)
      ui.lesson.innerHTML=step>0?`<b class="en">${step} / 5</b>${lesson[step]}${command('skip',step===5?'練習終了':'スキップ')}`:''
    }
    if(this.debugOpen && s.time-this.lastDebug>.16) {
      this.lastDebug=s.time
      const rows=[
        this.team,
        'HP '+p.hp.toFixed(1)+'　PT '+s.points+'　予約 '+(s.pending?'あり':'なし')+'　交代 '+s.switchCd.toFixed(1)+'s',
        '終末 '+(term||'なし')+'　DPS '+(Object.values(s.totals).reduce((a,x)=>a+x,0)/Math.max(.01,s.time)).toFixed(1),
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
