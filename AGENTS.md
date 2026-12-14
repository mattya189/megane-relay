# メガネリレーの開発

- このリポジトリ内で作業する。元の tarunru-hunt のブランチ、公開元、保存領域、オンラインサービスを変更しない。
- 仕様の入口は README.md、COMBAT_SYSTEM.md、ARCHITECTURE.md。新しい定義は create コマンドで雛形を作り、開発用で出撃・討伐を確認してから公開を判断する。
- src/registry.ts は自動生成される。変更は各ディレクトリの index.ts と tools/generate.mjs に入れる。ブラウザ用の遅延読込は src/registry.browser.ts と vite.config.ts。新しい処理を型だけで登録せず、実際に一度使うテストを追加する。
- 共有ptの書き込みは core/points、予約消化は core/switching に集約する。時間は秒、水平座標はメートル、前方は +Z。描画更新から戦闘判定を呼ばない。
- 弾と設置攻撃には発動時の所有者と turn を保持させる。新しい有効命中ごとにイベントIDを発行し、同じ命中を再処理する場合はIDを再利用する。ダメージと獲得量は一度だけ丸める。
- モデルは必要な3人と対象の敵、フィールドを読み込む。予兆の大きさと判定が一致するか訓練で確認する。追加素材には出典と許可範囲を記録する。
- 変更後は npm run validate:content、npm test、npm run build。UI・アセット変更は npm run test:ui と npm run test:pages も実施する。戦闘調整時は npm run balance の差分と失敗例を記録する。
- 設定と素材を含めて変更目的ごとにコミットし、CHANGELOG.md を更新する。機密情報、生成物、認証用ファイルはコミットしない。
