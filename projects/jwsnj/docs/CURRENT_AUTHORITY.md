# Current Authority

## Figma — 2026-12-11 Human 更新（最優先）

- **現行唯一のデザイン正本 fileKey: `GDdZXhlpKbjkcC2uRQjQah`** — https://www.figma.com/design/GDdZXhlpKbjkcC2uRQjQah/jwsnj
- Figma ページ: PC = `0:1` / SP = `263:12`（新ファイルのページ一覧で確認）。`778:1941` archive は現行実装対象にしない。
- **SUPERSEDED: `K3SANPVHIEerfYBQtM4lXF`**。旧ファイルを今後の実装・調査・QAの参照先にしない。過去の記録・素材 provenance は履歴としてのみ残す。旧 node ID を無検証で新ファイルへ流用しない。既存実装・素材は新正本との一致を再確認した場合に再利用する。
- Human 2026-12-11「新デザインでURL変わったから変えて前の見ないようにしてね」「デザインコースのデザイン来たから進めていって」。新コース PC/SP の実装開始を承認。旧コースの SP 未提示・旧デザイン基準・保留という記録は本指示に置き換える。旧オリジナルページの保留、新規ACF JSONの独立承認条件、既存の並行owner・実機QA・スケジュール条件はこの指示だけでは変更しない。

### 現行ページ別 node

| ページ | PC | SP | 備考 |
|---|---|---|---|
| TOP | `114:28` | `279:2136` | Human指定 |
| パーツ集 | `339:23` | `433:2015` | Human指定 |
| 記事一覧 | `390:666` | `478:2615` | Human指定 |
| 記事詳細 | `392:1279` | `480:3566` | Human指定 |
| **新コース紹介（幼児部）** | `664:4816` course_preschool | `825:3917` course_preschool_sp | PC Human指定、SPは新SPページのメタデータから特定 |

その他のメニュー・固定ページ・実装指示書・個別パーツ・OGPの過去node記録は下記の履歴を手掛かりに新ファイル内で再同定する。未確認の新デザイン値を確定扱いしない。

### 旧ファイルの node 記録（履歴のみ・参照禁止）

- 旧 fileKey（SUPERSEDED）: `K3SANPVHIEerfYBQtM4lXF`
- Figma ページ: PC = `0:1` / SP = `263:12`

#### 旧ページ別 node（2026-11-20 に Figma で名前を確認）

| ページ | PC | SP | 備考 |
|---|---|---|---|
| TOP | `114:28` topdesign | `279:2136` top_sp | |
| TOP 実装指示書 | `294:852` 実装指示_トップページ | — | hover と配置の指示。`docs/SPEC.md` に転記 |
| メニュー展開 | `599:2726` menu_open | `480:3954` menu_sp | PC はドロップダウン、SP はハンバーガー |
| パーツ集 | `339:23` parts | `433:2015` parts_sp | |
| 記事一覧（アーカイブ / カテゴリー一覧） | `390:666` archive | `478:2615` archive_sp | Human から届いた PC リンクは `339-23`（パーツ集）だった。要確認 |
| 記事詳細 | `392:1279` single | `480:3566` single_sp | |
| 固定ページ | `384:1046` page | `445:3245` page_sp | PC だけ SideNavigation `476:1741` あり |

**固定ページ共通シェル（Human 2026-12-15）:** `page.php` が正本（MV → 本文 → パンくず）。`search.php` / `404.php` / `templates/template-form.php` も同じ。`page.php` を直したらこれらも同じ差分で合わせる。コース等のオリジナルテンプレートは別。旧 `template-oneColumn.php` / `template-oneColumnWide.php` は削除済み。

**サイドバー付き固定ページ（Human 2026-12-25）:** サイドバーを出したい固定ページは `templates/template-sidebar.php`（表示名 `サイドバー付き固定ページ`）を使う。シェルは `page.php` と同じ MV → 本文 → パンくず。サイドバーは `sidebar.php` が、割り当て済みメニューから現在ページの親系統だけを動的に出す。通常の `page.php` と search / 404 / form にはサイドバーを出さない。
| コース紹介（下層） | `534:1282` course | なし | まだ作らない（Human 2026-11-20） |
| OGP | `294:1629` ogp | — | |

TOP の主なパーツ（PC）:

| パーツ | node |
|---|---|
| メインビジュアル画像 | `184:797` pic（MV `114:29` の中） |
| CTA | `134:823` cta |
| 重要なお知らせ | `114:349` Notice |
| Course | `114:635` course |


### Figma で読めなかったもの

- コメント: API が 0 件を返す（UNDETERMINED）。メインビジュアルのコメント（director.all）は Human が転記した（`docs/SPEC.md`）。ほかのコメントがあれば Human から聞く。

## Theme

- 正本 Theme: `theme/`（WordPress 上の theme 名 `jwsnj`）
- ベース: CODIA `f-codiaTheme-block-in-vite`（https://github.com/CODIA-Corp/f-codiaTheme-block-in-vite ）commit `f347c05` の `wp/wp-content/themes/codiatheme-block-in-vite-theme/` を 2026-11-20 に取り込み。変えたのは `style.css` の Theme Name だけ
- 書き方はベースに倣う（Human 2026-11-20）。ベースの README の CSS 規則（変数 `--` / 個別 `--_`、HTML タグに直接スタイルを当てない、入れ子は擬似要素・状態・メディアクエリ等だけ、ファイル名 = ブロック名、PHP と HTML を分ける）
- Vite（画像の WebP/AVIF 変換と自動リロード）は案件直下: `package.json` / `vite.config.mjs` / `vite-plugins/` / `src/images/`。`src/images/` の画像が `theme/images/` へ変換される
- 取り込んでいないもの: ベースの `docker/`（この repo の `runtime/wordpress/` を使う）、FTP デプロイ workflow（CODIA 開発サーバー向け）、サンプル記事 XML、`wp/php/php.ini`
- ベース Theme は学習・再利用のための **サンプル**。納品の正本は今回のFigma。Figmaに合うように既存を再利用・改修し、足りなければ追加する。サンプル文言・画像・URLは本番表示しない
- Human確定（2026-11-21）: CODIAのサンプル変数・CSS・コード・画像・文言・設定を保護する必要はない。Figma正本に合わせて**既存の共通定義・実装を直接修正**し、不要になったサンプル痕跡・重複token・互換overrideを参照関係の検証後に削除する。機能を壊さず、案件に必要な設計とWordPress契約は維持する。新規の`--jwsnj-*`を無条件に増やさず、既存tokenを適切に置換・統合する。
- 参照 Theme: `reference/`（編集禁止）
- 触ってはいけないファイル: まだなし（`guard.json`）

## CMS / ACF

