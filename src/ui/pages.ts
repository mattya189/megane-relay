import {url} from '../files'
import type { Options, Character, Monster, Quest, State } from '../types'
import type { Profile } from '../save'
import { characters,monsters,quests,fields } from '../registry'
import { icon,logo } from './art'
import { command,heading,pager,primary,small,thumb,party,heroCard,questCard,visible,letters,heroCopy,monsterCopy,fullTime } from './fragments'

const roster=visible(characters)
const missions=visible(quests).filter(q=>!monsters[q.monster].hidden && !fields[q.field].hidden)
const beasts=visible(monsters).sort((a,b)=>a.stars-b.stars)
export const turn=(page:number,change:number,length:number)=>Math.max(0,Math.min(page+change,Math.max(0,length-1)))
function section<T>(items:T[],page:number,size:number) { return items.slice(page*size,page*size+size) }

export function titlePage(profile:Profile) {
  const sound=profile.volume>0
  return `<div class="home">
    <div class="home-tools">
      ${command('mute',icon(sound?'volume':'muted'),'square','',sound?'消音':'音声オン')}
      ${document.fullscreenEnabled?command('full',icon('full'),'square','','全画面'):''}
    </div>
    <div class="title-set">
      ${logo()}
      <div class="start-stack">
        ${command('quests',icon('quest')+'<span>討伐開始</span>'+icon('next'),'start')}
        ${command('team',icon('team')+'<span>チーム編成</span>'+icon('swap'),'roster')}
      </div>
      <nav>
        ${small('train','train','トレーニング')}
        ${small('book','book','図鑑')}
        ${small('settings','settings','設定')}
      </nav>
    </div>
  </div>`
}

export function questPage(p:Profile,page:number) {
  return `${heading('クエスト選択','QUEST',small('tutorial','train','交代の練習'))}
    <div class="quests">${section(missions,page,3).map((q,i)=>questCard(q,3*page+i+1,p.best[q.id])).join('')}</div>
    <footer>${party(p.team)}${pager(page,missions.length,3)}</footer>`
}

export function bookPage(mode:'hero'|'boss',page:number,p:Profile) {
  const hero=mode==='hero',size=hero?8:3
  const tabs=command('heroes','キャラクター',hero?'active':'')+command('bosses','モンスター',hero?'':'active')
  return `${heading('図鑑','ARCHIVE','<div class="tabs">'+tabs+'</div>')}
    <div class="${hero?'heroes':'quests'}">
    ${hero?section(roster,page,size).map(c=>heroCard(c,-1,true)).join(''):section(beasts,page,size).map((m,i)=>{
      const q:Quest={id:m.id,name:m.name,monster:m.id,field:m.field}
      return questCard(q,i+3*page+1,p.best[q.id],true)
    }).join('')}
    </div>
    <footer><span>${hero?'技・派生・終末技':'攻撃の予兆と対処法'}</span>${pager(page,hero?roster.length:beasts.length,size)}</footer>`
}

export function detail(item:Character|Monster,p:Profile) {
  return `${heading(item.name,'skills' in item?'FIGHTER':item.english)}<aside class="detail">
    ${'skills' in item?heroCopy(item,p.skins[item.id]):monsterCopy(item)}
    </aside>`
}

export function teamPage(team:string[],slot:number,page:number,training:boolean) {
  const slots=letters.map((letter,i)=>{
    const c=characters[team[i]]
    const content=`<i class="en">${letter}</i>${c?thumb(c)+c.name:'＋'}`
    return command('slot',content,'slot '+(slot===i?'selected':''),String(i),letter+' '+(c?.name||'空き'))+
      (i<2?command('swap',icon('swap'),'swap',String(i),letter+'と'+letters[i+1]+'を交換'): '')
  }).join('')
  return `${heading('チーム編成','TEAM',small('resetTeam','close','選び直す'))}
    <div class="formation">${slots}</div>
    <div class="heroes">${section(roster,page,8).map(c=>heroCard(c,team.indexOf(c.id))).join('')}</div>
    <footer><span>${team.every(Boolean)?'枠を選んでキャラを変更':'キャラを選んで '+letters[team.findIndex(t=>!t)]+' に編成'}</span>
      ${pager(page,roster.length,8)}
      ${primary('commitTeam',training?'訓練へ':'クエストへ','',team.every(Boolean)?'':'disabled')}
    </footer>`
}

