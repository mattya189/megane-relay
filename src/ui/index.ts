import type { State,Options,Metrics,Input } from '../types'
import { characters,monsters,fields,quests,developer } from '../registry'
import { Save, type Quality } from '../save'
import { command,label,visible,heading,primary,small,thumb } from './fragments'
import { titlePage,questPage,teamPage,bookPage,trainingPage,settingsPage,recordsPage,resultPage,detail } from './pages'
import { Hud, actionPad, padSettings } from './hud'
import {rotatedViewport} from './landscape-viewport'
import './style.css'
import './combat.css'

export interface Hooks {
  launch(options:Options):void
  preview(kind:'title'|'hero'|'boss'|'off',id:string,skin?:string):void
  pause(paused:boolean):void
  exit():void
  settings(options:{volume:number;quality:Quality}):void
  drill(what:'attack'|'terminal',id:string):void
  skipTutorial():void
  nextLesson():void
}
type Screen='records'|'arrange'|'title'|'quests'|'team'|'book'|'detail'|'settings'|'train'|'load'|'battle'|'pause'|'result'|'error'
const clamp=(x:number,min:number,max:number)=>Math.max(min, Math.min(max,x))
export class RelayUI {
  private readonly menu:HTMLElement
  private readonly hud:Hud
  private readonly save=new Save(visible(characters),developer)
  private readonly profile=this.save.value
  private screen:Screen='title'
  private prev:Screen='title'
  private teamSource:Screen='title'
  private lessonSource:Screen='train'
  private readonly pages={team:0,book:0,quests:0,records:0}
  private tab=0
  private gallery:'hero'|'boss'='hero'
  private draft:string[]=[]
  private slot=0
  private detailId=''
  private detailMode:'hero'|'boss'='hero'
  private questId=''
  private lastVolume=.65
  private training:Options={team:[],training:true,infiniteHp:true,enemyOff:true,fixedEnemyHp:true,points:1000,monster:'boarscissor'}
  private options?:Options

  constructor(private readonly root:HTMLElement,private readonly hooks:Hooks) {
    root.innerHTML='<main id="menu"></main><div id="hud" hidden></div>'
    this.menu=root.querySelector('#menu')!
    this.hud=new Hud(root.querySelector('#hud')!,()=>this.act('pause',''))
    root.addEventListener('click',e=>{
      const btn=(e.target as Element).closest<HTMLButtonElement>('button[data-cmd]')
      if (btn && !btn.disabled) this.act(btn.dataset.cmd!,btn.dataset.id||'')
    })
    root.addEventListener('input', e=>this.setting(e.target as HTMLInputElement))
    root.addEventListener('change', e=>{
      const el=e.target as HTMLInputElement
      if(el.name==='points') el.value=String(this.training.points)
    })
    root.addEventListener('error', e=>{
      const img=e.target as HTMLElement
      if(img instanceof HTMLImageElement)img.hidden=true
    },true)
    window.addEventListener('keydown',e=>{
      if(e.defaultPrevented || e.repeat || this.screen==='battle' || this.screen==='load')return
      if(e.code==='Escape' || (e.code==='KeyP' && this.screen==='pause')) {
        e.preventDefault()
        this.act('back','')
      }
    })
    this.menu.addEventListener('pointerdown',e=>{
      if(this.screen!=='arrange')return
      const el=(e.target as HTMLElement).closest<HTMLElement>('[data-action]')
      if(!el)return
      const pad=el.parentElement!,c=this.profile.controls
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      el.onpointermove=ev=>{
        if(ev.pointerId!==e.pointerId)return
        const rect=pad.getBoundingClientRect()
        const px=(ev.clientX-rect.left)/rect.width,py=(ev.clientY-rect.top)/rect.height
        const x=rotatedViewport.matches?py:px,y=rotatedViewport.matches?1-px:py
        c.positions[el.dataset.action!]={x:clamp(x,0,1),y:clamp(y,0,1)}
        padSettings(this.menu,c)
      }
      el.onlostpointercapture=()=>{el.onpointermove=null;this.save.save()}
    })
    this.applySettings()
    this.render('title')
  }

  private applySettings() {
    const {volume,quality}=this.profile
    this.hooks.settings({volume,quality})
  }