- 既存 field group（ベース Theme の `theme/acf/json/`）: in_page_link / navigation_large / navigation_small / post_list / post_select / seo_setting / tag_setting / top_banner / top_notice / top_slider / visual_setting / visual_setting_post_type。加えて Human 承認済みの `group_jwsnj_top_*` と、コース内容 `group_jwsnj_course_preschool`。TOP の項目はまずこれらに合うか確認する。ここに無いものは Human に確認してから作る
- 既存 ACF ブロック: `theme/acf/blocks/`（customPostList / inPageLink / navigationLarge / navigationSmall / tabContainer / tabPanel）
- `docs/SPEC.md` に書いた TOP の編集項目は Human の指示（2026-11-20）。field 名・置き場所はベース Theme に合わせる
- 管理画面で作るもの: メニュー 3 つ（PC ヘッダー / SP ハンバーガー / フッター）、固定ページ
- 投稿タイプは通常投稿・固定ページで進め、**新しいカスタム投稿タイプを追加しない**（Human 2026-11-20）。CODIAのサンプル「イベント」投稿タイプと `event_cat` は `theme/inc/custom.php` で登録をコメントアウト。サンプルの関数は学習用に保持

## Human が決めたこと

- 2026-11-20 slug `jwsnj`、案件名 ニュージャージー
- 2026-11-20 文字サイズは rem。ベース Theme の書き方に倣う
- 2026-11-20 プラグイン一覧は `docs/SPEC.md`（Autoptimize は入れるが無効）
- 2026-11-20 **改訂実装順**: **Figma／既存テーマの全体調査 → カラー・フォント・画像/SVG・CSS変数・共通レイアウトの整理と導入・確認 → ヘッダー → フッター → 一覧ページ → パーツ集 → 詳細ページ → 固定ページ（サイドバー） → TOP（セクションごと）**。コース紹介はまだ。Foundationの確認正本は `docs/DESIGN_FOUNDATION.md`
- 2026-11-20 進め方: **1つの変更/コミット/PRは小さく管理**。1パーツ（TOPは1セクション）ごとを基本に、作業ブランチ→検証→コミット→push→安全なら`so`へマージ。ただし**毎時の作業回では複数の小さい単位を安全に進めてよい**。1時間に1単位の上限ではない。作業運用の反省・実行記録は `docs/WORKFLOW_LEARNING.md`
- 2026-11-20 コース紹介はまだ作らない
- 2026-11-20 サイトの時刻は日本時間（`timezone_string = Asia/Tokyo`）
- 2026-11-20 ディレクトリーマップを `docs/DIRECTORY_MAP.md` に確定
- 2026-11-20 ベース Theme は `f-codiaTheme-block-in-vite`。theme 名は `jwsnj`。Git に残す（ACF JSON 含む）
- 2026-11-20 PCのメニューは hover、SPのメニューはクリック/タップで開閉。高度な追加操作は現段階で過剰に作り込まないが、既存の操作性を壊さない
- 2026-11-20 `white-space: nowrap` はjwsnj実装では禁止。テキストは2〜3行への自然な折り返しを優先。文字拡大150〜200%の専用テストは不要（PC/SP/中間幅と長文は確認）
- 2026-11-20 URL等の未決事項は後日Human指示。勝手にslugや新しい投稿タイプを創作しない。影響しないところから先に進める
- 2026-11-20 **ローカルWordPressとブラウザの実機検証は現在利用できない（Human明示）**。`docs/DEFERRED_RUNTIME_QA.md` に `DEFERRED_ENV` として全件登録し、利用可能になった初回の作業でP0から優先実施。**現段階ではそれを理由にFigma/GitHubで進められるコード・静的QA・CI・PRを止めない**。環境が使えるまで毎時ローカル起動を繰り返さない

## 2026-11-23 Human-approved implementation unblocking (supersedes SVG-only hard stop)

- Human explicitly authorized proceeding with implementation while official Header/Footer SVGs are unavailable, using **development-only, clearly labeled, replaceable placeholders** where needed. This is **not** approval to invent production imagery, URLs, phone numbers, SNS, slugs, ACF or CPT values.
- Official SVG/logo export remains a separately tracked deliverable in Issue #524. Preserve source node, exact binary bytes, dimensions, SHA-256, rights, callsite and CI evidence before declaring final visual parity. Never commit temporary Figma asset URLs or overwrite Foundation-owned files concurrently.
- WordPress/browser/keyboard runtime QA remains **DEFERRED_RUNTIME_QA** in Issue #523. Static/CI checks do not imply runtime PASS. The Human permits independent source implementation to continue despite that deferral.
- Header/Footer source functionality, responsive/keyboard static checks, WordPress ownership and relevant CI must still be reviewed; any serious defect blocks dependent work. **Missing SVG bytes or deferred runtime QA alone must not halt unrelated, verifiable work.**
- The Human explicitly authorized moving toward the **parts catalog** after source-level Header/Footer quality review and phase transition documentation. This is a narrow exception to the older all-PASS phase gate, **not** permission to bypass unresolved functional or CMS blockers, or to start TOP/course/detail pages. Before implementing parts, read Figma parts PC `339:23` / SP `433:2015`, inspect Theme components and 10-point preflight, then make small CI-reviewed PRs. Track provisional vs final acceptance separately.
- If a scheduled prompt still says that every phase gate must PASS before any parts work, reconcile that stale launcher with this newer Human decision; do not silently claim full Header/Footer acceptance.

## 2026-11-24 公式素材は Git にある（全環境共通）

Header/Footer と TOP の公式 SVG / WebP は #599 / #600 でこのリポジトリに入った。上の「SVG が無いので仮置きしてよい」は、**まだ Git に無い素材**に限る。保存済みファイルを仮画像で置き換えない。

どの Agent でも `docs/DESIGN_FOUNDATION.md` の「残作業」を読む。チャットや Cursor 専用の記録は正本にしない。

- Cursor に依頼するのは、リポジトリにまだ無い Figma 公式バイトの取得だけ
- 保存済みファイルのテーマ接続と、未承認 URL を作らない実装は、どの環境でもできる
- ブラウザ確認は #523。表示できたと書かない

- Human 2026-11-25: Figma指定の配色・コントラストはデザイン判断として保持。今回の実装総点検では変更せず、配色の再指摘を繰り返さない。新規実装より既存Header/Footer/partsの品質監査を優先。

- Human 2026-11-25: テキストを含むボタン・タブ・カード等は固定heightで行数を制限しない。min-heightと自然な伸縮を基本とする。装飾、画像比率、可視viewport等の寸法とは区別する。

## 2026-11-25 共通UI 静的点検の一巡終了 / 次フェーズの境界

