# メガネリレー ｜ MEGANE RELAY

3人を編成する横画面のブラウザ用3D討伐アクション。共有ポイントを使い切ると、直前の技を出し切ってから自動交代する。前の仲間は終末技で援護を続ける。

## 最初の一戦

「討伐開始」から「交代の練習」を選ぶと、敵が攻撃しない状態で5段階の練習ができる。通常クエストでは最初から1000pt。すぐに交代したいならフレアを先頭にしてボアシザードの近くでフレアⅢを使う。飛び出す火球に次の仲間の攻撃を重ねよう。

| 操作 | キーボード | スマートフォン |
| --- | --- | --- |
| 移動 | WASD・方向キー | 左下スティック |
| 攻撃 | J | 斬撃などの攻撃ボタン |
| 主技 | K | 右下の大ボタン。溜め技は長押し |
| 固有技 | E、R または F | 右側の技ボタン2個 |
| 回避・ガード | Space、L | 回避・ガード |
| 回復・照準・中断 | H、Q、Esc | 薬・照準・一時停止 |
| カメラ | 画面ドラッグ | ボタン以外をスワイプ |

交代後3秒以内に攻撃を当てると1リンク。3回連続で成功すると「トリプルリレー」の追撃が発生する。失敗で失うのはリンクだけ。各キャラの技、派生、終末技、色違いは図鑑で確認できる。

## 起動

Node.js 24 と npm を使う。通常版は WebGL 2 対応ブラウザで開く。開発サーバーと公開用ビルドはいずれもこのプロジェクト内で完結する。

```sh
npm ci
npm run dev
```

公開用は `npm run build` の後で `npm run preview`。出力先は `dist/`。ローカルファイルとして開きたい場合は `npm run portable` で生成した `portable/Megane-Relay.html` をPCのブラウザで開く。単体版は全素材を内包するため初回のメモリと読み込み負荷が増える。スマートフォンには静的ホスト版を推奨する。

## 検証

```sh
npm run validate:content
npm run typecheck
npm test
npm run build
npx playwright-core install chromium
npm run test:ui
npm run test:pages
npm run test:heroes
npm run test:rigs
npm run portable
npm run test:portable
npm run balance
npm run balance -- --sweep
```

ブラウザは `CHROMIUM_PATH` で実行ファイルを指定できる。戦闘測定はゲーム本体と同じ60Hzの処理に入力を送る。測定条件・編成ごとの偏りは [BALANCE.md](BALANCE.md)、実機での未検証項目は [検証記録](VERIFICATION.md) に記載する。

## 追加開発

- [構成と移植元の対応](ARCHITECTURE.md)、[作業手順](AGENTS.md)、[戦闘仕様と技](COMBAT_SYSTEM.md)
- [キャラクター](CHARACTER_DEVELOPMENT.md)、[モンスター](MONSTER_DEVELOPMENT.md)、[終末技](TERMINAL_SKILL_DEVELOPMENT.md)
- [UI](UI_GUIDELINES.md)、[素材・許諾](ASSET_GUIDELINES.md)、[モデル解析](MODEL_REPORT.md)、[変更履歴](CHANGELOG.md)

通常画面から隠したサンプルはURLの末尾に `?dev=1` を付けると出現する。試験隊員を先頭に編成し、クエストの2ページ目の試験獣へ出撃できる。開発用の保存領域は通常用と分離している。

## GitHub Pages

公開対象は新規の `mattya189/megane-relay` のみ。元ゲームへの書き込みや実行時参照はない。原本の顔写真、3Dモデル、BGMを含むため、公開・再配布は許諾された範囲に限る。

既に作成済みの専用リポジトリでは Settings → Pages の配信元を GitHub Actions に設定する。main への push または手動起動で検証が走り、成功した出力だけを配信する。PRでは検証のみ行う。再公開には正常な版へ戻す新しいコミットを作る。

初回作成専用の `npm run publish:new -- --public` は GitHub CLI に所有者でログインし、未接続かつクリーンな main ブランチから明示実行する。公開リポジトリの新規作成・push・Pages設定を行うため、既存リポジトリには使用しない。配布用ソースZIPに同梱された履歴を展開する場合は、次のコマンドで独立した作業ツリーを復元できる。

```sh
git clone Megane-Relay.bundle megane-relay
cd megane-relay
git remote remove origin
```

この `origin` は上記手順で復元したローカルのバンドルを指す。既存のGitHub作業ツリーで実行しないこと。
