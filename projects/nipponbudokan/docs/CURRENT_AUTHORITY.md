# Budokan — Current Authority（案件正本メモ）

このファイルは **日本武道館 WordPress 案件**の会話決定を正本化する。  
以降の Agent は、ここを Current Authority として扱い、矛盾する旧命名・旧 LP runtime 前提で進めない。

更新日: 2026-10-01

---

## Agent connector preflight（Human Authority 2026-09-16）

- この案件を継続する各 run / 各セッションでは、**毎回 `@GitHub` と `@Figma` の両 connector を実際に呼んでから着手する**。会話履歴だけで接続可否・最新状態を推測しない。
- GitHub 正本は `m-shogo/figma-ai-project` branch `so`。着手時に最新 ref / authority / 対象コードを直接取得し、前回完了箇所から続ける。
- Figma 正本は file `D4c05PxMEw6oZxgRggfcks` のみ（Human 2026-10-02）。PC page `0:1` / SP page `114:5409` を LIVE 取得する。イベント一覧は PC `1619:9554` / SP `2991:11982`。それ以前の Figma file / screenshot は historical/audit 参照に限り、最終実装判断に使わない。旧 file の frame node-id は新 file へ引き継がない。
- 片方の取得が失敗しても即「接続不可」と断定せず、対象 connector を実際に呼んだ結果で判断する。
- この preflight 自体を毎回の成果物にせず、確認後は未完了の実装・QAを小さく前進させる。同じ確認だけを繰り返さない。

---

## 命名

- ファイル名・新規ディレクトリに `ref-002` / `ref002` を付けない
- 案件名は `budokan`（Theme slug 実体は `nipponbudokan`）
- 旧 `experiments/ref002-*` / `experiments/wordpress-acf-pro-standalone-lp` は **残置**（リネームしない）
- 新規進行先:
  - `projects/nipponbudokan/docs/` … 案件 intake / 本メモ
  - `runtime/wordpress/` … WP+ACF 実行環境

---

## Theme

- 正本 Theme: `projects/nipponbudokan/theme/`
- 出所: **オリジナル**（外部 git repo / commit なし。手元 Theme が正本）
- Theme は Git 追跡する（Human Authority A）。提供された参照 Theme `現行サンプルbudokan` は `projects/nipponbudokan/reference/`（Git 外・編集禁止）
- 本番 Theme 構造を `theme/sample-theme` から継承しない
- 専用ルール: [`THEME_RULES.md`](THEME_RULES.md)
- 当面4 family（イベント / 書写書道 / 武道 / 単行本）の一覧＋詳細表: [`FOUR_FAMILIES.md`](FOUR_FAMILIES.md)
- 刊行物 / 単行本の URL・テンプレ分担: [`PUBLICATIONS_CPT_ARCHITECTURE.md`](PUBLICATIONS_CPT_ARCHITECTURE.md)（Human 2026-09-15。次の大きな実装の正本。現行 Theme `budokan` の役割だけ継承し、archive と公開 IA を同一視しない）

付属:

- Block Patterns: `projects/nipponbudokan/theme/patterns.json`
- ACF フィールド契約: 本ファイル「ACF」節（`acf-export.json` は退役。`acf/` を再読しない）

---

## ●●パーツ集●● 固定ページ（必須）

- 固定ページ「●●パーツ集●●」の本文は次を正本とする:

```text
projects/nipponbudokan/theme/parts.php
```

- **タグを追加しない**
- **デフォルトか、`parts.php` の内容を変更なしで使う**
- 勝手に HTML / ブロック markup / class を増やしたり書き換えたりしない
- `parts.php` は Theme PHP テンプレートではなく、ブロックエディタ用 markup の参照ソース

---

## 環境 / プラグイン