- 既存Header/Footer/パーツ集の静的コードとFigma個別ノードの残差監査を一巡した。修正PR #633 / #634 / #635 / #636 / #637 / #638 は `so` にマージ済み。文字を含むUIの固定高さ、長い文言と中間幅、不要サンプルCSS、画像・リンク未設定、hover/focus、画像比率、テーブルのスクロール対策を点検した。**これは静的の一巡であり、実機・画面一致の最終PASSではない。**
- #523 実WordPress・ブラウザ表示/フォーカス・端末差、#524 未取得の一部公式素材、未承認のFooter管理値・CTAリンク・Smallナビ固有デザイン・スライダー操作とCMS仕様をそれぞれ別の未完了として維持。カラーはFigma決定を尊重し変更しない。
- **新規実装の許可範囲は従来通り**。パーツ集・既承認の独立ソース修正までは可。記事一覧PR #515は開いているが、Human承認済みの実装開始・マージとは見なさない。記事詳細・固定ページ・TOP・コース紹介に自動で進まない。次ページを進めるにはHumanによる対象スコープの承認と最新Git/Figma/owner照合が必要。

## 2026-11-25 Human承認 — 記事一覧

- Human「承認するよ、どんどん実装進めて」により、直前に提示した**通常投稿一覧・カテゴリ一覧**（PC 390:666 / SP 478:2615）の実装を承認。既存Draft #515を継続し、最新soへ統合。#523/#524は実機・素材の最終受入として別途維持。
- 記事詳細・固定ページ・TOP・コース詳細はこの承認の範囲外。URL・ACF/CPT/未確定のサイト情報を追加しない。


## 2026-11-25 Human包括承認 — JWSNJ全ページ

- Human「全部承認するから待たないでいい」：現行Figma確定デザインの全ページ（記事詳細・固定ページ/サイドバー・TOP・コース紹介・オリジナルページを含む）の実装開始を包括承認。上記のページごとの承認待ち・コース保留はこの最新指示により解除する。PC/SPの正本と既存Theme/CMSを照合し、独立した小PRで継続し、ページごとの再承認を要求しない。
- これは未確定のURL・電話・SNS・CMSフィールド仕様・利用権・デザインの創作や実機未検証の受入PASSを許可するものではない。独立作業は継続し、不足データに依存する箇所のみ保留。#523/#524を維持。スケジュール/owner変更なし。


## 2026-11-26 Human指示 — オリジナルページのみ実装保留

- Human「[Figma 534:1706] はまだ実装しない許可あるまで待機それ以外やって」。Figma `K3SANPVHIEerfYBQtM4lXF` のPC `534:1706`（オリジナルページ）とその子ノードは `BLOCKED_HUMAN` とし、新規実装・専用テンプレート・専用パターン・素材接続・該当ページへの適用を行わない。再開はHumanの明示許可のみ。
- 2026-11-25包括承認のうち上記ページだけを例外とする。別フレームのPC `534:1282`（course）、TOP、固定ページ、記事一覧・詳細、既承認共通パーツは従来通り継続可。共通部品を当該保留ページ専用に変更しない。W9 ACF JSON承認待ち#664、#523/#524の未完了状態は変更しない。スケジュール/owner変更なし。

## 2026-11-26 Human指示 — TOPメインビジュアルの動き

- Human「メインビジュアルは https://www.osaka-kaisei.ac.jp/ 覚えて 右から左に流れていくループ感じ」。TOP MVの動作正本はこの参照サイトのような右→左の連続ループとする。Figma PC `184:797` / SP `279:2172` の静止画配置・既存ACF画像管理は引き続き正本。速度、周期、画像不足/追加行の扱い、PC/SPでの細部は今回未指定。ループの継ぎ目、レスポンシブ、動きの停止・軽減対応は実装時の検証対象とし、参照サイトの実動作を未確認のまま同一と断言しない。
- この指示により方向・ループの仕様待ちは解消。#664 W9、#523/#524、オリジナルページ `534:1706` の保留は維持。

## 2026-11-26 Human指示 — スライド系はSwiper

- Human「スライド系はswiperで実装して覚えて」。JWSNJのスライダー・カルーセル・連続画像ループ（TOP MV含む）は既存ThemeのSwiperを実装ownerとする。独自CSS/JSによるスライド駆動を新規採用しない。既存Swiperのバンドル・読み込みを再利用し、重複インストールしない。
- #678の独自CSS keyframesによるMVループはこの新しい実装方針を満たさないため置換対象（READY）。Figma PC184:797/SP279:2172、右→左の等速連続ループ、既存ACF・画像sizes、停止/再開・reduced-motion・画像不足時の静止fallbackを維持してSwiperへ移行する。速度・操作位置は未確定のまま。実機で継ぎ目、resize、keyboard、画像読み込み、fallbackを検証する。通常の非スライドUIのCSS animationやtransitionは対象外。
- 既存案件以外では会社/Theme依存の前提を先に確認し、Swiperを優先するHumanの実装方針として引き継ぐ。#664 W9、#523/#524、original 534:1706の保留は変更しない。

- 実装状況更新: #680 は `so` ddf4a0d へマージ済み（Swiper版のソース実装、CI済み。実機は#523）。旧#678の置換READYは解消。保留中#664のCourseカードは旧native scroll snap案を含むため、W9解除後に最新Swiper方針と現行home.jsへの統合を確認する。承認前に#664のowner・ACF・branchを変更しない。

## 2026-11-26 Human指示 — ACFはCursorへ後回し、フロント先行

- Human「ACF後回しcursorでやるからダミー画像入れてそれ以外できない？」。既承認Figma範囲では新規ACF JSON/field group/取得接続を今回のChat側実装の必須前提とせず、HTML/PHP表示構造・CSS・レスポンシブ・Swiper・hover/open/focusを先行する。新規ACF追加・変更および管理画面実機接続はCursorへ引き継ぐ。既存ACFは維持し、W9を迂回しない。
- 表示コンポーネントとデータ取得を分離し、開発/QA専用のfixtureで表示を成立させる。既にGitに保存された正規画像を優先（Course 5枚のWebPと装飾SVGは保存済み、公式asset contractあり）。未取得素材のみ明確に識別できる置換可能なダミーを開発/QAに限定して使用。本番でのダミー自動fallback、仮URL・仮slug・短命Figma URLは禁止。未確定リンクは実リンクとして出さない。公式素材受入・実機QAは#524/#523のまま。
- #664のACF変更自体は未承認・保留のまま。その既存PRの表示側コード/設計を参照し、最新so上で独立したACF非依存の表示コンポーネントに整理し、SPを既存Swiper方式に移行する。#664 branch/ownerは変更しない。Cursor接続時は旧PR丸ごとのmergeによる二重実装を避け、必要なACF差分とデータadapterだけを統合する。
- Course表示、Aboutカードの見た目・前面切替、未取得素材に依存していた既承認箇所を新たな独立READY候補とする。未指定のCMSスキーマ、リンク遷移の意味、共通スライダーの操作仕様はこの指示で確定したとみなさない。オリジナルページ534:1706の実装禁止、スケジュール変更禁止を維持。

