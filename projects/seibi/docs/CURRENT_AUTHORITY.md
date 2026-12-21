# Current Authority — seibi

## Figma — 2026-12-18 Human 開始

- **デザイン正本 fileKey: `ZlCNAyx5CAjZYlRX4xZjvJ`** — https://www.figma.com/design/ZlCNAyx5CAjZYlRX4xZjvJ/seibi
- PC ページ: `0:1` — https://www.figma.com/design/ZlCNAyx5CAjZYlRX4xZjvJ/seibi?node-id=0-1
- SP ページ: `71:460` — https://www.figma.com/design/ZlCNAyx5CAjZYlRX4xZjvJ/seibi?node-id=71-460
- **TOP 仕様書**（別ファイル）fileKey: `DIT9FW7ZPVrlI3GIf2LAHZ` — https://www.figma.com/design/DIT9FW7ZPVrlI3GIf2LAHZ/seibi_specification?node-id=0-1
- **ディレクトリマップ: 確定（Human 2026-12-18）** → 正本 `docs/DIRECTORY_MAP.md`
  - TOP はこのマップに無しでよい
  - 本番 `seibi.ac.jp` は気にしない（新 path のみ）
  - path は二重 `about_us/` なし（例: `about_us/summary/`）
- **お知らせ・RSS: 確定（Human 2026-12-18）** → 正本 `docs/NEWS_AND_RSS.md`
  - TOP「各学校のお知らせ」タブ = 外部 RSS（参考 Figma `Bs2bxmwQy1shV6PnbFgdVI` / `25481:807`）
  - `/school_news/` = 同 RSS の一覧 + ページャー。詳細は外部リンク
  - TOP「学園からのお知らせ」= WP 通常投稿（参考 Figma 同 file / `25481:796`）。一覧 path `/news/`
  - 小学校は feed 2本・ラベル名は共通

### 実装順（Human 2026-12-18）

Foundation（色・フォント・共通変数）のあと、この順。オリジナルテンプレートは指示があるまで作らない。

1. **parts** — PC `25271:1012` / SP `368:1516`
2. **お知らせ一覧** — PC `25323:567` / SP `371:1533`
3. **お知らせ詳細** — PC `25327:1252` / SP `14439:5120`
4. **最後に TOP** — PC `38:80` / SP `6009:1464`

parts や一覧で既にある見た目が TOP にもあるときは、作り直さない。実装済みをベースにし、TOP 用の差分だけ CSS を足す。

### ページ別 node

| ページ | PC | SP | 備考 |
|---|---|---|---|
| parts | `25271:1012` | `368:1516` | 最初 |
| お知らせ一覧 | `25323:567` | `371:1533` | `NEWS_AND_RSS.md` |
| お知らせ詳細 | `25327:1252` | `14439:5120` | 法人 `news` の単体。各学校 RSS の詳細は外部リンク |
| TOP | `38:80` | `6009:1464` | 最後。parts / 一覧をベースに差分だけ |
| オリジナルテンプレート | | | 指示待ち。作らない |

## Theme

- 正本 Theme: `theme/`（WordPress 上の theme 名 `seibi`）
- ベース: CODIA `f-codiaTheme-block-in-vite`（https://github.com/CODIA-Corp/f-codiaTheme-block-in-vite ）commit `5396074`（`origin/main` 2026-12-18）の `wp/wp-content/themes/codiatheme-block-in-vite-theme/` を取り込み。変えたのは `style.css` の Theme Name（`seibi`）と Vite 出力パス
- 書き方はベースに倣う。ベースの README の CSS 規則（変数 `--` / 個別 `--_`、HTML タグに直接スタイルを当てない、入れ子は擬似要素・状態・メディアクエリ等だけ、ファイル名 = ブロック名、PHP と HTML を分ける）
- Vite: 案件直下 `package.json` / `vite.config.mjs` / `vite-plugins/` / `src/images/`。`src/images/` → `theme/images/`
- 取り込んでいないもの: ベースの `docker/`（この repo の `runtime/wordpress/`）、FTP デプロイ workflow、サンプル記事 XML、`wp/php/php.ini`
- ベース Theme は学習・再利用の **サンプル**。納品の正本は今回の Figma。サンプル文言・画像・URLは本番表示しない
- CODIA サンプルの色・フォント・CSS・コードは保護不要。Figma に合わせて既存定義を直接修正し、不要サンプルは参照関係確認後に削除（jwsnj 同方針の Human 確定を本案件でも適用）
- 参照 Theme: `reference/`（編集禁止）
- 触ってはいけないファイル: まだなし（`guard.json`）

## Runtime / CMS

- ローカル: `.\wp.ps1 up seibi` → http://127.0.0.1:28010
- 初期データ: All-in-One WP Migration の `.wpress`（`f-codiaTheme-block-in-vite_wordpress/…20261218….wpress`）を取り込む
- ローカル管理画面ログイン（Human 2026-12-18・検証用に書き換え）:
  - ユーザー: `cadmin`
  - パスワード: `seibi-local`
  - メール: `seibi-local@example.invalid`
