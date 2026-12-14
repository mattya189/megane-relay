# 操作キャラクターの追加

`src/characters/<id>/index.ts` に基本情報を置く。`combat.ts` が操作と戦闘、`rig.ts` が描画を担当する。前者は `tools/generate.mjs` が自動登録し、後者は Vite が選択時に読み込む。既存と同じリグや戦闘処理は `base` で再利用できる。

## 最小の追加例

```sh
npm run create:character -- dawn --base greatsword --name 暁の大剣
npm run validate:content
npm run dev
```

生成した `src/characters/dawn/index.ts` は、大剣の獲得倍率を 1.1 倍にしたテストキャラ。起動 URL の末尾に `?dev=1` を付けて、チーム編成・図鑑・トレーニングで表示を確認する。通常の URL には出ない。`src/registry.ts` は自動生成される。ファイルやディレクトリを増やしたときは `npm run generate` を再実行する。

### 新技を 1 つ付ける

次の例では大剣の固有技の 1 つを、70 pt の踏み込み攻撃にする。`src/characters/dawn/index.ts` を次の内容にする。`character.gain` と技の `gain` は積で適用する。`type` が表示分類、`cost` と `gain` が計算用の値となる。

```ts
import type { Character } from '../../types'
import base from '../greatsword/index'

export default {
  ...base, id:'dawn', name:'暁の大剣', base:base.id, dev:true,
  role:'支援型', gain:1.1, speed:6.5, terminal:'greatsword',
  desc:'70ptで踏み込み、命中時に敵へ与えた実ダメージの55%を回収。',
  combo:['踏み込み → 通常攻撃で追撃斬り'],
  skills:{
    ...base.skills,
    third:{name:'朝焼け', type:'free', cost:70, gain:.5, cd:5,
      desc:'4m先まで踏み込む。命中でポイントを取り戻す。'}
  }
} satisfies Character
```

`src/characters/dawn/combat.ts` は専用の `Kit` を優先し、それ以外の入力を大剣の処理へ委譲する。次のコードでは `view` と `run` が同じ設定を参照するため、技ボタンと実消費の表示が一致する。

```ts
import type { Kit } from '../../core/player'
import original from '../greatsword/combat'

export default {
  ...original,
  view(c, key, v) {
    if (key !== 'third') original.view(c, key, v)
  },
  run(c,key) {
    if (key !== 'third') return original.run(c,key)
    const skill = c.data.skills.third
    const cost = skill.cost ?? 0
    if (c.meter < cost || c.cooldown(key) > 0) return
    const source = c.source(key, skill.name)
    c.g.spend(cost, skill.name)
    c.lock(key)
    c.swing(
      {windup:.26, active:.17, recovery:.38, lunge:0, damage:80},
      source, 2.6, 0xff862e, {travel:4}
    )
  }
} satisfies Kit
```

### どこに何を書くか

| 設定 | 役割 |
|---|---|
| `id` | フォルダと同名。小文字英字から始め、残りは小文字英数字・`_`・`-`。キャラとモンスターで別の ID を使う |
| `role`・`desc`・`combo` | 役割は任意の短い文字列。図鑑や詳細で派生条件を説明する |
| `skills.attack/main/sub/third` | 通常・大ボタン・小ボタン 2 つ。`type` は `gain`・`cost`・`free`。`cd` は秒 |
| `base` | 既存の元キャラ 1 体の ID。キット、リグ、規定サムネイル、既存の距離・危険度補正を引き継ぐ。派生から別の派生を重ねる指定は検証で拒否する |
| `terminal` | `src/terminals/<id>/index.ts` を参照。[終末技の追加手順](TERMINAL_SKILL_DEVELOPMENT.md) で新設できる |
| `model`・`thumb` | `public/` からの相対パス。手続き生成のキャラは GLB を省略できる。専用リグでは使用する GLB と登録したパスを揃える |
| `skins` | スキン ID の配列。既存には `standard` と `alt` がある。独自の見た目はリグ側で選択された ID から構築する |
| `dev`・`hidden` | `dev:true` で開発カタログ限定。`hidden:true` で一覧に出さない。どちらも配布ファイルへのアクセス制御には使わない |

## 戦闘の約束

