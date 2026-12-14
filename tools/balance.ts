/** Headless full-fight runs: all player decisions are submitted through Battle.step.
 * No state edits, cooldown manipulation, direct damage calls or shortcuts to skills. */
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import {Battle} from '../src/core/battle'
import {skillView,type Key} from '../src/core/player'
import {distance} from '../src/core/math'
import {characters,monsters} from '../src/registry'
import type {Action,Input} from '../src/types'

const teams=[
  ['greatsword','flare','reaper'],
  ['flare','greatsword','tachi'],
  ['sniper','reaper','tachi'],
  ['tama','mimic','greatsword'],
  ['tachi','prankster','flare'],
  ['reaper','sniper','mimic'],
  ['mimic','tachi','tama'],
  ['prankster','greatsword','sniper'],
  ['prankster','sniper','tama'],
]
const seeds=[3,23,131,509,1021]
const windows:Record<string,[number,number]>={boarscissor:[40,55],measurpent:[60,85],bridamander:[80,120]}
const ids=Object.keys(windows)
const maxFrames=240*60
const trim=(n:number)=>Math.round(n*100)/100

function bot(game:Battle,cautious:boolean){
  let next=0,lastTurn=-1,lastSwap=0,waitStamina=false,guard=false,defended=false
  let hold:Action|undefined
  let release=0,initialPoints=1000
  let dodges=0,guards=0
  function decide():Input{
    const {s,player}=game, {p,b,time:t,points:pt}=s
    const part=player.target(p)
    const d=distance(b,p),gap=distance(p,part)-part.r
    const out:Input={x:0,z:0,look:0,pressed:[],held:[]}
    const move=(angle:number)=>{out.x=Math.sin(angle);out.z=Math.cos(angle);return out}
    const toward=Math.atan2(part.x-p.x,part.z-p.z)
    const centre=Math.atan2(b.x-p.x,b.z-p.z)
    const press=(action:Action,seconds=0)=>{
      out.pressed.push(action)
      hold=seconds>0?action:undefined;release=t+seconds
      if(hold)out.held.push(hold)
      next=t+.1
      return out
    }
    const ready=(k:Key)=>!skillView(s,k).disabled
    if(lastTurn!==s.turn){
      lastTurn=s.turn;lastSwap=t;hold=undefined;guard=false;initialPoints=pt
    }
    if(b.stage!=='windup'&&b.stage!=='active'){defended=false;guard=false}
    const wind=b.stage==='windup'?b.duration-b.timer:Infinity
    const threat=(wind<.79||b.stage==='active')&&!['black','shield','vow'].includes(b.attack)
    if(threat&&!defended&&p.invincible<=0&&p.stamina>=20&&wind<.155&&!s.pending&&
       (!player.frame||p.pose==='charge'&&p.id!=='sniper')){
      if(player.frame){defended=true;dodges++;move(centre+1.51);return press('dodge')}
      defended=true
      if(cautious||p.id==='mimic'||b.duration>1.16||s.turn%3===1||b.id==='measurpent'||b.attack==='combo'||b.attack==='rings'){
        guard=true;guards++;return press('guard',.3)
      }
      dodges++;move(centre+(s.turn%2?1:-1)*Math.PI/2);return press('dodge')
    }
    if(guard&&threat&&!player.frame&&p.stamina>10&&p.invincible<=0){
      out.held=['guard'];return out
    }
    if(hold&&t<release&&player.frame)out.held=[hold]
    else hold=undefined
    if(player.frame){
      if(p.pose==='charge'&&gap>1.47)return move(toward)
      return out
    }
    if(t+1e-7<next)return out
    if(cautious){
      // Conservative fallback for difficult matchups in --sweep. When
      // telegraphs overlap choose safe spacing before committing a long move.
      if(s.contract>0&&d<4.62&&wind>.42)return move(centre+Math.PI)
      if(s.contract>0&&d>9.47&&wind>.42)return move(centre)
      if((b.attack==='aisle'||b.attack==='bouquet'||b.attack==='kiss')&&b.stage==='windup'&&wind>.26)return move(centre+1.58)
      if(b.stage==='windup'&&wind>.22&&b.attack!=='vow'&&b.attack!=='black'&&b.attack!=='shield')return move(centre+1.48)
    }
    if(p.hp<=88&&p.potions>0&&(b.stage==='recovery'&&b.timer<.58||wind>1.63&&Number.isFinite(wind)||b.stun>1.5))return press('potion')
    if(threat&&p.stamina>=20&&wind<.79){
      if(wind>.19&&b.id!=='measurpent'&&b.attack!=='rings'&&b.attack!=='finale')return move(centre+1.42)
      return out
    }
    if(b.stage==='active'&&threat&&p.invincible===0&&p.stamina>10){
      if(!guard){guard=true;guards++;return press('guard')}
      out.held=['guard'];return out
    }
    if(p.stamina<22)waitStamina=true
    if(p.stamina>53)waitStamina=false
    if(s.contract>0&&d<4.11)return move(centre+Math.PI)
    if(s.contract>0&&d>9.93)return move(centre)
    if(waitStamina)return move(centre+1.61)
    if(b.shield>0&&gap<2.5)return move(centre+1.54)
    switch(p.id){
      case 'greatsword':
        if(gap>2.7&&gap<5.9&&ready('sub')){move(toward);return press('sub')}
        if(gap>2.2)return move(toward)
        if(pt>0&&ready('main')&&(pt>=125||t-lastSwap>5)&&wind>1.5)return press('main',pt>=300?1.29:.63)
        break
      case 'flare':
        if(gap>2.08)return move(toward)
        if(pt>=250)return press('main')
        if(ready('third'))return press('third')
        if(!ready('attack')&&gap>1)return move(toward)
        break
      case 'sniper':
        if(ready('third')&&!s.analysis)return press('third')
        if(cautious&&!s.team.includes('reaper')){
          if(d<5.97)return move(centre+Math.PI)
          if(d>8.2)return move(centre)
          if(player.vars.empty&&ready('main'))return press('main')
          if(ready('main')&&pt>=150&&pt<310)return press('main',2.5)
          if(pt>=310&&ready('sub'))return press('sub')
          return press('attack')
        }
        if(s.team[(s.index+1)%3]==='reaper'&&ready('sub')&&(pt>380||t-lastSwap>3))return press('sub')
        if(['tama','prankster'].includes(s.team[(s.index+1)%3])){
          if(pt>=162&&ready('main')&&wind>1.42)return press('main',3.08)
          if(d<5.75)return move(centre+Math.PI)
          return press('attack')
        }
        if(pt>=310&&ready('main')&&wind>2.8)return press('main',3.05)
        if(ready('sub')&&t-lastSwap>4)return press('sub')
        break
      case 'reaper':
        if(pt<525&&p.hp>61&&ready('sub'))return press('sub')
        if(gap>2.25)return move(toward)
        if(pt>=330||pt>0&&t-lastSwap>5)return press('main')
        break
      case 'tachi':
        if(gap>2.28&&gap<5.24&&ready('third'))return press('third')
        if(gap>2.12)return move(toward)
        if(pt>=200)return press('main')
        break
      case 'mimic':
        if(pt>=100&&ready('main'))return press('main')
        if(pt>300&&!ready('main')&&t-lastSwap>2)return move(centre+1.32)
        if(gap>1.78&&gap<=4.8&&ready('third'))return press('third')
        if(gap>1.55)return move(toward)
        break
      case 'tama':
        if(gap>2.04)return move(toward)
        if(initialPoints<200&&pt>0&&p.status.includes('劇毒')&&ready('third'))return press('third')
        if(wind<1.2)return ready('sub')&&t-lastSwap<5.4?press('sub'):out
        if(ready('main')&&p.stamina>=22)return press('main',.77)
        if(t-lastSwap>5.7){
          if(pt>0&&pt<200&&p.status.includes('劇毒')&&ready('third'))return press('third')
          return move(centre+1.49)
        }
        if(!p.status.includes('劇毒')&&ready('sub'))return press('sub')
        return press('attack',.89)
      case 'prankster':
        if(gap>2.4)return move(toward)
        if(pt>=510&&b.stage==='windup')return move(centre+1.4)
        if(pt>=100&&ready('sub')){move(toward);return press('sub',2.45)}
        if(ready('third')&&wind<1.35)return press('third')
        if(wind<1.48)return press('attack')
        if(pt<100)return press('attack')
        return press('main',.93)
    }
    return ready('attack')?press('attack'):out
  }
  return {decide,stats:()=>({dodges,guards})}
}

