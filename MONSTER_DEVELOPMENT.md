# モンスター・フィールド・クエストの追加

`src/monsters/<id>/index.ts` で `Monster` を既定エクスポートする。`src/monsters/controller.ts` が戦闘を進め、各モンスターの `Species` が技の選択、動作、身体の位置、攻撃の成立を決める。描画は `src/visual/boss.ts` で扱う。ゲームの当たり判定を WebGL の描画フレームから分離しているため、ブラウザと Node の検証で同じ戦闘時計を使える。

## 1. 開発用に 1 戦増やす

```sh
npm run create:field -- dusk --base heian --name 黄昏の庭
npm run create:monster -- chime --base bridamander --field dusk --name 夕鐘竜 --manual
npm run create:quest -- last-bell --monster chime --field dusk --name 鐘の音を追え
npm run validate:content
npm run dev
```

3 つとも `dev:true` を付けて生成される。起動 URL に `?dev=1` を付けて、図鑑、クエスト、トレーニングを確認する。`--manual` は `quest:false` を指定するオプション。省略すると `Monster.id` をクエスト ID として 1 戦が自動生成される。別のクエストを入れる場合は重複しない ID が必要。

| 設定ファイル | 初期状態 | 調整する内容 |
|---|---|---|
| `src/fields/dusk/index.ts` | 平安廃墟の GLB を使い、背景・霧・光色を調整 | `model`、`scale`、`radius`、`square`、`sky`・`ground`・`sun`・`light` |
| `src/monsters/chime/index.ts` | ブライダマンダーの攻撃とリグを継承。HP は元の 85% | `model`、`thumb`、`hp`、`speed`、`radius`、`stars`、`field`、`flashResist`、`ability`、`attacks`、`behavior` |
| `src/quests/last-bell/index.ts` | 夕鐘竜を黄昏の庭に出す | `monster` と `field` をそれぞれ ID で参照。モンスターの通常出現地と異なるフィールドでも設定可能 |

`base` は元定義 1 体の ID に揃える。開発クエストだけ公開し、対象のボスやフィールドを開発限定のままにすると検証で停止する。`hidden:true` は一覧から除外する設定。`dev:true` のファイルも公開ビルドに含まれるため、未公開素材の保護には使えない。

## 2. 同じ身体で別の攻撃を試す

以下は `src/monsters/chime/index.ts` の置き換え例。既存モデルの頭・前脚・尾の接触円と歩行を利用し、鐘のモーションに外へ広がる衝撃波を同期する。まず 1 技で当たり判定を確認できるようにした例で、正式な敵の技数や難易度は別に調整する。

```ts
import type { Monster } from '../../types'
import type { Species } from '../../modules/attacks/timeline'
import { move } from '../../modules/attacks/spec'
import base from '../bridamander/index'

const behavior:Species = {
  weights(_g, cues) {
    return { chime: cues.d <= 8 ? 1 : 0 }
  },
  pose(c) {
    c.keyframe(.46, .77)
  },
  body:base.behavior.body,
  strike(c) {
    if (c.winding) {
      c.ring(c.start, 1.5, 0xffdb76)
      c.ring(c.start, 8, 0xffdb76)
    } else if (c.active) {
      const radius = 1.5 + 6.5 * c.u
      c.sound('shockwave')
      c.ring(c.start, radius, 0xffa83a, .6)
      c.hit(c.shell(c.start, radius, .6))
    }
  }
}

export default {
  ...base, id:'chime', name:'夕鐘竜', english:'CHIME', base:base.id,
  dev:true, quest:false, field:'dusk', hp:3600, stars:1, flashResist:.25,
  ability:'残響', desc:'鐘が鳴る前に懐へ入り、近づく輪を回避する。',
  attacks:[
    move('chime','夕鐘',28,1.2,.82,1.5,'Bells',
      '冠が光り、大小の輪が見える','半径1.5mから8mまで輪が広がる。')
  ],
  behavior
} satisfies Monster
```