const switches=[['infiniteHp','無限HP'],['infiniteStamina','無限スタミナ'],['fixedPoints','ポイント固定'],['noCd','クールタイムなし'],['enemyOff','敵の攻撃なし'],['fixedEnemyHp','敵のHP固定']] as const

export function trainingPage(p:Profile,o:Options) {
  const monster=monsters[o.monster]
  return `${heading('トレーニング','TRAINING',small('tutorial','train','交代の練習'))}
    <div class="training">
      <div class="target" data-boss="${monster.base||monster.id}">
        ${thumb(monster)}
        <select aria-label="訓練相手" name="monster">${beasts.map(m=>`<option ${monster.id===m.id?'selected':''} value="${m.id}">${m.name}</option>`).join('')}</select>
      </div>
      <div class="training-options">
        <label class="range">開始ポイント<input name="points" type="number" min="0" max="1000" value="${o.points}" inputmode="numeric" /><input type="range" aria-label="開始ポイント調整" name="ptSlider" min="0" max="1000" step="1" value="${o.points}"/></label>
        <div class="switches">${switches.map(([name,text])=>`<label><input type="checkbox" name="${name}" ${o[name]?'checked':''}/>${text}</label>`).join('')}</div>
        <p>戦闘中の「検証」で終末技や敵の技を試せる。討伐記録は残らない。</p>
      </div>
    </div>
    <footer>${party(p.team)}${primary('drillStart','訓練開始')}</footer>`
}

export function settingsPage(p:Profile) {
  return `${heading('設定','OPTIONS')}<div class="settings">
    <section>
      <h3>サウンドと操作</h3>
      <label>音量<input name="volume" type="range" min="0" max="100" value="${Math.round(p.volume*100)}"><output>${Math.round(p.volume*100)}%</output></label>
      <label>スティック感度<input name="sensitivity" type="range" min="50" max="150" value="${Math.round(p.sensitivity*100)}"><output>${Math.round(p.sensitivity*100)}%</output></label>
      <label>画質<select name="quality">${(['auto','low','high'] as const).map((q,i)=>`<option value="${q}" ${q===p.quality?'selected':''}>${['自動','軽量','高画質'][i]}</option>`).join('')}</select></label>
    </section>
    <section class="key-guide">
      <h3>基本操作</h3>
      <p>左スティックで移動。画面を左右にドラッグして視点を変更。</p>
      ${[['WASD','移動'],['J','攻撃'],['K / E / R','固有技'],['Space','回避'],['L','ガード'],['H','回復薬'],['Q','照準'],['Esc','一時停止']].map(([k,txt])=>`<span><kbd>${k}</kbd>${txt}</span>`).join('')}
    </section>
  </div>
  <footer><a href="${url('licenses/credits.html')}" target="_blank" rel="noopener">素材クレジット ↗</a>${primary('back','決定')}</footer>`
}
export function resultPage(s:State,isBest:boolean,stored:boolean) {
  const won=s.outcome==='win'
  const test=s.options.training||s.options.tutorial
  return `<div class="result ${won?'won':'lost'}">
    <span class="en">${won?'QUEST CLEAR':'QUEST FAILED'}</span>
    <h2>${won?'討伐成功':'討伐失敗'}</h2>
    <h3>${monsters[s.b.id].name}　${s.field.name}</h3>
    <div class="times"><b class="en">${fullTime(s.time)}</b>
      ${test?'練習・記録対象外':!stored?'保存不可':isBest?'自己ベスト':''}
    </div>
    <p>交代 ${s.turn} 回　 終末技 ${s.terminalCount} 回　 トリプル ${s.tripleCount} 回　 獲得 ${Math.round(s.pointsGained)} PT</p>
    <nav>${small('title','back','タイトル')}${small(test?'train':'quests','quest',test?'訓練設定':'クエスト選択')}${primary('retry','再挑戦')}</nav>
  </div>`
}