- WordPress / ACF PRO: **最新**
- Form: **Human が担当。AI は form 実装しない**（Formidable Forms / Pro は環境に載る想定）
- 最低限 plugin（増えるかも）:
  - Advanced Custom Fields PRO
  - Advanced Editor Tools
  - All-in-One WP Migration and Backup
  - Autoptimize
  - Custom Post Type Permalinks
  - EWWW Image Optimizer
  - Flexible Table Block
  - Formidable Forms
  - Formidable Forms Pro
  - Intuitive Custom Post Order
  - WP Multibyte Patch
  - Yoast Duplicate Post

---

## 業務・編集運用

- 詳細は **Human が随時教える**（先回りで決め切らない）
- News / Events 運用: **変更して sample**（本番運用確定前。実装は sample データで進める）
- editor のカード追加/削除/並び替え要否: **随時**（セクション実装時に確認。UNDETERMINED のまま進めてよい）
- 任意の本番 URL / 実コンテンツ: まだない。随時

---

## TOP カレンダー（Human Authority）

- TOP のカレンダーは **FullCalendar**（手描きテーブル / 自前カレンダー UI は作らない）
- データ源は **Google Calendar**（FullCalendar の Google Calendar plugin）
- Theme 現状に FullCalendar は無い（Swiper のみ）。TOP カレンダー実装時に enqueue する
- Google Calendar の calendar ID / API key は Human が渡すまで sample / 非公開プレースホルダ
- FullCalendar 内部 DOM を QA contract にしない。見た目は Figma に合わせて Theme CSS で包む

---

## Frontend / 人が触れる CSS（必須）

正本:

- `docs/frontend-quick-contract.md`
- `docs/frontend-implementation-standard.md`
- `docs/frontend-maintainability-qa.md`

この案件での読み:

- **absolute 禁止ではないが、通常 content は極力使わない**
- 先に Flow / Flex / Grid。Hero artwork 等 art direction だけ intentional absolute
- Figma 座標の直写で Web を固くしない
- Theme 既存の `global_*` / `module_*` / `gh_` 等に合わせる
- 失敗・手戻り・レビュー指摘は [`IMPLEMENTATION_LEARNINGS.md`](IMPLEMENTATION_LEARNINGS.md) に原因と再発防止まで残す
- 学習は実装後に `research/frontend-learning-evidence*.yaml` / playbook candidate へ戻す（自動昇格しない）

Theme 専用の enqueue・命名は `THEME_RULES.md`。Frontend Standard は Company / Theme / Figma visual を上書きしない。

---

## レスポンシブ / タイポ（Human Authority）

```text
- layout 切替: min-width 768px
- PC canvas: body min-width 1280px（タブレット専用 UI なし）
- フォント: SP 値 / PC 値は固定 px（幅追従・clamp/vw で変えない）
- SP: 〜767 まで幅・余白はレスポンシブ。フォントサイズは SP 帯で固定
- PC: ≥768 は PC レイアウト（必要なら横スクロール）。フォントは PC 固定
- hover: 幅ではなく Theme 既存の any-hover に合わせる
```

- Theme 内の header `1080px` は **イレギュラー。案件ルールとしては気にしない**（後で変える場合は Human が明示）
- デザイン変更あり前提。breakpoint 契約は上記で固定し、細部 px は後から差し替えてよい

---

## ACF（Human Authority 2026-09-03）

フィールド名・用途はこの節が正本。WordPress 実行時の Local JSON / block PHP は Theme 内に残るが、**Agent は `projects/nipponbudokan/theme/acf/` を再読してフィールドを増やしたり推測したりしない。** `acf-export.json` は退役（旧 portable dump。メニュー ACF グループを含むため使わない）。

フィールドグループ JSON は編集しない。ブロック見た目の markup 修正が必要なときだけ既存 block PHP を触る。

