# 新規案件の開始手順（WordPress + Figma）

Status: **DRAFT → 運用しながら確定**（2026-12-18 seibi で初回適用）
Scope: この repo の `projects/<slug>/` に Figma 正本の WordPress 案件を新規で立てるとき。
Canonical 入口: `projects/README.md` §新しい案件。本書はその実行チェックリスト。

## Human が最初に渡すもの

| 必須 | 内容 |
|---|---|
| slug | 小文字・ハイフン可（`.\wp.ps1 new` と同じ規則） |
| Figma デザイン | fileKey / PC・SP のページまたは代表 node |
| Theme 源 | CODIA `f-codiaTheme-block-in-vite` 最新、または提供 Theme |

| あるとよい | 内容 |
|---|---|
| 仕様書 Figma | TOP / 実装指示など別ファイル |
| ディレクトリマップ | URL・固定ページ階層 |
| `.wpress` / DB 初期 | サンプル or 開発サーバーの移行データ |
| ローカルログイン方針 | ユーザー名・パスワード（未指定なら `cadmin` / `<slug>-local`） |

ディレクトリマップが後送でも **scaffold・Theme 取込・Foundation（色・フォント）は進めてよい**。URL やページ階層の確定・固定ページ量産だけ止める。届いたらすぐ `projects/<slug>/docs/DIRECTORY_MAP.md` に写し、本番 URL との差・空欄・二重 path は **確認待ち** として残す（勝手に閉じない）。

## Agent の実行順

```text
1. .\wp.ps1 new <slug>
2. CURRENT_AUTHORITY に Figma / Theme / Human 決定を書く
3. ベース Theme を theme/ へコピーし Theme Name・Vite パスを slug に書き換え
4. Docker WP: setup →（任意）.wpress 取込 → URL 置換 → ログイン書き換え → theme 有効化
   - volume に旧ベース Theme 名が残ったら削除（稼働は THEME_SLUG の bind-mount のみ）
5. ディレクトリマップ受領時: docs/DIRECTORY_MAP.md へ転記 + Authority 更新 + 矛盾を確認待ちに列挙
6. docs/frontend-foundation-preflight.md に従い色・フォント・素材から導入
7. マップ／仕様書の確定範囲で Header 以降（未確定 slug は創作しない）
```

手順・Authority・LEARNINGS は作業中に随時更新する（後追いでまとめて書かない）。

### 1. Scaffold

```powershell
.\wp.ps1 new <slug>
```

`projects/_template/` がコピーされ、空いたポート（既定は既存最大 +10）が `runtime.env` に入る。

### 2. Current Authority

`projects/<slug>/docs/CURRENT_AUTHORITY.md` に少なくとも:

- Figma fileKey / PC・SP
- Theme 名とベース commit SHA
- ローカル URL・ログイン
- Human 決定（日付付き）
- READY / BLOCKED / NEXT

他案件の色・余白・breakpoint・ACF をコピーしない。

### 3. ベース Theme（`f-codiaTheme-block-in-vite`）

1. ローカル clone を `origin/main` に揃える（または指定 SHA）
2. `wp/wp-content/themes/codiatheme-block-in-vite-theme/` → `projects/<slug>/theme/`
3. Vite: `package.json` / `vite.config.mjs` / `vite-plugins/` / `src/` を案件直下へ
4. 書き換え:
   - `theme/style.css` の `Theme Name: <slug>`
   - `package.json` の `name`（docker `wp:*` スクリプトは付けない）
   - `vite.config.mjs` の FullReload を `theme/**`
   - `vite-plugins/watch-and-convert.mjs` の `OUT_DIR` を `theme/images`
5. 取り込まない: ベースの `docker/`、FTP workflow、サンプル XML（この repo は `runtime/wordpress/`）

初回コミットで ACF JSON を含む場合はメッセージ末尾に `Human-Approved: acf-json`。

### 4. Docker WordPress

```powershell
.\wp.ps1 up <slug>
# 初回コア入れ:
# Git Bash 例（パスは環境に合わせる）
PROJECT=<slug> MSYS_NO_PATHCONV=1 ACF_PRO_PLUGIN_DIR=C:/htdocs/figma-ai-project/runtime/wordpress/.runtime/acf-pro-composer/wp-content/plugins/advanced-custom-fields-pro bash runtime/wordpress/scripts/setup.sh
```

`.wpress` がある場合:

1. All-in-One WP Migration（必要なら Unlimited）を検証環境へ入れる
2. バックアップを `wp-content/ai1wm-backups/` へ置き復元
3. `wp search-replace` で旧 URL → `http://127.0.0.1:<WP_PORT>`
4. 管理者をローカル用に更新（例: `cadmin` / `<slug>-local`）
5. `wp theme activate <slug>`（案件の `theme/` がマウントされていること）
6. `.\wp.ps1 snapshot <slug>`

メニュー・ACF 値・投稿は DB のみ。Theme を上げても移らない。

### 5. Foundation → 実装

正本: `docs/frontend-foundation-preflight.md`

1. Figma の色・フォント・Variables / Text Styles を採取
2. 既存 Theme の CSS 変数・font-face と対応表（`docs/DESIGN_FOUNDATION.md`）
3. 不足分だけ導入・実描画確認
4. その後 Header / Footer / 各ページ（ディレクトリマップと仕様書に従う）

着手前・完了前に `docs/agent-human-fb-weak-spots.md`。

## 他ドキュメントとの関係

| 文書 | 役割 |
|---|---|
| `projects/README.md` | 案件フォルダ契約・guard・閉じ方 |
| 本書 | **新規 1 案件を立てるときの手順** |
| `docs/wordpress-theme-intake.md` | Theme 受領スキャン |
| `docs/frontend-foundation-preflight.md` | 色・フォント先行 |
| `docs/agent-recurring-work-preflight.md` | 毎時／新チャット再開 |

## seibi での初回適用メモ（2026-12-18）

- slug `seibi` / port `28010`
- ベース SHA `5396074`
- `.wpress` 取込あり（AI1WM 本体と Unlimited の版合わせ必須。例: 7.114 + Unlimited 2.90）
- `setup.sh` は他案件の `COMPOSE_PROJECT_NAME` が残っていると誤ヒットする → `PROJECT` / compose 名を明示
- volume に残った `codiatheme-block-in-vite-theme` は削除済み
- ディレクトリマップ受領 → `projects/seibi/docs/DIRECTORY_MAP.md`（本番 path との差は確認待ち）
- Figma MCP は Agent `mcp_auth` だけでは不安定なことがあり、Cursor 設定 UI の再接続が必要な場合がある
- 不足・懸念は案件 Authority の BLOCKED / READY に残す
