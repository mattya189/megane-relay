# 素材の取り込みと配布

## まず出所を記録する

基準にした実装は [メガネハント 8361328 の game ディレクトリ](https://github.com/mattya189/tarunru-hunt/tree/8361328adf2fb819e4ac49a2c77e4297b15d771d/game)。本作のビルドは本作の `public/` だけを参照する。変更前のモデルを同名で更新する場合、解析レポートの SHA-256 と変更前のコミットを記録しておく。

| 対象 | 確認した出所 | 本作での扱い |
|---|---|---|
| 3 体の LOD1・眼鏡の人物写真 | 依頼者提供。本人・権利者の許可を得た上で公開リポジトリと GitHub Pages に掲載する旨を依頼者が確認 | 本作用に利用。写真ファイル単体でもアクセスできることに注意する。別用途への利用可否は個別に確認する |
| 戦闘コード・ハンター・平安廃墟・夜の石浜・音響 | 上記リビジョンのソースと公開素材。合成効果音の生成元は `game/tools/synthesize_sfx.py`。戦闘曲は Shadow Protocol | 依頼者の提供・移植範囲。元リポジトリに全素材へ一括適用するライセンス表示は見つかっていない。BGM や個々の音声には第三者向けの個別再配布条件を確認できなかった |
| 古代神殿跡地 | GLB 内の `asset.extras` と [帰属表示](public/licenses/ancient-temple.txt) の双方で MMC Works 作 Ancient Temple Modular Kit、CC BY 4.0 を確認 | 作者・原典・ライセンス・レイアウト変更や画像圧縮の履歴を公開物に同梱する |
| Three.js / meshoptimizer | 各パッケージの MIT 表示 | [Three.js](public/licenses/three.txt) と [デコーダ](public/licenses/meshoptimizer.txt) の著作権・許諾文を保持する |
| Vite と同梱コンポーネント | [Vite 配布物のライセンス](public/licenses/vite.txt) | 開発依存の更新時に同梱表示を見直す |
| Barlow Condensed 800 | The Barlow Project Authors・[SIL Open Font License 1.1](public/fonts/OFL.txt) | フォント本体とライセンスを併置する |

[ゲーム内の素材表示](public/licenses/credits.html) は開いたページから相対パスで各原文を参照する。新素材では作者名、原典 URL、ライセンス本文または個別許可の範囲、改変箇所、公開可能なファイルを確認してからこの一覧と同ページを更新する。`dev:true` はメニュー表示を制御する。`public/` のファイルは開発限定の定義からしか使わなくてもすべて公開ビルドへ入る。未許諾素材・秘密鍵は入れない。

## 取り込みと計測

1. Blender で実寸 1 m、上 +Y、前 +Z、足元 Y=0 に合わせてエクスポートする。アニメーションやシェイプキーの名前を保持する。外部ファイルを参照しない glTF 2.0 の GLB を作る。`EXT_meshopt_compression` は同梱デコーダで読める。
2. `public/models/{characters,monsters,fields}/` へ小文字の英数字、ハイフン、アンダースコアのファイル名で置く。一覧の透過 WebP は `public/thumbs/<id>.webp` に置く。既存リグの派生は `base` と同じ画像を使える。軽量な一覧から戦闘本体の GLB を一括ロードしない。
3. プロジェクト直下で下記コマンドを実行する。出力先の Markdown は上書きされる。機械処理には JSON 出力を使う。
4. GLB を差し替えたら、技ごとのクリップ名、図鑑のプレビュー、被弾判定、足元、出撃・再戦時の描画回数を確認する。開発用に作った全クエストの参照もチェックする。

```sh
npm ci
npm run inspect:glb -- --md MODEL_REPORT.md public/models/monsters/*.glb
node tools/inspect-glb.mjs public/models/characters/kogetsu.glb > /tmp/kogetsu.json
npm run validate:content
npm run typecheck
npm test
npm run build
```

[現行の 3 体のレポート](MODEL_REPORT.md) には、親子関係、クリップ秒数、最遠時刻、軸、接地候補、テクスチャ寸法、単一パスの描画負荷を記録した。Three.js のスキニング後の初期姿勢を測る。攻撃位置はアニメーションの途中で変化するため、初期境界箱は調整の出発点として扱う。画像展開のメモリ見積もりでは判別できなかった寸法を `unknownImages` に数える。KTX2 の圧縮後の占有量や実機のピーク負荷は別途測定する。

## 描画・リソースの扱い

- `src/visual/assets.ts` の `loadGLB` と `loadTex` に `models/monsters/xxx.glb` のようなパスを渡す。先頭のスラッシュや `public/` を含めない。GitHub Pages のプロジェクト名は `import.meta.env.BASE_URL` が解決する。
- フレアのように独立ノードが多いリグでは、可動部の親と材質を揃えてからバッチ化する。メジャーペントは `src/visual/measure-batch.ts` が格納時の小さいスケールを維持しつつ、各節の行列を頂点に割り当てる。元ファイルのメッシュ数とゲーム中のドローコールは区別する。
- 顔は `textures/face.jpeg` を共有する。`src/visual/hero-face.ts` は顔の起伏を持つメッシュの UV を投影し、輪郭の白い紙部分をシェーダーで除外する。元写真のピクセル位置に依存するので差し替え時には目と鼻、口の位置を前・横・斜めから確認する。ミミックでは箱の内側の頭部にだけ付ける。
- マテリアルの個体差は複製側に閉じる。`loadGLB` の複製はジオメトリとテクスチャのバッファを共有する。戦闘終了時には個別のミキサー・生成した形状・エフェクトを解放し、参照がなくなった元モデルは `trimAssets` で外す。
- LOD を追加するときは動作トラックと発光による予兆を残し、判定用ノードの名前と向きを全段階で揃える。圧縮前後の寸法と頭部位置を比較し、表示上のリーチと訓練での接触位置を確かめる。