**Human 2026-09-25: ACF `modified` を未来の時刻にしない。** 同期ボタンは `JSON の modified > データベースの post_modified` のときだけ出る。同期しても WP Engine はテーマ JSON を書き換えない。未来の時刻のままだと「同期しました」のあと一覧に「同期が利用できます」が残る。`modified` を動かすときは、その時点より前で、データベースのフィールドグループ更新時刻より新しい値だけ。SEO設定とビジュアル設定の position は `normal`（本文下のメタボックス）。`side` に戻さない。一度保存された `meta-box-order_page` はこの2つについては使わず、ACF の position を画面に出す。他の枠は触らない。エディタの説明文は JSON ではなくデータベースのフィールドが正。JSON を直しただけでは画面は変わらない。新しい ACF / CPT / スラッグは発明しない。**例外:** 2026-09-04 Human が `parts2.php` 用スライダーを指示したので `acf/slider`（`slider_items` → `image` / `caption`）だけ追加済み。**例外:** 2026-09-11 Human がローカルナビを ACF 選択（動的メニュー一覧）で指示したので `page_local_nav` を追加済み。**例外:** 2026-09-15 Human が投稿一覧ブロックへ刊行物 CPT を足すと指示したので `block_post_type` に `budo-book` / `shodou-book` / `tankoubon`、単行本絞り込み `block_book`（taxonomy `book`）を追加済み。**例外:** 2026-09-15 Human がイベント詳細用に次の5フィールドだけ追加してよいと指示。`group_event.json`。他グループは触らない。**例外:** 2026-10-01 Human がメインビジュアルを時間帯の固定画像にすると指示。`group_top_main_visual.json` だけ追加し、`group_top_slider` は無効。キャッチコピーはフィールドにしない。**例外:** 2026-10-01 Human が注目の主催事業をフロントページの繰り返し項目にすると指示。`top_featured-01` は最大4件。行事予定 CPT のフィールドは変えない。**例外:** 2026-10-01 Human が重要なお知らせの日付を外し、公式パートナーを `top_partner-01`（`logo` / `name` / `url`、件数上限なし、リンクは外部）にすると指示。**例外:** 2026-10-15 Human が公式パートナーは登録0件でセクションごと非表示、登録があっても `top_partner_select` で表示・非表示を切り替えると指示。ダミーロゴは出さない。**例外:** 2026-10-15 Human が残りの仮表示も出さないと指示。メインビジュアルの未登録時間帯にサンプル画像は出さない。注目の主催事業は0件で列ごと出さない。Instagram は同じ日に残すと指示したので、テーマの5枚を出す。

| 用途 | フィールド |
| --- | --- |
| TOP メインビジュアル | `top_mv_morning` / `top_mv_day` / `top_mv_night` → 各 `img_pc` / `img_sp`。日本時間 6:00-12:00／12:00-18:00／18:00-6:00。開始時刻を含み終了時刻の直前まで。スライドなし。キャッチコピーは固定。未登録の時間帯にサンプル画像は出さない |
| TOP 注目の主催事業 | `top_featured-01` 最大4件 → `thumb` / `title` / `date` / `category` / `url` / `external` / `status`（なし / 募集中 / 開催中 / 受付終了）。URL空はリンクなし。「なし」は非表示 |
| TOP 公式パートナー | `top_partner_select`（表示する / 表示しない。未保存は表示する） / `top_partner-01` 件数上限なし → `logo` / `name` / `url`。0件、または表示しない、のときはセクションごと出さない。ダミーロゴは出さない。リンクはすべて外部。空URLはリンクにしない |
| TOP お知らせ | `top_notice_select`（表示する） / `top_notice-01` → `textarea` / `none`（`_hide`）。日付フィールドは使わない |
| TOP バナー | 表示は固定2枚（日本宝くじ協会 / スポーツくじ）。`top_banner-01` は使わない |
| 固定ページ タイトル帯画像 | `page_img` |
| 固定ページ ローカルナビ | `page_local_nav`（メニュー ID。なし＝非表示） |
| カテゴリー ラベル色 | `category_color`（枠線・文字。未設定＝本文色） |
| 投稿タイプ既定画像（Options `common_visual`） | `page_img-post` / `page_img-sampleslug` / `page_img-other` |
| SEO（固定ページ） | `page_title` / `page_description` |
| head/body タグ（Options `common_tag`） | `headTag_after` / `headTag_before` / `bodyTag_after` / `bodyTag_before` |
| 投稿の出し方 | `post_type`（`post` / `url` / `file` / `none`） / `postType_url` / `postType_target` / `postType_file` |
| ブロック ページ内リンク | `inPageLink_items` → `inPageLink_title` / `inPageLink_id` |
| ブロック ナビ大 | `navigation-large` → `image` / `title` / `text` / `url` / `target` |
| ブロック ナビ小 | `navigation-small` → 同上 |
| ブロック 投稿一覧 | `block_post_type`（`post` / `event` / `budo-book` / `shodou-book` / `tankoubon`） / `block_category` / `block_event_cat` / `block_book` / `block_posts_per_page` |
| ブロック タブ | コンテナは message のみ。パネルは `panel_title` |
| ブロック スライダー | `slider_items` → `image` / `caption` |
| 行事予定 | イベント名は投稿タイトル。`post_type`（詳細 / リンク / なし） / `event_date`（開催日） / `event_open_time`（開場時間） / `event_start_time`（開会時間） / `event_contact`（問合せ先・WYSIWYG）。「リンク」のときだけ `postType_url` / `postType_target` を使用。カテゴリは taxonomy `event_cat` を編集画面サイドで選ぶ |