function run(monster:string,team:string[],seed:number,cautious=false){
  const game=new Battle({team,monster,seed})
  const {s}=game
  const agent=bot(game,cautious)
  let input:Input={x:0,z:0,look:0,pressed:[],held:[]}
  for(let i=0;i<maxFrames&&!s.outcome;i++){
    if(i%3===0)input=agent.decide()
    game.step(input)
    input.pressed=[]
  }
  const damage=s.b.maxHp-s.b.hp, t=s.time
  assert.equal(s.options.infiniteHp,undefined)
  assert.equal(1000+s.pointsGained-s.pointsSpent,s.points)
  assert.equal(Object.values(s.totals).reduce((sum,n)=>sum+n,0),damage)
  return {monster,hp:s.b.maxHp,policy:cautious?'guard':'relay',team:team.join('>'),seed,result:s.outcome||'timeout',seconds:trim(t),damage,
    dps:trim(damage/t),gain:s.pointsGained,cost:s.pointsSpent,left:s.points,switches:s.turn,
    terminals:s.terminalCount,terminalsPerMinute:trim(s.terminalCount*60/t),potions:5-s.p.potions,
    ...agent.stats(),finalHp:trim(s.p.hp),A:s.totals[team[0]],B:s.totals[team[1]],C:s.totals[team[2]]}
}
const median=(values:number[])=>{
  const v=values.slice().sort((a,b)=>a-b)
  return trim(v.length?(v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2:0)
}

type Row=ReturnType<typeof run>
function writeTable(path:string,rows:Row[]){
  writeFileSync(path,[Object.keys(rows[0]).join(','),...rows.map(r=>Object.values(r).join(','))].join('\n')+'\n')
}
function verifyLineups(){
  const roster=[...new Set(teams.flat())]
  const combos=roster.flatMap(a=>roster.filter(b=>b!==a).flatMap(b=>roster.filter(c=>c!==a&&c!==b).map(c=>[a,b,c])))
  assert.equal(combos.length,336)
  const attempts:Row[]=[]
  for(const id of ids){
    let remaining=combos
    for(const seed of [...seeds,...Array.from({length:45},(_,i)=>i+2000)]){
      remaining=remaining.filter(team=>{
        const row=run(id,team,seed,seed>=2000)
        attempts.push(row)
        return row.result!=='win'
      })
      if(!remaining.length)break
      if(seeds.includes(seed))console.log(id,seed,'uncleared:',remaining.length)
    }
    console.log(id,combos.length-remaining.length,'/',combos.length,'cleared. Remaining:',remaining)
  }
  writeTable('LINEUPS.csv',attempts)
}
if(process.argv.includes('--sweep')){verifyLineups();process.exit(0)}
function report(rows:Row[]){
  const wins=rows.filter(r=>r.result==='win')
  const get=(f:(r:Row)=>number)=>wins.length?median(wins.map(f)):'—'
  return [wins.length+'/'+rows.length,get(r=>r.seconds),get(r=>r.dps),get(r=>r.gain),get(r=>r.cost),
    get(r=>r.left),get(r=>r.switches),get(r=>r.terminalsPerMinute)]
}
const original:Record<string,number>={boarscissor:5000,measurpent:7500,bridamander:10000}
function measure(firstPass:boolean){
  return ids.flatMap(id=>{
    const registered=monsters[id]
    // Only swap the HP configuration before constructing the fight. Restore it
    // even if an assertion fails so other game instances see the release value.
    if(firstPass)monsters[id]={...registered,hp:original[id]}
    try{return teams.flatMap(team=>seeds.map(seed=>run(id,team,seed)))}
    finally{monsters[id]=registered}
  })
}
const prior=measure(true),results=measure(false)
writeTable('BALANCE.csv',results)
writeTable('BASELINE.csv',prior)
const text=[
  '# メガネリレー　戦闘バランス測定',
  '',
  '通常戦の Battle に入力を送り、全8人を含む9編成で3体に挑戦した。乱数シードは各5種（'+seeds.join('、')+'）。初期HPと調整後HPで各135戦、計270戦を測った。再測定は `npm run balance` で実行できる。',
  '',
  '## HPを決めた根拠',
  '',
  '初回は敗北も含めた各戦の実ダメージを経過秒で割り、その平均に目標時間の中央値を掛け、100単位に丸めた。実際の採用HPは各モンスターの定義に保存し、再計測では固定する。初回の全記録は [BASELINE.csv](BASELINE.csv) に残した。',
  '',
  '| 対象 | 目標秒 | 初期HP | 初回平均DPS | 計算上のHP | 採用HP | 調整後の勝利数 | 勝利時の中央値（秒） | 目標時間内の勝利数 |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
]
const line=(cells:(string|number)[])=>'| '+cells.join(' | ')+' |'
for(const id of ids){
  const first=prior.filter(r=>r.monster===id), rows=results.filter(r=>r.monster===id)
  const dps=first.reduce((n,r)=>n+r.dps,0)/first.length
  const [low,high]=windows[id]
  const hp=Math.round(dps*(low+high)/200)*100
  const inside=rows.filter(r=>r.result==='win'&&r.seconds>=low&&r.seconds<=high).length
  const summary=line([monsters[id].name,low+'〜'+high,original[id],trim(dps),hp,monsters[id].hp,...report(rows).slice(0,2),inside])
  text.push(summary);console.log(summary)
}
text.push('',
  '## 編成ごとの結果',
  '',
  '勝利数以外の欄は、調整後の勝利した試行だけを対象に求めた各項目の中央値。勝利がない欄は「—」で示す。各欄を別々に集計するため、表の中央値同士で差し引きしても残高と一致しない場合がある。全試行について開始1,000pt ＋ 獲得 − 消費 ＝ 残高を検証した。',
  '',
  '交代には計画的撤退を含む。終末技は発動回数を時間で割った毎分の値。勝敗・残HP・回復薬消費・回避とガードの入力数・各人のダメージ・ポイントなどの個別記録は [BALANCE.csv](BALANCE.csv) にある。A、B、Cは編成順の総ダメージを示す。')
for(const id of ids){
  text.push('','### '+monsters[id].name,'',
    '| 編成順 | 勝利数 | 秒 | DPS | 獲得pt | 消費pt | 残高 | 交代 | 終末技／分 |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
  for(const team of teams){
    const selected=results.filter(r=>r.monster===id&&r.team===team.join('>'))
    text.push(line([team.map(k=>characters[k].name).join(' → '),...report(selected)]))
  }
}
text.push('',
  '## 測定上の制約',
  '',
  '- 1秒60ステップでシミュレーションし、3ステップごとに移動、回避、ガード、攻撃、回復の入力を決定した。通常の被弾、残りスタミナ、5本の回復薬、クールタイム、状態異常、交代規則を適用する。戦闘開始から240秒で未決着として測定を打ち切る。',
  '- 自動操作はボスとの距離、予備動作の残り時間や技名、ボタンの使用可否を正確に取得できる。一方で、危険範囲を見極めたり攻撃を途中で切り上げたりする判断は単純。画面描画、実機での反応時間、視認性や操作の難しさは測っていない。',
  '- 例として、パチンコ少年は爆竹を長押しして早い交代を狙い、玉は劇毒の終了時に残高がゼロになるよう攻撃を控える。スナイパーは次が死神使いなら計画的撤退でポイントを供給する。別の戦術では同じ編成でも討伐時間が変わる。',
  '- 先頭がパチンコ少年の組み合わせでは、交代を急ぐと攻撃機会が減りやすい。全体中央値だけで編成差を判断せず、勝敗・時間・各人の総ダメージを併せて確認する。各5試行であり、勝利数を人間の勝率には換算できない。',
  '- `npm run balance -- --sweep` で全336編成を順番つきで各ボスと対戦させる。勝つまで各組最大50シードを試し、敗北・時間切れも含む記録を [LINEUPS.csv](LINEUPS.csv) に保存する。最初の5試行で倒せなかった組では防御を優先して射撃距離を調整する別の方針に切り替える。成功した組はそこで止めるため、この追加測定を難易度の推定には使わない。','')
// LINEUPS is generated separately. Its simple exporter restricts fields to
// IDs and numbers without quoting. Do not mix captures from different HP sets.
if(existsSync('LINEUPS.csv')){
  const [header,...raw]=readFileSync('LINEUPS.csv','utf8').trim().split('\n').map(row=>row.split(','))
  const rows=raw.map(row=>Object.fromEntries(header.map((name,i)=>[name,row[i]])))
  if(rows.every(r=>monsters[r.monster]?.hp===Number(r.hp))){
    text.push('## 336編成の討伐検証','',
      '各組の初戦は同じシード3で開始。敗北した組だけ別シードで再挑戦した。防御優先の欄は最初の5戦で勝てず、戦術を変更して勝利した編成数。試行回数は初戦を含む。','',
      '| 対象 | 初戦勝利 | 最終的に勝てた編成 | 防御優先 | 最多試行回数 | 延べ試行数 |',
      '| --- | ---: | ---: | ---: | ---: | ---: |')
    for(const id of ids){
      const fights=rows.filter(r=>r.monster===id),clears=fights.filter(r=>r.result==='win')
      const counts=new Map<string,number>()
      for(const r of fights)counts.set(r.team,1+(counts.get(r.team)??0))
      text.push(line([monsters[id].name,clears.filter(r=>r.seed==='3').length,
        new Set(clears.map(r=>r.team)).size+'/'+counts.size,clears.filter(r=>r.policy==='guard').length,
        Math.max(...counts.values()),fights.length]))
    }
    text.push('')
  }
}
writeFileSync('BALANCE.md',text.join('\n'))