`move` の引数は順に ID、表示名、基準ダメージ、予備動作秒、攻撃秒、後隙秒、GLB 内のクリップ名、予兆、図鑑説明。単体再生できる防御・契約などには 0 ダメージを使える。複数技になったら `behavior` を同じフォルダの `behavior.ts` に分ける。

### 実行順と攻撃範囲

| フック | 実装時の要点 |
|---|---|
| `weights(g,cues)` | 距離 `d`、角度 `angle`、境界までの `edge`、観測した退避・横移動・射撃・近接の傾向、交代からの経過をもとに技別の重みを返す。0 なら候補から除く。近距離で全候補が 0 のままにならないようにする |
| `prepare(c)` | 開始時の位置 `start` と目標 `target` を固定する。突進なら `c.plan(最大距離,余走距離)` で境界を考慮する |
| `pose(c)` | `w`・`u`・`r` はそれぞれ予備、発生、後隙の進行度。`keyframe` でインパクトを合わせ、`travel` で本体を移動させる |
| `body(b)` | 現在の姿勢から `b.parts` を世界座標 XZ の円で埋める。可動部を含め、最低 1 つは残す。形態変化で個数が減る場合は末尾の古い円を除去する |
| `strike(c)` | `disc`・`path`・`ring` が予兆。`circle`・`line`・`fan`・`shell` が接触テスト。`c.hit` が発生中の接触を段ごとに一度だけ処理する。多段は `c.hit(touched,'wave-2',20)` のように固有キーを付ける |
| `idle`・`chain` | 通常待機と移動時の動きを差し替えられる。黒婚中のコンボは `chain` で次の候補を指定できる |

`burn` は線分を覆う炎を残す。`once` は多重発火防止に使う。`c.sound` は発生区間で一度だけ鳴る。試験例のように簡単な技から始め、足元予兆の幅と判定幅に同じ値を渡すと調整しやすい。機種によって異なる描画 FPS や入力イベントを AI の選択条件にしない。

## 3. 新しい身体やアニメーション

[素材ガイド](ASSET_GUIDELINES.md) に沿い、`npm run inspect:glb -- --md intake.md public/models/monsters/chime.glb` で取り込み前に確認する。新規の身体には `base` を設定せず、`model` と専用 `behavior` を用意する。一般の GLB では前方 +Z、足元 Y=0 を基本とし、`b.pose` のクリップを `b.phase` に応じて再生する。

| 身体 | 参照コード | 調整方法 |
|---|---|---|
| 左右非対称二足 | `src/visual/boar-pose.ts`、`src/monsters/boarscissor/behavior.ts` | 右肩・手首・鋏の回転をローカル座標で与える。鋏の到達時刻と接触円の中心を同じ基準で変更する |
| 独立ノードの伸縮 | `src/monsters/measurpent/behavior.ts`、`src/visual/measure-batch.ts` | 収納中の節と伸びた節の位置を分ける。元の前方が +X のため XZ の射影も補正する |
| 四足と長い尾 | `src/monsters/bridamander/behavior.ts` | 尾の複数点と両前脚を追従させる。黒婚用の材質と発光ノードは `src/monsters/bridamander/rig.ts` で適用する |

`node src/monsters/bake.mjs` は蛇と竜の GLB から XZ の軌跡を再生成する。`tracks.json` はセンチメートル単位。新規モデルを同じ方式で追加する場合は、対象ノード、サンプル頻度、前方向変換、動作名を定義してから、`sample(b, tracks, radii)` の半径配列とノード順を一致させる。この専用処理は対象 2 体の連続 float 配列と線形補間を前提にしている。

### 新しい GLB の接触軌跡

別モデルの追加には汎用の `tools/bake-contacts.mjs` を使える。実際の `GLTFLoader`、Meshopt デコーダと `AnimationMixer` から、戦闘用の XZ データを出力する。次の例はメジャーペントの 3 点の軌跡を比較するためのコマンド。