- グローバルナビは WordPress メニュー。旧 `common-menu-01` / `common-submenu-01` は現行 ACF に無い
- ローカルナビ詳細（Human 2026-10-19）: メニュー名は `ローカル：` の日本語のまま。外観 → メニューの「メニュー設定」で、そのメニューを出す詳細を複数チェックできる（月刊「武道」 / 月刊「書写書道」 / 単行本。未チェック＝出さない）。チェックした投稿タイプの詳細すべてに、固定ページと同じローカルナビをパンくずの上へ出す。同じ詳細を別メニューでチェックすると、前のメニューからはその詳細だけ外れる。ACF は増やさない。
- ローカルナビ（Human 2026-09-11 / 2026-09-15）: 外観 → メニューで名前を `ローカル：` で始める（slug は `local-*` に同期）。位置には割り当てない。固定ページ ACF `page_local_nav` の動的一覧にだけ出る（`global-nav` / `mega-nav` / `sub-nav` / `footer-nav` 等の位置割当メニューは除外）。**出すテンプレートは固定ページの全テンプレート**（デフォルト `page.php`、`template-form.php`、刊行物の各ページテンプレート。フロントページは対象外。ACF が「なし」なら出さない）。パンくず上・幅いっぱい・白背景。PC Figma `2108:10846`。SP 専用デザイン無し（非表示）。メニューは**2階層**（1=大会・イベント等のリンク見出し / 2=各ページ）。家族名（武道 振興・普及事業）はメニューに置かない。PC は1階層目を見出し、2階層目を4列で出す。2行リンクがある row は高さを揃え下線をセル下端に揃える。詳細: `LOCAL_NAV_DEPENDENCY_AUDIT.md`
- CPT `event` + `event_cat` は Theme `inc/custom.php`。**2026-10-06 Human 指示:** 問合せ先は WYSIWYG。一覧の遷移リンクはタイトルだけ。問合せ先の `<a>` は記事ごとの任意で、あるときだけ下線。カテゴリは `event_cat` をブロックエディタのサイドパネルで選ぶ（ACFでは作らない）。**2026-10-02** の開催日・開場・開会・投稿選択（詳細 / リンク / なし）はそのまま。旧 `event_status` / `event_time` / `event_capacity` / `event_fee` / `event_host` は現行イベント表示では使用しない。空項目は出さない。
- **イベント一覧 Visual（Human 2026-10-02）:** PC `1619:9554` / SP `2991:11982`。カテゴリ owner は既存 taxonomy `event_cat`（ACFで重複フィールドを作らない）。タブ表示は `全て / 一般 / 武道 / 書道`、1ページ10件、選択月内を開催日昇順。PC は12か月表示、SP は選択月の前月 / 当月 / 翌月の3か月表示。イベント行は1カラムの交互背景で、旧2カラムカードへ戻さない。SPでは日付・曜日・カテゴリを左列、タイトル・時間・問合せ先を右列に置く。
- **Human 2026-09-24: 武道の一覧・詳細は終了。次の指示があるまで触らない。** 対象は `/publications/budo/back/` と `budo-book` 詳細。最新号は同じ詳細部品（`_budo-detail` / `_budo-body` / `_budo-related` / 総索引）を使うので、指示があるまでまとめて触らない。**2026-10-06 の例外:** 月刊武道の `budo_size`（版型）はフィールドと詳細出力から外す。`budo_teiki`（定期購読料）は textarea の改行を `<br>` にする。書写書道の版型・ページ数は残す。月刊「書写書道」バックナンバーの連載リストだけ最大5件、別タブの外部リンクにする。号詳細の連載リストは全件・PDFのまま。
- **Human 2026-09-25: 単行本の一覧・詳細は終了。次の指示があるまで触らない。** 対象は `/publications/budo/books/` と `tankoubon` 詳細、および `module_publicationBook.css` / `_book-detail.php` / `_book-list-card.php`。
- Gutenberg ボタンスタイル「小ボタン」= `is-style-small`（Figma btn-02）。wrapper `.small` も互換で残す
- ブロック スライダーは Human 2026-09-04: `parts2.php` 用に `acf/` へ追加してよい
- `parts.php` / Form / Formidable は触らない
- `parts2.php` は Human が編集許可した参照ソース（post 661）