  private setting(el:HTMLInputElement) {
    const name=el.name, value=el.value
    if(name==='skin') {
      this.profile.skins[el.dataset.id!]=value
      this.hooks.preview('hero',el.dataset.id!,value)
      this.save.save()
    } else if(name==='monster') {
      this.training.monster=value
      this.render('train')
    } else if (name==='points' || name==='ptSlider') {
      const amount=clamp(Math.round(Number(value)||0),0,1000)
      this.training.points=amount
      const pair=this.menu.querySelector<HTMLInputElement>('input[name='+(name==='points'?'ptSlider':'points')+']')!
      pair.value=String(amount)
    } else if (name==='volume'||name==='quality'||name==='sensitivity') {
      if(name==='quality') this.profile.quality=value as Quality
      else {
        this.profile[name]=Number(value)/100
        el.nextElementSibling!.textContent=value+'%'
      }
      this.applySettings(); this.save.save()
    } else if(this.screen==='settings'&&Object.hasOwn(this.profile.controls,name)&&name!=='positions'){
      const choice=name==='simple'?value==='1':el.type==='checkbox'?el.checked:Number(value)/100
      Object.assign(this.profile.controls,{[name]:choice})
      if(el.type==='range')el.nextElementSibling!.textContent=value+'%'
      this.save.save()
    } else if(el.type==='checkbox' && this.screen==='train') {
      Object.assign(this.training,{[name]:el.checked})
    }
  }

  private act(cmd:string,id:string) {
    const p=this.profile, screen=this.screen
    const number=Number(id)
    switch(cmd) {
      case 'title': case 'train': case 'quests':
        if(screen==='pause'||screen==='result'||screen==='error') this.hooks.exit()
        this.render(cmd); break
      case 'book': this.gallery='hero';this.pages.book=0;this.render('book'); break
      case 'records':this.pages.records=0;this.render('records');break
      case 'settings':this.tab=0;this.render('settings');break
      case 'settingsTab':this.tab=number;this.render('settings');break
      case 'arrange':this.render('arrange');break
      case 'resetPad':p.controls.positions={};this.save.save();this.render('arrange');break
      case 'nextLesson':this.hooks.nextLesson();break
      case 'heroes': case 'bosses':
        this.gallery=cmd==='heroes'?'hero':'boss'
        this.pages.book=0
        this.render('book');break
      case 'info': case 'infoHero':
        this.detailId=id; this.prev=screen
        this.detailMode=cmd==='info'?'boss':'hero'
        this.render('detail'); break
      case 'next': case 'prev':
        if(screen==='team'||screen==='quests'||screen==='book'||screen==='records'){
          this.pages[screen]=Math.max(0,this.pages[screen]+(cmd==='next'?1:-1))
          this.render(screen)
        }
        break
      case 'team':
        this.draft=[...p.team];this.slot=0;this.teamSource=screen;this.pages.team=0
        this.render('team');break
      case 'select': {
        const other=this.draft.indexOf(id)
        if(other>=0) this.draft[other]=this.draft[this.slot]
        this.draft[this.slot]=id
        this.slot=this.draft.every(Boolean)?(this.slot+1)%3:this.draft.findIndex(t=>!t)
        this.render('team');break
      }
      case 'slot': this.slot=number; this.render('team'); break
      case 'swap': {
        const a=this.draft[number]
        this.draft[number]=this.draft[number+1];this.draft[number+1]=a
        this.render('team');break
      }
      case 'resetTeam': this.draft=['','',''];this.slot=0;this.render('team');break
      case 'commitTeam':
        if(this.draft.every(Boolean) && new Set(this.draft).size===3) {
          p.team=[...this.draft]; this.save.save()
          this.render(this.teamSource==='train'?'train':'quests')
        }
        break
      case 'mute':
        if(p.volume>0){this.lastVolume=p.volume;p.volume=0}else p.volume=this.lastVolume
        this.applySettings();this.save.save()
        this.menu.innerHTML=titlePage(p);break
      case 'full':
        if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
        else document.documentElement.requestFullscreen().catch(()=>{})
        break
      case 'deploy': {
        const q=quests[id]
        this.questId=q.id
        this.launch({team:[...p.team],monster:q.monster,field:q.field,skins:{...p.skins}})
        break
      }
      case 'drillStart':
        this.questId=''
        this.launch({...this.training,team:[...p.team],skins:{...p.skins}})
        break
      case 'tutorial':
        this.lessonSource=screen;this.questId=''
        this.launch({tutorial:true,training:true,monster:'boarscissor',team:['greatsword','tachi','flare'],points:1000})
        break
      case 'skip':
        p.tutorialSeen=true;this.save.save()
        this.hooks.skipTutorial()
        this.hooks.exit();this.render(this.lessonSource);break
      case 'pause':
        if(screen==='battle') {
          this.hooks.pause(true)
          this.render('pause')
        }
        break
      case 'debug': this.hud.toggleDebug();break
      case 'terminal': case 'attack': this.hooks.drill(cmd,this.hud.choice(cmd));this.hud.toggleDebug();break
      case 'resume':
        if(screen==='pause')this.resume()
        break
      case 'back':
        if(screen==='pause')this.resume()
        else if(screen==='arrange'){this.save.save();this.render('settings')}
        else if(screen==='records')this.render('quests')
        else if(screen==='detail') this.render(this.prev)
        else if(screen==='team') this.render(this.teamSource)
        else if(screen!=='title') this.act('title','')
        break
      case 'retry':
        if(this.options){ this.hooks.exit();this.launch(this.options) }
        break
    }
  }

