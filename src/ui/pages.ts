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
  return `${heading('クエスト選択','QUEST',small('records','time','討伐記録')+small('tutorial','train',p.tutorialSeen?'戦闘練習':'初めての戦闘'))}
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
    <footer><span>${hero?'技・派生・始動技・終末技':'攻撃の予兆と対処法'}</span>${pager(page,hero?roster.length:beasts.length,size)}</footer>`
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
  return `${heading('トレーニング','TRAINING',small('tutorial','train',p.tutorialSeen?'戦闘練習':'初めての戦闘'))}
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

export function recordsPage(p:Profile,page:number) {
  return `${heading('端末の討伐記録','BEST TIMES')}
   <div class="record-grid">${section(missions,page,3).map(q=>`<article>
    <h3>${monsters[q.monster].name}</h3>
    <small>自由交代　上位5件</small>
    ${Array.from({length:5},(_,i)=>{
      const run=p.ranks[q.id]?.[i]
      return `<div><b class="en">${i+1}</b><strong class="en">${run?fullTime(run.time):'––:––'}</strong>
        <span>${run?run.team.map(id=>characters[id].name).join('・'):''}</span></div>`
    }).join('')}
    <p>旧版ベスト　${p.legacy[q.id]?fullTime(p.legacy[q.id]):'記録なし'}</p>
   </article>`).join('')}</div>
   <footer><span>トレーニングは記録対象外</span>${pager(page,missions.length,3)}${primary('back','戻る')}</footer>`
}
export function settingsPage(p:Profile,tab=0) {
  const c=p.controls
  const slider=(key:string,text:string,value:number,min:number,max:number)=>
    `<label>${text}<input name="${key}" type="range" min="${min}" max="${max}" value="${Math.round(value*100)}"><output>${Math.round(value*100)}%</output></label>`
  const toggle=(key:string,text:string,value:boolean)=>`<label>${text}<input type="checkbox" name="${key}" ${value?'checked':''}></label>`
  const tabs='<div class="tabs">'+['基本','戦闘補助','ボタン'].map((name,i)=>command('settingsTab',name,i===tab?'active':'',String(i))).join('')+'</div>'
  const basic=`<section>
      <h3>サウンドと画質</h3>
      ${slider('volume','音量',p.volume,0,100)}
      ${toggle('cue','パリィ予告音',c.cue)}
      <label>画質<select name="quality">${(['auto','low','high'] as const).map((q,i)=>`<option value="${q}" ${q===p.quality?'selected':''}>${['自動','軽量','高画質'][i]}</option>`).join('')}</select></label>
      ${slider('effects','エフェクト量',c.effects,25,100)}
    </section>
    <section class="key-guide">
      <h3>基本操作</h3>
      <p>左で移動、空き領域をドラッグして視点変更。右の顔で交代。</p>
      ${[['WASD','移動'],['J','攻撃・反撃'],['K / E / R','技1・2・3'],['1 / 2','交代'],['Space','回避'],['L','ガード'],['H','回復薬'],['Q','照準'],['Esc','中断']].map(([k,txt])=>`<span><kbd>${k}</kbd>${txt}</span>`).join('')}
    </section>`
  const assist=`<section>
    <h3>交代と攻撃</h3>
    <label>交代方式<select name="simple"><option value="0" ${!c.simple?'selected':''}>直接交代</option><option value="1" ${c.simple?'selected':''}>簡単交代</option></select></label>
    ${toggle('approach','近接攻撃の接近補助',c.approach)}
    ${toggle('aim','攻撃方向を自動補正',c.aim)}
    <p>簡単交代は顔1つで A → B → C の順に交代。</p>
   </section><section>
    <h3>視点と移動</h3>
    ${toggle('locked','開始時にロックオン',c.locked)}
    ${slider('camera','カメラ感度',c.camera,40,200)}
    ${slider('shake','画面の揺れ',c.shake,0,100)}
    ${slider('sensitivity','スティック感度',p.sensitivity,50,150)}
   </section>`
  const pad=`<section><h3>操作ボタン</h3>
    ${slider('buttonSize','大きさ',c.buttonSize,80,120)}${slider('opacity','不透明度',c.opacity,35,100)}
    ${primary('arrange','配置を編集')}
   </section><section><h3>交代の合図</h3>
    <p>白い光はクイックリレーの合図。消費が300 PTに達すると、顔の金枠と ⇄ が点灯する。</p>
    <p>金の二重円が重なったら、敵に攻撃を当ててパリィ。ジャスト回避の直後は光る通常攻撃で反撃。</p>
    <p>3つのマークは編成順。15秒以内に全員が攻撃を当てるとトリプルリレー。</p>
   </section>`
  return `${heading('設定','OPTIONS',tabs)}<div class="settings">${[basic,assist,pad][tab]}</div>
   <footer><a href="${url('licenses/credits.html')}" target="_blank" rel="noopener">素材クレジット ↗</a>${primary('back','決定')}</footer>`
}
export function resultPage(s:State,isBest:boolean,stored:boolean) {
  const won=s.outcome==='win'
  const test=s.options.training||s.options.tutorial
  return `<div class="result ${won?'won':'lost'}">
    <span class="en">${won?'QUEST CLEAR':'QUEST FAILED'}</span>
    <h2>${won?'討伐成功':'討伐失敗'}</h2>
    <h3>${monsters[s.b.id].name}　${s.field.name}</h3>
    <div class="times"><b class="en">${fullTime(s.elapsed||s.time)}</b>
      ${test?'練習・記録対象外':!stored?'保存不可':isBest?'自己ベスト':''}
    </div>
    <p>交代 ${s.turn}　クイック ${s.quickCount}　強化 ${s.terminalCount}　トリプル ${s.tripleCount}　パリィ ${s.parries}　崩壊 ${s.downs}</p>
    <nav>${small('title','back','タイトル')}${small(test?'train':'quests','quest',test?'訓練設定':'クエスト選択')}${primary('retry','再挑戦')}</nav>
  </div>`
}