## 2026-11-26 Human指示 — CSSはクラス単位にまとめる（全案件）

- Human「全部そうしてこれからの案件もそうして欲しい」。SP/baseとPC/TBのmedia、hover/focus/state・疑似要素を対象class内にまとめ、親block末尾・stylesheet末尾に子classを再列挙しない。既存JWSNJ CSSも対象。既存breakpoint・rem計算・セレクタ詳細度・カスケード・見た目を維持し、外部ライブラリは除外。複数ownerの条件や安全な移動を証明できないものは例外として記録する。共通正本AGENTS.md / frontend-quick-contract §7。ACF後回し、#664 branch保留、original 534:1706禁止、#523/#524維持。


## 2026-11-26 Human指示 — インデントは半角スペース2（今回・全案件）

- Human「タブも半角スペース2がいい 今はスペース4？かな にしてほしい今回もこれからも」。JWSNJ自作CSS・フロントエンドコードは1階層2スペース、タブ文字なし。全案件共通AGENTS.md・.editorconfig・frontend-quick-contractへ反映。既存sourceは整形専用commitで移行、vendor/generated・文字列/HTML出力で有意な空白は変更しない。ACF保留・原ページ534:1706禁止・既存ownerは維持。

## 2026-11-26 Human指示 — CSS/JS整合と保守性改善の継続

- Human「よくないね 全部治すためのスケジュール？GITに入れて直していって」。改善の作業順・完了条件・残作業は [MAINTAINABILITY_ROADMAP.md](MAINTAINABILITY_ROADMAP.md) を正本とする。既存作業回で最新soとopen PRを確認し、READYの小単位を複数進め、検証・merge・進捗更新。重大な懸念は先に共有し、数字や行数の減少だけを目的にしない。新規/既存スケジュールの変更なし、ACF Cursor保留、#664 owner、534:1706禁止、#523/#524を維持。共通契約はAGENTS.md / frontend-quick-contract §8.1。

## 2026-11-26 Human指示 — 残作業後の全体再点検

- Human「やる事なくなったら最初からヘッダー、フッターから全部スマホ、pc確認していってズレや間違いないか」。承認済みの残実装・保守改善の独立READYがなくなった時点で、待機ではなくHeader → Footer → 共通パーツ → 実装済み各ページのPC/SP全体再点検へ進む。既存の作業回で実行し、新規automation/既存schedule変更なし。正本は [MAINTAINABILITY_ROADMAP.md](MAINTAINABILITY_ROADMAP.md) の全体再点検と [DEFERRED_RUNTIME_QA.md](DEFERRED_RUNTIME_QA.md) の既存QA項目。
- 最新Figmaの正式skill/new session/高精細contextと画像、最新Git、実際にrenderした画面を照合し、余白、配置、文字、画像、操作状態のズレ・間違いを調べる。根拠のある修正は小PRでCI/差分確認/merge、変更後に再撮影して影響範囲を回帰検証。PC/SPだけでなく既存境界前後・中間幅・長文も確認。意図的なデザイン/実装差と不具合は区別。配色変更、未承認仕様の創作、ACF追加、#664変更、534:1706の実装禁止は維持。
- 実環境が使えない場合は取得できるFigma/source/isolated browser/disposable WPの証拠を区別し、実画面・実機未確認をPASSにしない。#523/#524は未完了を維持。全体を一巡したら最新変更による回帰や未解決差分を再評価し、根拠のない変更・同条件の失敗診断の反復はしない。

## 2026-11-26 Human指示 — TOPはセクション単位で高精度再点検

- Human「aiがよくミスする所 特にtopは時間かけてかなりセクションずつ正確にやって背景や、あしらい、アイコン しっかりみてデザイン」。P2全体再点検のTOPは縮小した全体スクリーンショットだけで合格にせず、PC/SP各セクションの個別高精細context・実画像・子layer/プロパティ・実renderの照合を必須とする。共通背景・隣接セクションのつながりも独立して検証。時間・件数を優先せず、証拠の揃った範囲から正確に修正し、修正後再撮影。実装したコードだけで欠落なしと判断しない。
- TOPの対象表・AIが見落としやすい箇所・受入条件は [MAINTAINABILITY_ROADMAP.md](MAINTAINABILITY_ROADMAP.md) P2-TOP。正式な素材が存在する場合は再生成・近似素材への置換をしない。未取得/権利不明/未確定データは#524/#523へ残し、ACF追加・#664 owner・534:1706保留・未確認URL・配色変更禁止を維持。新規scheduleや変更なし。

## 2026-11-27 Human指示 — Header未確定URL・Footer・バナーはFigma正本で先行

Human「Header CTAのURL、検索・補助メニューの扱い URLはあとででいいからa空で実装」「Footer 正式な連絡先・SNS・英語学校名 figma figmaにないものはきにしないでいい」「バナー 利用権確認済みの画像原本 figmaが正でそれをつかって」「これは覚えておいて」。

- Header: CTA等のFigmaにあるリンク要素は、遷移先URLが未確定でも見た目の実装を先行する。空のa要素（例：href未付与、リンク先確定後に接続）で表示し、誤遷移・空hrefによる現在ページ再読込・#ダミー遷移を避ける。実URL/slugは創作しない。確定済みの既存CMSリンクは維持。検索・補助メニューについてはFigmaを表示の正本として照合し、今回のURL保留解除をCMSデータ削除や検索機能廃止の明示承認とは解釈しない。URL未確定だけで90pxレイアウト・CTAの表示実装を止めない。
- Footer: Figma記載の連絡先・SNS・英語学校名等を表示の正本とする。Figmaにない情報は追加せず、情報が存在しないことを理由に全体の表示実装を止めない。FigmaにあるリンクでURL未確定なら上記と同様に表示先行。既存編集機能・データを破壊しない。
- バナー: Humanが現行Figmaの画像を採用することを指定したため、Figmaにある実素材の取得・接続・PC/SP crop確認を先行する。正規のexportで画像バイトを取得し、node・hash・src/theme・callsiteを記録。保存済みの一致素材は再利用。画像を再生成・推測代用・透かし除去しない。Figmaに透かしがある場合は原状を保持し、別途利用許諾が必要な公開条件とデザイン実装を区別する。取得不能なら当該素材だけを#524に残す。
- この指示は従来の「URL/連絡先/バナー原本待ちで表示実装を保留」のうち上記範囲を更新する。ACF W9/#664の承認ゲート、534:1706の実装禁止、#523/#524の実機/公式バイト受入、既存owner・スケジュールは変更しない。Cursorへの引継ぎにも適用する。