---

## 未公開固定ページとメニュー階層（Human 2026-12-15）

全案件共通契約。詳細は `docs/wordpress-menu-unpublished-items.md`。

- 下書き・非公開・確認待ち・予約でもメニューから外さない。タイトルは残し、リンクは付けない。配下はその子のまま
- タイトルを消して配下だけ出すと階層がずれるので禁止。ゴミ箱・削除で項目が無いときだけ配下を最上位へ出さない
- ヘッダー／メガ／フッター／ローカルナビなど固定ページ紐づけメニューすべて。確認はログアウト状態
- hover 下線・色変化は `a.…:hover`（または `[href]`）だけ。例症状: 「武道 刊行物事業」を下書きにしたときヘッダー項目が増えすぎた

## ディレクトリーマップ / メニュー（Human Authority 2026-09-03）

正本: [`DIRECTORY_MAP.md`](DIRECTORY_MAP.md)

- これから言うメニューも、このマップの path / 階層 / 種類に合わせる
- 2026-09-04 Human: メニューは **作成済み**。作り直さない。追加 locaton はマップから載せる
- 2026-09-03 Human: メニューは **4本**。赤ハンバーガーメイン=`global-nav`（Figma SP/PC overlay の項目。URL はマップ）。サブハンバーガー=`sub-nav`。PCメガ=`mega-nav`（Figma 4本＋中身。URL はマップ）。フッター=`footer-nav`（指定10件を1本。見た目2列）。グループ見出しのみ `/`。固定ページはマップ全件（CPT一覧・外部ページは除く）
- PC メガの特殊パネル（Human 2026-09-15 / Figma `2206:9672`）: 外観 → メニューの CSS クラス。L2 に `_megaGrid`（セクション積み + グループ3つ以上は全幅、他は2列）。L4 グループに `_megaCols`（ダッシュ子を2列）。事業案内に限らず同じクラスで使える
- 作るときは完全一致より、マップからそれなりに載せる
- 種類「ナビゲーション」= ナビゲーションテンプレート + **画像付きビジュアル**（`page_img`）
- デフォルト（固定ページ等）= **黄土色**タイトル帯（`page_img` なし）
- マップ上の誤字・空行は無視する

---

## Figma

