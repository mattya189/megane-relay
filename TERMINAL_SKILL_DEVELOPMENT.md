# 終末技の追加

終末技は `src/terminals/<id>/index.ts` の `TerminalDef` で動く。キャラクターは `terminal` から ID で参照する。キャラクターの通常技、交代条件、画面はそのままで、終末技だけ交換できる。

## 1. 追加例を試す

```sh
npm run create:terminal -- tide-ring --name 返潮環
npm run create:character -- tide-bearer --name 潮使い --base greatsword --terminal tide-ring
npm run validate:content
npm run dev
```

表示された開発 URL の末尾に `?dev=1` を付ける。潮使いを先頭にしてトレーニングに入る。開始 100 pt から溜め斬りをタップし、交代直後に次の仲間の通常攻撃を重ねる。終末技の単体確認でも、半径の内外でヒット数を比較する。

生成されるサンプルの要点は次の通り。

```ts
import type { TerminalDef } from '../../types'
import { pulse, terminalHit } from '../../core/terminal-skills'

export default {
  id:'tide-ring', name:'返潮環', dev:true,
  desc:'0.4秒後に半径4.5mの衝撃波を1回放つ。',
  duration:.95, color:0xa5eaff,
  update(g,t) {
    if (t.elapsed < .4 || t.seq) return
    t.seq++
    pulse(g, t, 'ring', 4.5, .45)
    terminalHit(g, t, 120, 4.5)
  }
} satisfies TerminalDef
```

`t.seq` は発生した攻撃の数として使える。判定の直前に進めると空振りでも処理が一度で終わる。`terminalHit` は敵のいずれかの接触円が半径内なら命中イベントを一度だけ発行する。敵の体節が複数重なってもダメージが増えない。

## 2. 発動から片付けまで

| 時点 | 実行箇所 | 守る条件 |
|---|---|---|
| 消費確定 | `src/core/points/index.ts` | 正の値から 0 へ減った消費だけが予約を作る。段階払いなら `spend(delta,name,total)` の第 3 引数に今回の技の実支払累計を渡す |
| 通常交代 | `src/core/switching/index.ts` | 最後の動作完了と交代 CT 終了を待ち、前任者の位置と向きでプールへ登録する。計画的撤退は終末技を起動しない |
| 時間更新 | `src/core/terminal-skills/index.ts` | `TerminalPool` が `elapsed` を秒で進め、`phase` を 0〜1 に正規化してから `update` を呼ぶ。終了時はプールへ戻る |
| 退場 | 戦闘終了処理 | `clear` で残留ユニットを除去する。独立したタイマーを登録するとリトライ後まで古い処理が残るため、必ず戦闘時間に同期する |

`t.owner` に交代前のキャラクター ID、`t.spent` に交代につながった技の実消費、`t.x`・`t.z`・`t.yaw` に残留位置と向きが入る。`g.s.p` は交代後の操作キャラクターを指す。描画用のモデルで敵の標的やチームの被弾判定を増やさない。終末技から `gain`、`spend`、`retreat` を呼ばない。`t.shot` や `t.power` 以外の内部状態を増やすときは、型とプール再利用時の初期化も合わせる。

## 3. 既存の実装を選ぶ

| 型 | 実装例 | 調整箇所 |
|---|---|---|
| 軌道に沿う攻撃 | `greatsword` | `closeIn` で接近し、回転角と刃先の位置を基準に毎周 1 回まで判定 |
| 直進する弾 | `flare` | 初回に向きを決める。`t.shot` に現在位置を保持し、命中時に持続を短くする |
| 消費比例 | `reaper` | `round(t.spent × 0.6)` を 600 で制限し、累積丸めの差を 8 回払う |
| 拘束 | `prankster` | `flashResist` と 14 秒の再発動減衰。停止だけを付与する |
| 仲間の攻撃を補助 | `sniper` | `chain` と `stacks` を敵戦闘状態へ渡す。起爆から次の起爆を再帰させない |
| 自傷 | `tama` | 0.8 秒で共有 HP を 6.5 減らす。無限 HP の訓練中を除く。残り HP 6.5 以下も試す |
| 異なる動作の連続 | `mimic` | 時刻・威力・半径・演出を組にし、`t.seq` で次の発生を選ぶ |
| 高速連撃 | `tachi` | 5 回の小技と仕上げを別々に扱う。変更時は `src/visual/hero.ts` の姿勢と同期する |

支援技の状態が終末技の退場後も続く場合は、持続を `State` 側で管理する。次の戦闘の `initialState` で消え、重複時の延長・上書きルールが一意になることを確かめる。

## 4. 検証と公開

- 交代後すぐに後任が回避・攻撃できるか、残留中に被弾しても HP が二重に減らないかを見る。
- 空振り、敵が射程を横切った場合、複数の体節に重なった場合、討伐直前、敗北直前、連続の訓練起動で回数と時間を記録する。
- 訓練の獲得履歴に終末技名が含まれないことを確認する。獲得・消費の同期には `src/core/points` を使う。
- `npm run typecheck`、`npm run validate:content`、`npm test`、`npm run build` の順に通す。通常公開時は終末技と利用するキャラクター双方の `dev:true` を外す。