## 2026-11-27 Human指示 — WordPressメニューのダミーデータでPC/SP実装先行

Human「あとwordpressのメニュー使うにしてもダミーで入れてハンバーガーやPCのメニューメガメニューなど実装してほしい」。

- WordPressの既存メニュー位置・walker・管理画面編集を本番データの正本として維持する。メニュー未登録・URL未確定・画像未設定を理由に、Figma確定済みHeader、SPハンバーガー、PCドロップダウン/メガメニューの表示・操作実装を止めない。
- Figmaの実際のラベル・階層・配置・open/hover状態を使い、ローカル/使い捨てWP用のseedまたは明示的な開発プレビューfixtureにダミーメニューを登録する。既存メニューの割当を上書きせず、再実行可能・削除可能にし、本番の自動seedや未設定時の強制フォールバックにはしない。検証ページと検証用URLは本番リンクと区別する。未確定の公開リンクはhrefなしのaで表示し、階層開閉は独立したbuttonで動作させる。
- PC/SPの実際のWordPress出力でFigmaの全対象メニュー（通常、展開、子/孫階層、メガメニューの画像/アイコン等）を個別に確認する。公式保存素材優先、未取得画像のみ開発用ダミーを許可し、本番素材とは区別する。hover/focus/touch/keyboard/close/resize・長文・中間幅・低いviewportをテストし実画像を確認する。
- 本番登録前でも見た目と操作を完成させ、データ差し替えだけで済む構造にする。既存CMSデータ・メニュー管理を削除しない。#523/#524の未検証事項、ACF W9/#664、534:1706実装禁止、並行ownerは維持する。ChatGPT/Cursor双方の次の優先READYとする。

## 2026-11-27 Human指示 — ダミーデータはChat側の先行実装専用、Cursorは正式CMS接続

Human「データがない場合はダミーでやる でcursor実装の時には使わない ACFやwordpressのメニュー使うから」。

- データ不足は表示・操作実装の停止条件にしない。ChatGPT側ではFigma正本を基に開発/QA専用fixtureのダミー（メニュー、画像、テキスト、カード等）を用いて表示・操作・レスポンシブを完成させる。保存済み公式データがあれば優先する。
- 表示コンポーネントはデータ取得と分離する。fixtureはqa等の明示的な検証経路に隔離し、themeの通常描画・本番fallback・初期登録へ混入させない。
- Cursorの正式実装ではダミーをデータ源として使わない。ACF・WordPressメニュー・通常投稿/固定ページ等の実際の編集/取得機能へ接続し、ChatGPTが作った表示コンポーネントを再利用する。ダミーを正式データへコピー・自動登録・納品しない。QA fixture自体の隔離された回帰テスト利用と正式実装を区別する。
- 実データ未設定時は既存の空状態・表示条件を尊重し、誤リンク・仮画像・仮文言を本番に出さない。Figmaで指定された固定文言/公式画像とダミーCMSデータを混同しない。未確定のリンク先は先行表示のhrefなしaとする。ACF W9/#664、534:1706の保留と既存owner、#523/#524、スケジュールは変更しない。

## 2026-11-27 Human指示 — hover transition 0.3s・TOPの完成優先

Human「基本的にhoverする要素にtrashichion 0.3s」「TOP全然進んでない？」。

- hoverで色・背景・opacity・transform等が変化する要素には原則0.3sのtransitionを適用する。既存 `--transition-duration: 0.3s` を再利用し、通常状態の対象クラス内で変化するプロパティを明示する（transition: all は原則避ける）。hover解除時も滑らかにする。Figmaで明示された個別duration、機能上即時の状態変更、prefers-reduced-motionは優先し、既存のキーボード操作やレイアウトを壊さない。全承認済み実装の点検対象とする。
- TOPは既存テンプレートの存在やCI成功だけで完成と判断しない。現行front-page.phpに接続済みでも未登録データでMV・Notice・About cards・Course・Banner等が欠落する。最新Humanのダミー許可に従いChat側の専用fixtureで全セクションを描画し、PC/SPの高精細Figma・hover・背景・装飾・画像・隣接境界を確認する。表示と操作の完成を優先し、ACF接続はCursor担当とする。並行Cursor #764等の変更パスを確認し、同一ファイルの競合を避ける。既存の承認済みTOPセクションを対象とし、未承認ページ534:1706や新規ACF・本番ダミーは対象外。ユーザーは進捗を問うており、完成率を根拠なく数値化しない。

## 2026-11-27 Human指示 — 共通パーツ優先・空リンク・開閉モーション標準

Human「あとCTAとかリンクなくても空でいいから実装してあとで入れる」「Large Navigation ナビゲーションこれだよね？ [Figma 384:817]」「だからパーツしっかりやってからTOPがいい理由」「お知らせのnewsのリストもカテゴリの位置へん」「figmaにない検索窓は消していい」「カテゴリ選択中身absoluteでコンテンツの高さ変動させない」「こういう開くのも単調だから滑らかに開いて閉じるようにしてそれはどんなものでも初期で入れてtrasitionと同じ」。

- 先に共通パーツを完成させ、ページは既存パーツを組み合わせる。TOP CourseはLarge Navigation（PC384:817/SP442:3079）のカード表示を共用し、TOP専用背景・配置・Swiper・実測された差分だけを局所overrideする。ACFデータ取得を共通表示から分離、Cursorの接続ownerを尊重。NewsもTOP/一覧で共通行を優先し、同じ規則を二重実装しない。過剰な抽象化や既存正常部の一括書き換えは避ける。
- CTA/リンクのURL未定は表示停止条件ではない。Figmaにある矢印・アイコンを含めて見た目を先行し、hrefなしaを使用する。正式URL確定後に接続。未リンクは操作可能と偽らない。Figmaにない検索窓はHeader表示から除去可（WordPressの検索処理自体や他用途の検索コンポーネントを削除する必要はない）。
- NewsカテゴリはPC390:669の右寄せ・SP478:3029の縦並び、一覧行はPC390:669/114:542、SP478:2615/279:2524に沿う。カテゴリ選択肢はposition:absoluteで重ね、開閉中も記事一覧の位置・ページの高さを変えない。
- 開閉UIは初回実装時から開く/閉じる両方向の自然なアニメーションを原則0.3s（既存transition token）で設計。オーバーレイはopacity/transform等、インフローのアコーディオンは内容に追従するgrid等を使い分ける。固定高さやmax-heightの恣意的な数値で動的内容を切らない。reduced-motion、連打、Escape、外側クリック、閉状態のfocus/inert、タップを確認。見た目だけの動きは機能・アクセシビリティを阻害しない。既存会社Themeの指定、Figma固有挙動は優先。
- 今回の指示を保守・新規実装の標準として適用。未承認ACF/534:1706、並行ownerは維持する。