- **2026-10-02 Human Authority:** 最新デザイン正本は Figma `D4c05PxMEw6oZxgRggfcks`。この file だけを最終 Visual authority として LIVE 再取得する。
- PC page: `0:1`
- SP page: `114:5409`
- イベント一覧 PC: `1619:9554`
- イベント一覧 SP: `2991:11982`
- イベント詳細 PC: `1632:10382`
- それ以前の `gFQN86tMpcUxkvY1pcXvN3` / `8IPfWSLrXPBQlw3xGyV3an` / `d1pD6gL2Sqal8Cf6h9WLp6` / `OtS7731mhY2oD44HSpdADo` / `jqYoPtusYfTeDqRegMCsx3` / `zMjOY4euPBi9T23y7ZSM6y` は historical/audit 参照専用。
- Visual の正本は上記 Figma。既存実装の正本は Theme。差分は Theme をこの Figma へ合わせる。
- Figma から入れる画像（Theme / LP / HTML 共通）: 写真・ラスターは **WebP**。logo / icon はベクターをアウトライン化して **SVG**。短命 URL は直貼りしない。ラスターしか無い logo はトレースしない。正本は `AGENTS.md` Images 節 / `docs/image-gradient-visual-tolerance.md` / `config/frontend-raster-asset-export-policy.yaml`。Budokan Theme 適用は `THEME_RULES.md` 節 12

---

## PC メニュー overlay（Human Authority 2026-09-11）

現行 PC open menu は `2096:6235`（1380×768）。暗幕色は `2182:8277` = `rgb(51 51 51 / 0.9)`。検索 overlay は `2295:8023`。

- 暗幕は **width 100% で viewport 全体**。右 888px を `clip-path` で欠けさせない
- 白パネル（888px）は viewport **上端から**ヘッダーを覆う。`--header-height-PC` 分下げない
- ヘッダー GNavi / EN / 検索 / MENU は **`visibility: hidden` しない**。暗幕とパネルが覆う
- PC の × はパネル内 `#gn_close`（top 20 / right 30 / 60×60）。ハンバーガーを × にしない
- メニュー open でヘッダーを `position: relative` にしない（`_contentFixed` の padding と二重になり背景が落ちる）
- 閉じは検索パネルと同じ: 中身を崩さず 0.3s で右へ隠す。`_closing-menu` 中は `_open-menu` を残す
- sticky ヘッダー stacking のため、PC 開時の全面暗幕はヘッダー SC 内（`header::before`）で描き、白パネルをその上にする。兄弟 `#overlay` だけ上げてパネルを暗幕の下に入れない

ポータブルな判断（次案件）は `docs/frontend-quick-contract.md` 節4。この節の px / node は Budokan 固有。

---

## 実装順 / 全体俯瞰（Human Authority）

基本の土台は固定する。

```text
0. Theme 観測 → この Theme 専用ルールを短く固定
1. Header / Footer
2. パーツ集（parts.php 変更なし）
3. それ以降はページ順・TOP順を固定しない
```

3以降は、実装前に **Figma全体 / Theme全体 / WordPressのデータ構造** を見て、最も手戻りの少ない順に組み替える。

- 同じ UI family が `通常ページ / archive / single / TOP / sidebar / card` にあるか先に探す
- ある場合は、どれが **標準形・マスター・データ正本** かを先に決める
- 通常一覧や共通moduleがマスターなら、TOPを先に作る必要はない。TOPは派生・改良型として共通部品を使う
- 「今このセクションを見ているから次も隣」という理由だけで順番を決めない
- 既存Theme / Component / CSS / PHP / taxonomy / libraryをReuse-Before-Buildで確認してから新規実装する
- 一度決めた順番も、全体確認でより滑らかな依存順が見つかったら変更してよい
- ただし1つの実装単位の中では **SP Figma確認 → SP実装 → SP Runtime QA → PC拡張 → PC Runtime QA → 最終diff** の順を守る

Form は Human 担当のためこの順に含めない。

---

## Agent への短い命令