- `view` は表示名・使用可否・必要 pt の見積もりだけを変更する。ヒット、消費確定、CT 開始は `run` が担う。`c.lock(key, 秒)` はキャラ別の再使用可能時刻を記録する。控えに回っても時計が進む。
- `src/characters/policies.ts` には閾値、チャージ別の累積支払量、残量が 1 発分に満たないときの処理がある。追加時も `c.g.spend` に確定額を渡す。チャージは各段階の **累計の差** を渡し、フレームごとに切り捨てない。
- `c.source` は技所有者と交代世代を保存する。飛び道具と設置技は発射時の情報をクロージャーに残す。後から `c.p.id` を読み直すと射手が後任になってしまう。`c.task` は継続時に true、終了時に false を返す。`c.projectile` は前回位置と次の位置の線分で衝突を検査する。
- 1 回の命中につき `c.hit` は 1 回。複数部位への重複や毎フレームの接触は `swing` のローカルなヒットフラグ、複数段は `tachi/combat.ts` のように命中済みの段番号で管理する。`c.hit` の戻り値は防御・残り HP を反映した実ダメージ。
- 固有処理では `Kit.guard`・`evade`・`parry`・`status` を使える。持ち越すキャラ別の値は `c.vars`、チームで共有する状態は `State` に置く。回復や獲得に伴うポイント変更は `c.g.gain` に集約する。

## 専用の外見

[取り込み手順](ASSET_GUIDELINES.md) に従い、GLB の前方を +Z、足元を Y=0 にする。身長は既存ハンターの約 2 m を目安にする。新しいリグは `src/characters/dawn/rig.ts` に次の形で追加できる。新規モデルとサムネイルは `index.ts` にも登録する。

```ts
import type { Texture } from 'three'
import { AnimationMixer } from 'three'
import type { HeroRig } from '../../visual/hero'
import { loadGLB } from '../../visual/assets'
import { makeFace } from '../../visual/hero-face'

export default async function rig(portrait:Texture, skin:string):Promise<HeroRig> {
  const {scene:root, animations} = await loadGLB('models/characters/dawn.glb')
  const head = root.getObjectByName('Head')
  if (!head) throw Error('Head ノードがありません')
  const face = makeFace(portrait,.14,.19,.13)
  face.position.set(0,.12,.055)
  head.add(face)
  const mixer = new AnimationMixer(root)
  const actions = new Map(animations.map(a => [a.name, mixer.clipAction(a)]))
  const alt = root.getObjectByName('AlternateCape')
  if (alt) alt.visible = skin === 'alt'
  let last = ''
  return {root, pose(dt,a) {
    const clip = a.clip ?? (a.pose === 'run' ? 'Walk' : 'Idle')
    if (clip !== last) {
      mixer.stopAllAction()
      const action = actions.get(clip) ?? actions.get('Idle')
      action?.reset().play()
      last = clip
    }
    mixer.update(dt)
  }}
}
```

`Head`、`Walk`、`Idle` はサンプル上の名前。実データの骨・クリップに合わせ、攻撃・被弾・回避・`terminal` の姿勢を追加する。専用顔の元メッシュがあれば重なる部分だけ非表示にする。専用モデルを用意したら `CHROMIUM_PATH=/usr/bin/chromium node tools/thumbs-heroes.mjs dawn` を実行し、`thumb:'thumbs/dawn.webp'` を明示すると、512×512 の透過 WebP を一覧に使える。

## 検証

```sh
npm run generate
npm run validate:content
npm run typecheck
node --import tsx --test tests/content.test.ts
npm test
npm run build
```

訓練で新キャラの A・B・C 各位置、0 pt、必要額の前後、満タン、交代入力の直後、被弾中、短押しと長押しを確認する。朝焼けの例では 69 pt で禁止、70 pt で消費後も続投、71 pt で残り 1 pt と実ダメージに応じた獲得を確認できる。公開対象から開発限定の終末技を参照すると検証で失敗する。両方を同時に公開へ切り替える。

## 自由交代と技ごとの受付時間

`relay` に移動補正 `pace`、通常攻撃 `normal`、固有技 `technique`、始動技 `entry`、回避反撃 `counter`、先読みする音 `sounds` を設定する。既存の定義を継承した場合は、必要な部分だけ上書きする。始動技と反撃は `src/core/arts.ts` の動き、クリップ、威力、距離、段数、色、音声を組み合わせる。

`skills` の各技で `assist`（m）、`parryRange`（0で不可）、`posture`、`gainCap`、`stop`（秒）、`impactColor`、`impactSound` を上書きできる。時間は `windows` の attack、skill、dodge、guard、swap、move、quick に動作開始からの秒数を指定する。発射を伴う技は `c.start` の release に最後の発射時刻を渡し、`c.source` を生成してから全弾の間で共有する。発射済みの攻撃を `c.task` に渡し、交代前後で命中と支払いが重複しないことを確認する。