## 2026-11-27 最新Human指示 — TOPよりパーツ集を先に完成

Human「進めてtopに入れるようにしよ、topまだまだだから、ダミーデータ入れて進めよう」直後に「いや、パーツから」と訂正。最新指示を優先し、まず共通パーツ単体の完成・QAを行い、TOPへの組み込みとTOP全体ダミー描画はその後に進む。既存TOP承認範囲の取り消しとは扱わないが、今回の変更対象はパーツのみ。Large NavigationはACF取得と独立した再利用可能なPHP/CSS表示ownerとして先行検証し、TOP固有のレイアウト差は後段でoverride。ダミーはQA経路に限定し、正式CMS・ACF・メニュー登録はCursorに引き継ぐ。未承認534:1706、#664、既存owner・スケジュールは変更しない。

## 2026-12-10 Human指示 — 縦積みテキストリンクは行幅いっぱい、行間は Figma のまま

Human「`#gn_links-lower` のようなデザインのリンクは gap を使わず枠いっぱいにして欲しい」。続けて「gap をなくした分高さがなくなっている。Figma を見て」「今後気を付けて」。

- 縦に積んだ `module_textLink` のメニュー行は、`a` をその行の枠幅いっぱいにする。当たりは行の幅、下線は文字幅のまま。
- 「枠いっぱい」は幅の指示である。`gap` を消す前に現行 Figma の行の高さと行間を見る。Figma にある行間まで一緒に消さない。
- Figma SP `512:2520` は、下線の前の padding 16px に加えて、下線と次の行のあいだにも 16px ある。幅をいっぱいにしても、この縦の 16px は残す。同じ形の SP 補助メニュー（`.gn_links-02` の 1080px 未満）も同じ。PC の横並び補助リンクの 20px gap は別レイアウトなので変えない。
- フッターの階層リンクは、もともと padding で行を埋めており、この指示の対象外。

## 2026-12-10 Human指示 — TOP MV は固定幅ブロックを繰り返す

Human「`jwsnj_topMv` は SP も PC も 1 ブロックを枠いっぱいにしなくてよい。ループするので幅を固定する。SP と PC は別々の画像を ACF に入れる。繰り返しの 1 行が 1 ブロックで、SP は画像 4 枚、PC は画像 3 枚、どちらも必須。1 ブロックしかなくてもループする。PC は今の配置のまま、ブロックごとに順番で入れ替える。ダミー画像を WP に入れて検証する」。

- 既存 repeater `top_slider-01`（`field_5d5cb55a4dc10`）の 1 行が 1 ブロック。サブフィールドは `img_sp_1`〜`img_sp_4` と `img_pc_1`〜`img_pc_3`。すべて画像必須。7 枚揃わない行は出さない。
- ブロック幅は SP `375`、PC `680`（1080px 境界）。中の列は `1fr` で、gap 11 / 20 が Figma の列幅（SP 182、PC 330）になる。SP は全ブロック同じ 4 枚配置。PC は 1・3 件目が左 2 枚＋縦 1 枚、2・4 件目が上 2 枚＋下の横 1 枚。
- 外側の高さは SP 386 / PC 480 のまま。訪問 CTA のリンク先は作らない。
- ローカル WP のダミー添付は DB だけ。スライダーが空のとき、テーマの静止画見本は出さない。

## 2026-12-10 Human指示 — TOP の見学ボタン・学校紹介・各部・入学案内・バナー画像を ACF で編集する

Human「ACFにして」。対象は見学ボタン、学校紹介のコピーと本文とカード、各部紹介、入学案内、フッター手前の画像。

- 見学ボタン `top_visit_visible` / `top_visit_icon` / `top_visit_text` / `top_visit_url` / `top_visit_target`。表示は初期オン。アイコンとテキストが空なら見本の学校アイコンと文言は出さない。遷移先が空なら href を出さない。
- 学校紹介 `top_about_lead` / `top_about_description` / `top_about_cards`。カードは画像、タイトル、遷移先、外部リンク。空なら見本のコピーと4枚は出さない。
- 各部紹介は既存 `top_course-01`。画像、タイトル、テキスト、遷移先、外部リンク。空なら見本の5件は出さない。
- 入学案内 `top_applicants_topics` / `top_applicants_photo`。案内はアイコン、タイトル、サブタイトル、遷移先、外部リンク。空なら見本の3件と右側画像は出さない。
- バナー `top_banner_image`。入っているとその画像をフッター手前に出す。空なら既存の `top_banner-01`。行も空なら仮画像は出さない。
- 保存値は管理画面と DB。Theme ファイルには入らない。

## 2026-12-11 Human指示 — TOPの画像入力欄と学校紹介コピー

- TOPスライダーのACF編集欄は、各ブロックのPC画像3枚とスマホ（SP）画像4枚を独立した枠に分ける。初期状態では両方を開き、個別に開閉できる。既存画像のフィールドキーと保存値を維持する。
- 「トップ_学校紹介」のコピー文で `<span>…</span>` に囲んだ文字にだけ `jwsnj_topAbout_accent` を付ける。点は傍点として文字の上に1文字ずつ表示し、固定個数の画像や文言による自動付与は使わない。タグの属性は引き継がない。

## 2026-12-11 Human指示 — 小ボタンとパーツ用スライダーを編集画面に表示

- 編集用の部品を作る作業は、WordPress編集画面で見つけて追加・設定でき、保存して実際のページで表示・操作できるところまでを含む。毎回 [実装品質チェックシート](IMPLEMENTATION_CHECKLIST.md) の手順で確認する。
- 標準の「ボタン」ブロックのスタイルで、「輪郭」の下に「小ボタン」を表示する。既存パーツの見た目を使う。
- パーツ用「スライダー」は挿入可能な ACF ブロックとし、追加時に既存の画像・キャプションの編集欄を表示する。

## 2026-11-30 Human指示 — AIの細部品質をパーツ・Header・Footer・TOPで先回り確認
Human「aiでよく注意、修正してる細かい部分しっかりやっていって リスト作ってパーツ、ヘッダー、フッター、top」。既存 [IMPLEMENTATION_CHECKLIST.md](IMPLEMENTATION_CHECKLIST.md) の2026-11-30細部品質チェック（C/P/H/F/T）をChatGPT/Cursor共通の対象別着手・受入チェックとして使う。共通W1–W10と既存QAを再利用し、関連する細部・兄弟・状態を指摘前に確認、実証できた不具合を小PRで修正。各チェックの未検証を合格にしない。パーツ優先、TOPは既承認範囲、ACF・素材・実CMS等の既存owner/承認条件、#523/#524/#664/#785/534:1706、スケジュールは維持。リスト自体は新規仕様承認や全項目実機合格ではない。