```sh
node tools/bake-contacts.mjs public/models/monsters/measurpent.glb \
  body_03 neck_03 head:0.42,0,0 --front +X --steps 64 \
  --clip Strike --out /tmp/strike.json
```

左から順に各ノードの XZ が並ぶ。`head:0.42,0,0` は頭のローカル座標で X 方向に 0.42 m 先を指定する。前方向は `--front`、一様な表示倍率は `--scale` で合わせる。`--steps 64` は開始と終了を含む 65 点を出力する。固定の分割数を省略した場合は `--fps` で指定した頻度を使う。既定は 30 Hz。`--clip` は複数指定でき、省略時は全動作を出す。待機がない場合は初期姿勢を `Idle` として補う。新種用の `tracks.json` を書き出す際は判定に使う全ノードを指定し、サンプル点の配列順を必ず合わせる。上の 3 点だけの比較用ファイルで既存の軌跡全体を上書きしない。

### 既存クリップに動作を加える

`src/monsters/<id>/rig.ts` で `createRig` を名前付きエクスポートすると、その ID の GLB を開いた時だけ読み込まれる。既存種のリグを使う `base` を外した独立モデル向けの例。角度を初期値から毎フレーム再計算すると、停止・再開で回転が蓄積しない。

```ts
import type { Group } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import type { BossRig } from '../../visual/boss'

export function createRig(_root:Group, {scene}:GLTF):BossRig {
  const jaw = scene.getObjectByName('Jaw')
  if (!jaw) throw Error('Jaw ノードがありません')
  const rest = jaw.rotation.x
  return {
    pose(_dt,b) {
      const open = b.stage === 'windup' && !b.dead ? Math.min(1,b.timer/b.duration) : 0
      jaw.rotation.x = rest + open * .25
    },
    dispose() { jaw.rotation.x = rest }
  }
}
```

クリップ再生を全面的に自作する場合は `replaceClips:true` を返す。手続きで判定位置が変化する場合は同じ変位を `behavior.body` へ反映する。描画側のノード座標をそのまま衝突処理に渡すと、ヘッドレス試験と実画面で結果がずれる。

```sh
CHROMIUM_PATH=/usr/bin/chromium node tools/thumbs-monsters.mjs chime
npm run generate
npm run validate:content
npm run typecheck
node --import tsx --test tests/content.test.ts
npm test
npm run build
```

生成した WebP を使う場合は `thumb:'thumbs/chime.webp'` を明示する。モンスターを追加しても、既存の図鑑やクエスト画面の HTML を書き換える必要はない。

## 4. 出撃前の確認

- 訓練で敵の HP を固定し、技を 1 つずつ選ぶ。発生前、発生中、後隙の境界で正面・側面・背面から接近する。範囲外でもダメージを受ける場合は軌跡と半径を比較する。
- 自動 AI に戻し、近接中心と遠距離中心の編成で開幕、境界、交代直後、HP 50% 前後を試す。連携から抜けられる隙と AI が技を選べない時間を確認する。
- 通常討伐、失敗、再挑戦、訓練から撤退した際の予兆・設置物・音声・姿勢の消去を確認する。ダメージ推移、交代回数、獲得・消費、終末技回数を併記してから目標討伐時間へ HP を調整する。

## 崩壊・攻撃パリィ

`resolve` に耐久値 max、ダウン秒数 down、復帰後の耐性秒数 resist、パリィ対象となる技の ID 配列 parry、発生前の受付秒数 window、弾かれた後の硬直秒数 stagger、ダウン時の傾き tilt、技の後の待機秒数 rest を登録する。変身中のように崩壊で中断できない技は inviolable に列挙する。攻撃パリィは通常の防御でも対応できる直撃技から選び、予備動作を受付時間より長く取る。持続床に persistent、同じ攻撃の多段には共通の cast を指定する。

新しい敵を追加したら `npm run validate:content` と `npm test` で技 ID、予告開始、受付終了、耐性、ダウン後の復帰を確認する。訓練で実際のリング位置、視点、接触円も確認する。