  private launch(o:Options) {
    o.controls=this.profile.controls
    this.options=o
    this.render('load')
    this.hooks.launch(o)
  }
  private resume() {
    this.screen='battle';this.menu.hidden=true
    this.root.dataset.mode='battle'
    this.hud.resume(this.profile.sensitivity)
    this.hooks.pause(false)
  }
  private set(screen:Screen,html:string) {
    this.hud.hide()
    this.screen=screen; this.root.dataset.mode=screen
    this.menu.hidden=false; this.menu.className=screen
    this.menu.innerHTML=html
  }
  private render(screen:Screen) {
    const p=this.profile, team=p.team
    if (!['pause','load','title','detail'].includes(screen)) this.hooks.preview('off','')
    switch(screen) {
      case 'title':
        this.set(screen,titlePage(p))
        this.hooks.preview('title',team[0],p.skins[team[0]])
        break
      case 'team': this.set(screen,teamPage(this.draft,this.slot,this.pages.team,this.teamSource==='train'));break
      case 'quests': this.set(screen,questPage(p,this.pages.quests));break
      case 'records':this.set(screen,recordsPage(p,this.pages.records));break
      case 'arrange':{
        this.set(screen,`<div class="arrange-help"><b>ドラッグで移動</b>${small('resetPad','swap','初期配置')}${primary('back','決定')}</div>${actionPad}`)
        padSettings(this.menu,p.controls)
        const names:Record<string,string>={attack:'攻撃',main:'技1',sub:'技2',third:'技3'}
        for(const [key,text] of Object.entries(names))this.menu.querySelector('[data-action='+key+'] span')!.textContent=text
        for(const i of [1,2])this.menu.querySelector('[data-action=swap'+i+'] span')!.innerHTML=thumb(characters[team[i]])
        break
      }
      case 'settings':this.set(screen,settingsPage(p,this.tab));break
      case 'book': this.set(screen,bookPage(this.gallery,this.pages.book,p));break
      case 'train': this.set(screen,trainingPage(p,this.training));break
      case 'detail':
        this.set(screen,detail(this.detailMode==='hero'?characters[this.detailId]:monsters[this.detailId],p))
        this.hooks.preview(this.detailMode,this.detailId,p.skins[this.detailId]);break
      case 'load': {
        const o=this.options!,m=monsters[o.monster]
        this.set(screen,`<div class="loading">
          <small class="en">LOADING</small><h2>${m.name}</h2><div class="load-bar"></div>
          <p>${fields[o.field||m.field].name}　／　${o.team.map(id=>characters[id].name).join(' → ')}</p>
        </div>`)
        break
      }
      case 'pause':
        this.set(screen,`<div class="pause-menu">
          <i class="en">PAUSE</i><h2>一時停止</h2>
          ${primary('resume','再開')}
          ${small('retry','play','やり直す')}
          ${this.options?.training?small('train','settings','訓練設定へ'):small('quests','quest','クエスト選択へ')}
          ${small('title','back','タイトルへ')}
        </div>`)
        break
    }
  }

  prepareFaces(team:string[]){return this.hud.prepareFaces(team)}
  ready() {
    if(this.screen!=='load'||!this.options)return
    this.screen='battle';this.menu.hidden=true
    this.root.dataset.mode='battle'
    this.hud.start(this.options,this.profile.sensitivity)
  }
  input():Input { return this.hud.sample() }
  update(s:State,m:Metrics) { if(this.screen==='battle')this.hud.update(s,m) }
  result(s:State) {
    if(this.screen==='result')return
    const isBest=this.save.record(this.questId,s)
    this.set('result',resultPage(s,isBest,this.save.available))
  }
  error(message:string) {
    this.set('error',`${heading('読み込みエラー','ERROR')}<p>${label(message)}</p><footer>${small('title','back','タイトルへ')}${this.options?primary('retry','再試行'):''}</footer>`)
  }
}