## 2026-12-11 Human指示 — 新コースのオリジナルページを先に完成、ACFは最後

Human「戻りないように時間かけて良くある失敗をしないようにコースのオリジナルページ実装して」「最後にACFにしたい部分は指摘するから」。
- 新正本 GDdZXhlpKbjkcC2uRQjQah の course_preschool PC 664:4816 / SP 825:3917 を対象とする専用固定ページ実装。旧 course 534:1282 と旧 original 534:1706 を参照・実装しない。今回の「コースのオリジナルページ」は新コース専用ページを指す。
- まず Figma の見た目・全セクション・レスポンシブ・操作を仕上げる。新規 ACF JSON、field group、管理画面接続、ACF化対象の決定は Human の最後の指摘まで行わない。既存 CMS/ACF を破壊しない。表示とデータを分離し、後から差し替え可能にする。正式URL・未提示回答・写真を創作しない。
- PC/SPの構造・高精細個別context・実画像・素材の対応を確認し、導入→特長→一日のタイムライン→年間行事と時間割→FAQ→入学CTA→Footerの全体と境界を検証する。Figmaにある装飾も省略しない。既存共通パーツ・色/フォント/spacingを優先。通常・長文・中間幅・hover/focus/open/close・reduced-motionを確認し、2スペース、自然な折り返し、0.3s transition、owner-local CSSを維持。実環境未確認を合格にしない。
- 既存の course_page.css / template-course.php / native block styles は新旧の互換性を確認して必要部分だけ再利用する。旧デザインの数値は検証なしで転用しない。実装の新規 scope だけを優先し、既存ownerや他ページ・スケジュール・#664を変更しない。

## 2026-12-17 Human指示 — 幼児部コースの ACF

Human「ニュージャージーのコース acf化」と編集項目一覧。対象は `templates/template-course-preschool.php`。保存値は管理画面と DB。未入力時の表示は 2026-12-17 の後続 Human 指示で置き換える。指定以外の ACF（特長の英字 FEATURES、FAQ見出し、CTA説明・背景）は作らない。時間割は 2026-12-22、フッター上ボタンは 2026-12-24 の Human 指示で追加する。一日の注記は後続の Human 指示で ACF ウィジウィグにする。

- MV: 見出し / 英語 / キャッチコピー（`<span>` でオレンジ、テキストエリア改行） / 説明文 / 対象学年リピーター / テキストリンク（アイコン・タイトル・URL・外部リンク） / 右側画像
- 特徴: タイトル / 画像・タイトル・テキストのリピーター
- 一日: タイトル / 時間帯・タイトル・テキストのリピーター / 注記（ウィジウィグ） / 右側画像リピーター（置き方は上から4種、5枚目は1枚目と同じ）
- 年間行事: タイトル / 英字 / 説明 / カード（ラベル・説明文・画像）
- よくあるご質問: 見出しとウィジウィグ本文のリピーター
- フッター上のタイトル

## 2026-12-17 Human指示 — 幼児部コースの表示切替とブロックエディタ本文

Human「それぞれのセクション？ACF毎に表示・非表示設定入れて」「Figma `696:6037` のセクションは WP のブロックエディタに入れたものが入るようにして」「セクション入ってるときと、入ってない時のスペースがきちんと取られてるかも確認して SP と PC」。

- 対象は `templates/template-course-preschool.php` の導入 / 特長 / 一日 / 年間行事 / ブロックエディタ本文 / よくあるご質問 / フッター上案内。各 ACF に表示・非表示（初期値は表示する）。未設定の表示フラグは表示する。導入を非表示にしてもパンくずは残す。
- Figma PC `696:6037`（旧・時間割ブロック）は固定ページのブロックエディタ本文（`the_content()`）を出す。ハードコードの時間割・時間割写真は出さない。本文が空、または表示オフのときはその塊ごと出さず、前後セクションの余白だけを残す。
- 指定以外の ACF 時間割フィールドは作らない。未入力時の表示は 2026-12-17 の後続 Human 指示で置き換える。

## 2026-12-17 Human指示 — 一日の注記を ACF ウィジウィグにする

Human「ここの部分もACFのウィジウィグにして」「上記は年長クラスのスケジュールとなり、年中クラスは若干の違いがございます。」

- 対象は幼児部の一日セクションにある注記。フィールドは `course_preschool_schedule_note`（ウィジウィグ）。
- 未入力時の表示は 2026-12-17 の後続 Human 指示で置き換える。保存値は管理画面と DB。

## 2026-12-18 Human指示 — 一日注記の ※ はウィジウィグ入力

Human「これ自動出力いらないウィジウィグで入れる」（`.jwsnj_courseSchedule_noteMark` の ※）。

- テーマは ※ を自動出力しない。注記の ※ も含めて `course_preschool_schedule_note` ウィジウィグへ入れる。

## 2026-12-17 Human指示 — 未入力 ACF は既定文を出さない

Human「未入力の ACF は、これまでどおり Figma の既定文を出さないで」「未入力の場合は枠事出力なし」「おぼえておいて今後も ダミー文とか出さないように既定文も出さない」「未入力の場合は枠事出力なし」。

- 対象は幼児部コースの ACF 項目。未入力・空のリピーター・空画像では、Figma 既定文、ダミー文、テーマ既定画像を出さない。
- 未入力の枠は出さない。セクションの ACF 本文がすべて空なら、そのセクションごと出さない。導入が空でもパンくずは残す。
- 年間行事が空で時間割があるときは、年間行事の枠を出さず時間割だけ出す。
- ACF ではないデザイン固定（FEATURES / FAQ 見出し / CTA 説明・背景、バッジ）は、そのセクションが出るときに残す。フッター上ボタンは 2026-12-24 から ACF。一日注記の ※ はウィジウィグ側（2026-12-18）。
- ACF JSON の文言 `default_value` も空にする。表示切替の初期値「表示する」は維持する。

## 2026-12-22 Human指示 — 時間割枠をブロックエディタから ACF へ

Human「ブロックエディタエリア出力からACFに変更」「タイトル」「左側 テキスト リピーター」「右側 画像 リピーター 最大 2枚」「画像が0枚 1枚 2枚の場合でも問題ないように」「ブロックエディタエリア出力なし」「他に合わせてACFいれて」「デザインも」。対象 Figma は PC `696:6037` / SP `839:4726`。2026-12-17 の「この枠はブロックエディタ本文」は本指示で置き換える。