- 既存 CPT / taxonomy / field group: wpress 取込後に観測してここに書く。**ここに無いものは作らない**
- ページ path / slug は `docs/DIRECTORY_MAP.md` のみ。確認待ちの行は創作・確定しない

## Human が決めたこと

- 2026-12-18 slug `seibi`
- 2026-12-18 ベースは最新 `f-codiaTheme-block-in-vite` をコピーし theme 名を `seibi` に書き換え、Docker WP 検証環境へ入れる
- 2026-12-18 `.wpress` を Docker WP にインストール
- 2026-12-18 ログイン情報をローカル用に書き換え
- 2026-12-18 実装は **フォント・色などベース（Foundation）から**進める
- 2026-12-18 ディレクトリマップ確定（`DIRECTORY_MAP.md`）。TOP なしでよい／本番 URL 無視／path 修正版を正本にする
- 2026-12-18 各学校お知らせは RSS（TOP タブ + `/school_news/` ページャー）。学園からのお知らせは WP 通常投稿 `news`。feed URL 一覧は `NEWS_AND_RSS.md`
- 2026-12-18 実装順は parts → お知らせ一覧 → お知らせ詳細 → 最後に TOP。オリジナルテンプレートは指示待ち。TOP は parts / 一覧の実装をベースに差分 CSS だけ足す

## Runtime 実績（2026-12-18）

- `.\wp.ps1 up seibi` → http://127.0.0.1:28010 稼働
- `.wpress` 復元成功（AI1WM 7.114 + Unlimited 2.90）
- Theme `seibi` 有効（ベース SHA `5396074` を bind-mount）
- ログイン: `cadmin` / `seibi-local`（認証確認済み）。`eadmin` は `seibi-editor-local`
- スナップショット: `.local/snapshots/`（Git 外）

## READY / BLOCKED / NEXT（再開用）

- **BLOCKED**
  - なし。Figma はプラグイン側 MCP `plugin-figma-figma` で読む。Connect し直さない。session `3046dc01-e48f-4508-b844-6f7ea1834d1d`
- **DONE（2026-12-18）**
  - volume 内の旧 `codiatheme-block-in-vite-theme` を削除。稼働 Theme は `seibi` のみ
  - ディレクトリマップ確定／お知らせ・RSS 契約確定（`NEWS_AND_RSS.md`）
  - 実装順確定（parts → お知らせ一覧 → お知らせ詳細 → TOP）
- **DONE（2026-12-21 時点、`so` へマージ済み）**
  - Foundation、parts、お知らせ一覧、お知らせ詳細、TOP の骨格は入っている。最新は PR #975（スマホ大見出しの星の下 24px、アコーディオン同士 32px、QA 同士 24px。PC は見出し 32px、項目 20px）
  - 直前は PR #974（お知らせ詳細「一覧を見る」。PC 124px・線なし、スマホは線の前 72px + 線から 40px）
  - 部品・一覧・詳細・TOP は未完了。完了と言わない
- **残作業（2026-12-21 Human「記憶しといて」。ここから再開）**
  1. 引用。PC `0:1` と SP `71:460` に枠が無い。部品ページの「引用テキスト」はサンプルのまま。見本を発明しない
  2. スマホの設置校カード。小学校と短期大学の説明が 1 行多く折り返し、小学校カードは約 470px（見本 441px）。箱を広げない。`nowrap` や仮の改行を足さない
  3. ヒーローのキャプション字面が 360px の箱より約 14px 広い。字間を詰めない
  4. 縦書き英語（`history` など）が見本より数ピクセル長い。負の字間を使わない
  5. フッター全体 460px（見本 462px）。リンク帯 348px（見本 349px）
  6. スマホの沿革本文は字間 0。見本は 5% だが、5% にすると 2 行目が折り返す。0 のまま
  7. 重要なお知らせはキャプションの下の通常流れ。ヒーローに重ねない。ドットは見本の枠に無い
  8. ヘッダーに「設置校一覧」を足さない。パスが無い。フッターの「理事長メッセージ」「サレジアン教育」「予防教育法」「各校での取り組み」も足さない
  9. オリジナルテンプレートは作らない
  10. `/school_news/` はローカル DB の固定ページ 3387 のみ。DB ダンプはコミットしない
  11. `NEWS_AND_RSS.md` は小学校 2 本の統合を未決のまま。コードは日付で統合済み。文書は黙って変えない
  12. 部品ページの開閉は 2026-12-21 に PC で実測済み（閉じ高さ、開いた白ボタンと青のマイナス、ホバーは青 50% と白アイコン、QA の Q `#d55176` / A `#3c8fd5`）。画像ズームは以前の寸法合わせのまま。このセッションでは押し直していない
