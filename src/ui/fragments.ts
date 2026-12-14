import {url} from '../files'
import { characters,monsters,fields,terminals } from '../registry'
import type { Character,Meta,Monster,Quest, Skill } from '../types'
import { icon, type Icon } from './art'

export const keys={attack:'J',main:'K',sub:'E',third:'R',guard:'L',dodge:'空白',potion:'H',lock:'Q',pause:'Esc'}
export const skills=['attack','main','sub','third'] as const
export const tags={gain:'＋ 獲得',cost:'− 消費',free:'◆ 自由'}
export const letters=['A','B','C']
export const visible=<T extends Meta>(table:Record<string,T>)=>Object.values(table).filter(item=>!item.hidden)
export function time(s:number) {
  const n=Math.max(0,Math.floor(s))
  return `${Math.floor(n/60).toString().padStart(2,'0')}:${(n%60).toString().padStart(2,'0')}`
}
export function fullTime(s:number) { return time(s)+'.'+String(Math.floor(s*100)%100).padStart(2,'0') }
export function label(s:string) { return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!)) }
export function thumb(item:Meta & {base?:string}) {
  return `<img class="thumb" src="${url(item.thumb??'thumbs/'+(item.base||item.id)+'.webp')}" alt="" draggable="false" decoding="async">`
}
export function command(cmd:string,content:string,cls='',id='',title='',attrs='') {
  return `<button type="button" class="${cls}" data-cmd="${cmd}" data-id="${id}" ${title?'aria-label="'+label(title)+'" title="'+label(title)+'"':''} ${attrs}>${content}</button>`
}
export function small(cmd:string,glyph:Icon,txt:string,id='',cls='') {
  return command(cmd,icon(glyph)+txt,'small '+cls,id)
}
export function primary(cmd:string,text:string,id='',attrs='') {
  return command(cmd,`<span>${text}</span>${icon('next')}`,'primary',id,'',attrs)
}
export function stars(n:number) {
  return `<span class="stars" aria-label="危険度 ${n}">${icon('star').repeat(n)}</span>`
}
export function heading(title:string,english:string,tools='') {
  return `<header>${command('back',icon('back'),'back','','戻る')}<h2>${title}</h2><i class="en">${english}</i><div class="tools">${tools}</div></header>`
}
export function party(team:string[]) {
  return command('team',icon('team')+'<b>編成</b>'+team.map(id=>`<span>${characters[id].name}</span>`).join('›'),'party')
}
export function pager(page:number,length:number,size:number) {
  const max=Math.ceil(length/size)
  return max>1?`<div class="pager">${command('prev',icon('back'),'small','','前のページ',page===0?'disabled':'')}<b class="en">${page+1} / ${max}</b>${command('next',icon('back'),'small','','次のページ',page>=max-1?'disabled':'')}</div>`:''
}
function creatureName(m:Monster) {
  const [title, ...rest]=m.name.split(/[ 　]+/)
  return rest.length?`<small>${title}</small>${rest.join(' ')}`:title
}
export function questCard(q:Quest,number:number,best:number,library=false) {
  const m=monsters[q.monster]
  const field=fields[q.field||m.field]
  const details=library?'info':'deploy'
  return `<article class="quest-card" data-boss="${m.base??m.id}">
    <div class="crest"><i class="en">${String(number).padStart(2,'0')}</i>${stars(m.stars)}${best?`<b class="clear en">${icon('check')}CLEAR</b>`:''}</div>
    ${command('info',thumb(m),'creature',m.id,m.name+'の詳細')}
    <div class="card-copy">
      <h3>${creatureName(m)}</h3>
      <div class="locale">${field.name}<span class="en">${best?fullTime(best):''}</span></div>
      <div class="card-action">
        ${library?'':command('info',icon('info'),'square',m.id,'詳細')}
        ${primary(details,library?'技と能力':'討伐開始',library?m.id:q.id)}
      </div>
    </div>
  </article>`
}
export function heroCard(c:Character,slot=-1,library=false) {
  const selected=slot>=0
  return `<article class="hero-card ${selected?'selected':''}"><button class="hero-pick" data-cmd="${library?'infoHero':'select'}" data-id="${c.id}" aria-label="${c.name}" ${library?'':'aria-pressed="'+selected+'"'}>
    ${thumb(c)}
    ${selected?`<strong class="en">${letters[slot]}</strong>`:''}
    <span class="caption"><small>${c.role}</small><b>${c.name}</b></span></button>
    ${library?'':command('infoHero',icon('info'),'detail-icon',c.id,c.name+'の詳細')}</article>`
}
export function skillCopy(skill:Skill,k:typeof skills[number]) {
  return `<section><h4><kbd>${keys[k]}</kbd>${skill.name}<b class="${skill.type}">${tags[skill.type]}</b></h4><p>${skill.desc}</p></section>`
}
export function heroCopy(c:Character,skin?:string) {
  const t=terminals[c.terminal]
  return `<div class="detail-intro"><span class="badge">${c.role}</span><span>獲得倍率 × ${c.gain.toFixed(1)}</span>
    <label>スキン<select name="skin" data-id="${c.id}">${(c.skins?.length?c.skins:['standard']).map(id=>`<option value="${id}" ${id===skin?'selected':''}>${id==='standard'?'標準':id==='alt'?'別カラー':id}</option>`).join('')}</select></label>
  </div>
  <div class="skill-list" tabindex="0">
    ${t?`<section class="terminal-copy"><h4><b>終末技</b>${t.name}<span>${t.duration} 秒</span></h4><p>${t.desc}</p></section>`:''}
    <section><h4>始動技　${c.relay.entry.name}</h4><p>強化リレーで登場すると自動発動。回避反撃は「${c.relay.counter.name}」。</p></section>
    ${skills.map(key=>skillCopy(c.skills[key],key)).join('')}
    ${c.combo?.length?`<section><h4>派生技</h4><p>${c.combo.join('<br>')}</p></section>`:''}
  </div>`
}
export function monsterCopy(m:Monster) {
  return `<div class="detail-intro">${stars(m.stars)}<span>${fields[m.field].name}</span><span class="en">HP　${m.hp}</span></div>
    <div class="skill-list" tabindex="0">
      <section class="terminal-copy"><h4>固有能力</h4><p>${m.ability}　${m.desc||''}　崩壊耐久 ${m.resolve.max} ／ ダウン ${m.resolve.down}秒</p></section>
      ${m.attacks.map(a=>`<section><h4>${a.name}${m.resolve.parry.includes(a.id)?'　◎ パリィ':''}<span>${a.damage?'威力 '+a.damage:'特殊'}　予備動作 ${a.windup}秒</span></h4><p>${a.tell}。${a.desc||""}</p></section>`).join('')}
    </div>`
}