- 対象は `templates/template-course-preschool.php` の時間割枠。ブロックエディタ本文は出さない。
- ACF: 表示切替 / タイトル / テキストのリピーター / 画像リピーター（最大2枚）。
- 未入力は枠ごと出さない。画像 0 / 1 / 2 枚でもレイアウトを崩さない。

## 2026-12-22 Human指示 — 時間割の画像1枚・0枚レイアウト

Human「画像一枚の時 画像横幅 いっぱい 2枚分の横幅で」「0枚の時は `jwsnj_courseTimetable_list` を横幅いっぱいにして」。

- 画像1枚: 写真は2枚並びと同じ横幅いっぱいにする。PCは写真枠 556、SPは写真枠の全幅。
- 画像0枚: `jwsnj_courseTimetable_list` を時間割本文の横幅いっぱいにする。
- PC の `.jwsnj_courseTimetable_body` は `align-items: flex-start`。リストと写真の上端を揃える。

## 2026-12-22 Human指示 — 幼児部オリジナルをコーステンプレートへ統合

Human「幼児部（オリジナル）をコーステンプレートにして」「もともとの `template-course.php` に上書きで」「2つのテンプレートのみにして」。

- 幼児部オリジナルの実装を `templates/template-course.php` へ上書きする。表示名は `コース紹介テンプレート`。
- `templates/template-course-preschool.php` は削除する。カスタムテンプレートは `template-course.php` と `template-form.php` の2つだけ。Human 2026-12-25 で、サイドバー付き固定ページ用に `templates/template-sidebar.php` を追加する。
- ACF `group_jwsnj_course_preschool` の表示条件は `templates/template-course.php`。
- 旧 `template-course.php` のタイトル + ブロックエディタ本文シェルは本指示で置き換える。
- CTA ボタンの正式遷移先は未承認。通常表示ではサンプルの `/contact/` や `/about/admission/` を付けない。

## 2026-12-24 Human指示 — コース内容の ACF 名、フッター上ボタン、特長見出しの折り返し

Human「ACFの 幼児部コース をコース内容に変更」「各ボタン群を編集できるように」「URL（テキスト）」「タイトル（テキスト）」「外部リンクかどうか」「色 2種類」「hover設定しといて ネガポジ反転 枠あり」「各カード要素の見出し部分が改行してしまうと、さくらのアイコンがズレている」。

- ACF group `group_jwsnj_course_preschool` の表示名は `コース内容`。
- フッター上案内のボタンは ACF リピーター `course_preschool_cta_buttons`。各行はタイトル（テキスト）、URL（テキスト）、外部リンク、色（青緑 / コーラル）。
- URL が空なら href を出さない。外部リンクは `target="_blank"` と `rel="noopener noreferrer"`。
- hover / focus-visible は塗りと文字のネガポジ反転。rest から 1px 枠を残し、hover で枠を足さない。操作は `[href]` だけ。
- CTA の説明文と背景はデザイン固定のまま。
- 未入力のボタンは見本の文言を出さない。
- 特長カード見出しが折り返しても、さくらアイコンは1行目に揃える。
- Human 2026-12-24: PC のフッター上ボタンは `flex-wrap` + `justify-content: center`。ボタン `min-width` は 320px。1個・3個など奇数でも中央配置。SP は従来どおり1列。

## 2026-12-24 Human指示 — TOP 学校紹介コピーの固定改行を外す

Human「先頭が すべての生徒が、 のときだけ `jwsnj_topAbout_first` を付け、SP で display: block にして強制改行している」「なくして」。

- コピー文 `top_about_lead` は ACF の入力どおり出す。先頭文言による `jwsnj_topAbout_first` の自動付与と、SP の強制改行はしない。
- 改行はコピー文の改行を `nl2br` で出す。傍点は従来どおり `<span>…</span>` だけ。`<span>` は何箇所でも傍点になる。
- Human 2026-12-24: コピー文に `<br class="_only-SP">` を入れられる。既存 CSS `_only-SP` により 768px 以上ではその改行を出さない。ほかの `<br>` は文字として出す。

## 2026-12-25 Human指示 — サイドバー付き固定ページのテンプレート

Human「サイドバーいれたい固定ページのテンプレートが欲しい、動的にサイドバー出力」。

- サイドバーを出す固定ページは `templates/template-sidebar.php` を選ぶ。表示名は `サイドバー付き固定ページ`。
- シェルは通常固定ページと同じ（MV → 本文 → パンくず）。
- サイドバー項目はテンプレートへ直書きしない。`sidebar.php` が `sidebar-nav`、未割当なら `global-nav` から、現在ページの親系統だけを出す。
- 通常の `page.php` と search / 404 / form はサイドバーなし。
- どの固定ページへ割り当てるかは管理画面の作業。テーマファイルには入らない。

## 2026-12-25 Human指示 — クライアント指示を Figma より優先

Human「指示優先でね」。松崎 FB と現行 Figma が食い違う箇所は、転送された指示を正本にする。Figma の見た目へ戻さない。

- #12 表セルの既定は左寄せ。Figma PC 表の中央揃えには戻さない。セルへ明示した center / right はそのまま。
- #15 虫眼鏡は PC / SP とも右 20px・下 20px。Figma SP の 16px には戻さない。
- #22 SP 表の「スクロールできます」は表の中央。Figma SP の上寄り配置には戻さない。
- #21 SP 表のスライド表示は、指示どおりデザインのバー見た目に合わせる。

## 2026-12-25 Human FB — SP 固定 CTA の下隙間

松崎 #19「SP版はフローティングボタンを画面下に固定いただいていると思うのですが、少し隙間？が空いてしまっているようです。」Human「今後もあると思うからしっかり学んでね」。

- SP の `.jwsnj_spCta` は画面下端まで色面を出す。ホームバー用の safe-area は、背景のない外側 padding に置かない。
- safe-area は塗っている `.jwsnj_spCta-link` の下 padding と `min-height` に入れる。`min-height` を 60px のまま padding だけ足さない。
- 確認は local の inset 0 だけでは足りない。`safe-area-inset-bottom` がある状態でも、バー下端と画面下端の隙間が 0 であること、メニュー開閉後も同じことを見る。
- 実機 iPhone の最終確認は別。

## 2026-12-25 Human — SP 固定 CTA 分の下余白

Human「footer に `.global_footer { ... padding-bottom: 60px; }` でいいよシンプルに」。

- SP の固定 CTA 分の空きは、隠し複製 `.jwsnj_spCta.is-space` ではなく `.global_footer` の `padding-bottom: 60px` で取る。
- CTA は 1080px 以上で消えるので、その幅では footer の下余白を 0 にする。
- 固定バー本体は Header 側の `.jwsnj_spCta` のまま。