1. 本ファイルと Theme を先に読む
2. 実装前に Theme 専用ルールを短く決める（命名・Header/Footer・pattern・enqueue）。breakpoint は CURRENT_AUTHORITY の 768/1280 契約に従う（header 1080 は無視）
3. CSS は frontend-quick-contract に従う（通常 content は Flow/Flex/Grid 優先。absolute 極力避ける）
4. パーツ集は `parts.php` を変更なしで使う（タグ追加禁止）
5. form は触らない
6. TOP カレンダーは FullCalendar + Google Calendar。自前カレンダーを作らない
7. `ref002` 名の新規ファイルを作らない
8. デザイン変更前提で、Theme に合わせて載せる。運用未確定・契約変更は Human が明示するまで変えない
9. Header/Footer/Parts後は順番を固定せず、Figma/Theme/WP全体からcomponent familyと依存関係を調べ、マスター→派生の順を優先する
10. SP base → SP Runtime QA → PC extension → PC Runtime QAを1単位として完了させる
11. ミス・手戻りは `IMPLEMENTATION_LEARNINGS.md` に「事象→原因→次回ルール→一般化範囲」で残す
12. 再現可能な学びは evidence / playbook candidate に戻すが、自動で Company Policy へ上げない
13. Figma は本ファイルの file key だけを LIVE 取得する。旧 file は見ない
14. ACF フィールドは本ファイルの表だけ使う。`acf/` と `acf-export.json` を再読しない
15. サイト階層は `DIRECTORY_MAP.md`。メニューは既に作成済み。ナビゲーションは画像ビジュアル、デフォルトは黄土色。刊行物の一覧は CPT ネイティブ archive ではなくマップ path の固定ページが CPT を query する。詳細だけ CPT single。正本は `PUBLICATIONS_CPT_ARCHITECTURE.md`
16. 現行サイト Theme 参照は手元 `C:\htdocs\f-nipponbudokan\wp\wp-content\themes\budokan`。クラス移植禁止。query / skip-latest / tax `book` / CFS→既存 ACF 名だけ継承する。正本は `PUBLICATIONS_CPT_ARCHITECTURE.md`
17. 流用しうる塊は明示パラメーター。`body.home` で再利用 UI を縛らない。正本は `THEME_RULES.md` 節 13 / `docs/wordpress-acf-policy.md`
18. 固定ページも CPT もテンプレは 頭ACF / 本文ブロック（既存 Parts。他件一覧は投稿一覧ブロック）。分割に迷ったら Human。`PUBLICATIONS_CPT_ARCHITECTURE.md` 節0
19. **空フィールドは出力しない。** 値が無いときに「非売品」「データなし」「未選択」等の代替文言をテーマ側で出さない。ACF JSON に移行メモ（CFS、非売品、型変更の説明）を書かない。フィールド名と型を勝手に変えない。対象: `group_nbk_displaytime.json` / `group_nbk_gekkan_budo.json` / `group_nbk_gekkan_shodou.json` / `group_nbk_rensai.json` / `group_nbk_sousakuin.json` / `group_nbk_tankoubon.json`
20. 当面の実装単位はイベント / 書写書道 / 武道 / 単行本の一覧＋詳細。早見表は `FOUR_FAMILIES.md`

---

## 並列作業レーン（Human Authority 2026-09-04）

同じ Theme を Human と Agent が同時に触るときは write-scope を分ける。共有ファイルは片方だけ。

**Human**

- Form は従来どおり Human 担当

**Agent**

- TOP: `css/project/top_*` / `template-parts/_top-*` / `front-page.php`
- パーツ集の見た目: `css/blocks/` と `css/module/`（`parts.php` は読めるが編集しない）
- runtime ホットリロード / PHP limits など `runtime/wordpress/` 基盤

**両方触らない**

- `css/style.css` / `css/global/variables.css` / `css/layout/`
- `inc/front.php` / `header.php` / `footer.php` / `_header.php` / `_footer.php`
- ACF JSON / `parts.php` / Formidable
