import { Joystick } from './joystick'
import { defaultJoystick } from './joystick-settings'
import { rotatedViewport } from './landscape-viewport'
import type { Input, Action } from '../types'

type Key = Action | 'lock' | 'pause'
const keys: Record<string, Key> = {
  Digit1:'swap1',Digit2:'swap2',KeyZ:'swap1',KeyX:'swap2',KeyJ:'attack', KeyK:'main', KeyE:'sub', KeyR:'third', KeyF:'third',
  Space:'dodge', KeyL:'guard', KeyQ:'lock', KeyH:'potion', Escape:'pause', KeyP:'pause',
}
const movement = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']

/** Collect input edges even when a tap ends between two fixed simulation frames.
 * The combat layer owns the 200ms combo buffer. Only one copy of an edge
 * survives overlapping touches, a held key and synthetic clicks. */
export class Controls {
  private stick: Joystick
  private enabled = false
  private keys = new Set<string>()
  private touches = new Map<number, Key>()
  private edges = new Set<Key>()
  private buttons = new Map<Key, HTMLButtonElement>()
  private camera?: { pointer:number; last:number }
  private look = 0
  private sensitivity = 1

  constructor(private readonly surface:HTMLElement, pause:()=>void) {
    const $ = (q:string) => surface.querySelector<HTMLElement>(q)!
    this.stick = new Joystick(surface, $('.stickzone'), $('.stick'), () => this.enabled)
    window.addEventListener('resize', () => this.resize())
    new ResizeObserver(() => this.resize()).observe(surface)

    const pressed = (key:Key) => {
      if (key==='pause') { pause(); return }
      if (!this.held(key)) this.edges.add(key)
      this.buttons.get(key)?.classList.add('held')
    }
    const released = (key:Key) => {
      if (!this.held(key)) this.buttons.get(key)?.classList.remove('held')
    }
    window.addEventListener('keydown', e => {
      if (!this.enabled || e.metaKey || e.ctrlKey || e.altKey) return
      const key = keys[e.code]
      if (!key && !movement.includes(e.code)) return
      e.preventDefault()
      if (e.repeat || this.keys.has(e.code)) return
      if (key) pressed(key)
      if (this.enabled) this.keys.add(e.code)
    })
    window.addEventListener('keyup', e => {
      if (this.keys.delete(e.code) && keys[e.code]) released(keys[e.code])
    })
    const start = (event:PointerEvent, key:Key) => {
      if (!this.enabled || (event.button !== 0 && event.pointerType==='mouse')) return
      event.preventDefault()
      try { this.buttons.get(key)?.setPointerCapture(event.pointerId) } catch { /* Window fallback below */ }
      pressed(key)
      if (this.enabled) this.touches.set(event.pointerId, key)
    }
    surface.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
      const key = button.dataset.action as Key
      this.buttons.set(key,button)
      button.addEventListener('pointerdown', e=>start(e,key))
      button.addEventListener('click', e => {
        if (e.detail===0 && this.enabled) { pressed(key); released(key) }
      })
    })
    const release = (event:PointerEvent) => {
      const key = this.touches.get(event.pointerId)
      if (key) {
        this.touches.delete(event.pointerId)
        released(key)
        if (event.type === 'pointercancel' && !this.held(key)) this.edges.delete(key)
      }
      if (this.camera?.pointer===event.pointerId) this.camera=undefined
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture'] as const)
      window.addEventListener(type,release,true)
    const x = (e:PointerEvent) => rotatedViewport.matches ? e.clientY : e.clientX
    surface.addEventListener('pointerdown', e => {
      if (!this.enabled || e.target!==surface) return
      if (e.pointerType==='touch') {
        let nearest:Key|undefined, dist=8
        for (const [key,button] of this.buttons) {
          const r = button.getBoundingClientRect()
          if (!r.width) continue
          const d = Math.hypot(Math.max(0,r.left-e.clientX,e.clientX-r.right), Math.max(0,r.top-e.clientY,e.clientY-r.bottom))
          if (d<dist) { nearest=key; dist=d }
        }
        if (nearest) { start(e,nearest); return }
      }
      if (this.camera) return
      this.camera={pointer:e.pointerId,last:x(e)}
      try { surface.setPointerCapture(e.pointerId) } catch { /* Window fallback */ }
    })
    window.addEventListener('pointermove',e=>{
      if (!this.enabled || this.camera?.pointer!==e.pointerId) return
      this.look += x(e)-this.camera.last
      this.camera.last=x(e)
    })
    const blur = () => { if(this.enabled) { this.clear(); pause() } }
    window.addEventListener('blur',blur)
    document.addEventListener('visibilitychange',()=>{ if(document.hidden)blur() })
    surface.addEventListener('contextmenu',e=>e.preventDefault())
    surface.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false})
  }
  private held(key:Key) {
    for (const k of this.keys) if (keys[k]===key) return true
    for (const k of this.touches.values()) if (k===key) return true
    return false
  }
  private resize() {
    const {clientWidth:width,clientHeight:height} = this.surface
    if (!width || !height || !this.enabled) return
    this.stick.configure({...defaultJoystick, sensitivity:this.sensitivity, position:{x:0.15,y:0.74}},
      {width,height,buttons:[]}, Math.max(80, Math.min(height*.29,width*.18,148)))
  }
  enable(enabled:boolean, sensitivity=1) {
    this.enabled=enabled
    this.sensitivity=sensitivity
    this.clear()
    if(enabled) this.resize()
  }
  private clear() {
    this.stick.reset()
    this.keys.clear()
    this.touches.clear()
    this.edges.clear()
    this.camera=undefined
    this.look=0
    for (const el of this.buttons.values()) el.classList.remove('held')
  }
  sample():Input {
    const has=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b))
    const x=this.stick.value.x+has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')
    const z=this.stick.value.y+has('KeyS','ArrowDown')-has('KeyW','ArrowUp')
    const len=Math.max(1,Math.hypot(x,z))
    const pressed:Action[]=[], held:Action[]=[]
    for(const action of this.buttons.keys()) if (action!=='pause' && action!=='lock') {
      if (this.edges.has(action)) pressed.push(action)
      if (this.held(action)) held.push(action)
    }
    const input={x:x/len,z:z/len,look:this.look,lock:this.edges.has('lock'),pressed,held}
    this.edges.clear()
    this.look=0
    return input
  }
}
