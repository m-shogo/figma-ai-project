# Learnings

## 案件中の FB

| 日付 | W | 何が起きたか | 直したコミット |
|---|---|---|---|
| 2026-11-20 | W10 | Figmaの1行表示に合わせて `line-height: 1` のままにすると、2〜3行に折り返したときに行間や固定高さが破綻し、後戻りしやすい。通常テキストは原則 `1.3` にし、複数行・PC/SP/中間幅を事前チェック。例外はアイコン等の理由を記録。 | [5649ee9](https://github.com/m-shogo/figma-ai-project/commit/5649ee90fe9d17dd4e763093d211aeab45b75dc7)（仕様化） |

| 2026-11-20 | W9 | ベースThemeのサンプル機能を案件仕様と誤認するリスク。今回CPTは不要なイベントのみだったので登録処理をコメントアウト、関数は学習用に保持。ほかのCPTを創作しない。 | `theme/inc/custom.php`（登録無効化） |
| 2026-11-20 | W10 | Human再確認: `nowrap` を使わない、150〜200%の文字拡大専用QAは過剰。通常テキストの2〜3行とPC/SP/中間幅に集中し、Figmaの座標を固定レイアウトに写経しない。 | `docs/SPEC.md` / `docs/IMPLEMENTATION_CHECKLIST.md` |

W は `docs/agent-human-fb-weak-spots.md` の W1–W10。

- 2026-12-22 W9: 時間割写真が1枚のとき、PCは写真枠を1枚幅268に縮め、SPは画像を2枚時の半分幅のままにしていた。Human指示で1枚は2枚分の横幅、0枚は `jwsnj_courseTimetable_list` を横幅いっぱいにする。
- 2026-12-24 W7: 特長カード見出しを `align-items: center` にすると、1行ではさくらと揃うが、折り返すとアイコンが2行の中央へ下がる。見出しは上揃えにし、1行目の光学中央へ合わせる。
- 2026-12-25 W7: hero 吹き出し `384:1457` / `390:856` は path が上向き三角形で、Figma 側は 180° 回転して下向き。保存 SVG が回転前バイトのままだったので、描画どおり下向き path に直した。
- 2026-12-25 W7/W10: 同じ吹き出しを Figma 見本の `left: 73px` で固定した。英語ピル幅は `News` / `About us` / ページ slug で変わる。現行 Figma はピル中央に尻尾を置く。向きだけ直して中央を見ないと、Human が「overview に対して真ん中になってない」と再指摘する。slug や文言が変わっても `left: 50%` + `translateX(-50%)` でピル中央を保つ。
- 2026-12-25 W7: 吹き出し SVG は三角形全体に `#E4FBC9` の内側 stroke があり、上辺も緑線になる。Figma の組み立てではピルが後ろから被さり、en 枠 39px に対してピル 26 + 尻尾 14 で 1px 重なる。実装は img がピルより前面なので、1px 重ねても上辺の緑線が残る。上辺 2px を白で隠し、`top: calc(100% - 1 * var(--to-rem-func))` で Figma と同じ 1px 重ねにする。
- 2026-12-25: Human「指示優先でね」。松崎 FB と Figma が食い違う表の左寄せ・虫眼鏡 20px・SP ヒント中央は、Figma へ戻さず指示を正本にする。完了報告でこの差を未解決 CONFLICT として並べない。
- 2026-12-25 W7: SP 固定 CTA の下に隙間が見えた。原因は `viewport-fit=cover` なのに、ホームバー分の `padding-bottom: env(safe-area-inset-bottom)` を背景なしの `.jwsnj_spCta` に置いていたこと。色は子リンク側なので、iPhone では色面の下に透明帯ができ、本文が見えた。local 375 では inset が 0 なので隙間 0 に見え、見逃した。対策は safe-area を塗っているリンクの padding と `min-height` の両方へ移すこと。padding だけ移して `min-height: 60px` のままにすると `border-box` でバーが縮む。確認は inset 0 と 34px 相当の両方で、バー下端と画面下端の差、リンク高さ、メニュー開閉を測る。実機 iPhone は未確認。証跡は `research/frontend-learning-evidence-jwsnj-sp-cta-safe-area-2026-12-25.yaml`。全案件ルールへはまだ上げない。
- 2026-12-25: Human「footer に `.global_footer { padding-bottom: 60px }` でいいよシンプルに」。それまでの SP CTA 分の空きは、Footer 直後の隠し複製 `.jwsnj_spCta.is-space` だった。Human 指示で複製をやめ、CTA が出る幅だけ `.global_footer` に 60px を足す。1080px 以上はバーが消えるので下余白は 0。iPhone の safe-area ではバーが 94px になるので、60px だとフッター下端がバーに隠れる。実機は未確認。
- 2026-12-25: Human「テスト多いし長い、やり方考えないとコンテキスト無駄に消費しちゃう」「他のプロジェクトも同様だよ？」。jwsnj の完了前確認で、スクリプト追加・撮り直し・スクショ/JSON の会話展開が context を消費した。Human が全案件適用を確定したので、正本は `docs/agent-human-fb-weak-spots.md` 完了前 16 と `AGENTS.md`。

## 2026-12-11 — 編集用パーツが編集画面に出ない

- 小ボタンは表示CSSだけがあり、標準ボタンのスタイル選択肢がなかった。スライダーはACF登録済みだったが、編集画面の挿入許可リストに入っていなかった。
- 小ボタンのスタイル登録とスライダーの挿入許可を追加した。ローカルWordPress 7.0.2・ACF PRO・Edgeで「輪郭」の次に小ボタンを選択し、スライダーに画像とキャプションを1件追加。下書き保存・再編集で両方の設定を保持し、プレビューに表示されたことを確認した。
- 今後の受入手順は [実装品質チェックシート](docs/IMPLEMENTATION_CHECKLIST.md) を参照。

## 閉じるときの振り返り

- W ごとの件数:
- 一番多かった種類と、その原因:
- 次の案件で着手前にやること:

## 2026-12-15 — リンクなしメニューを span にしない / page.php シェル同期

- リンクなし項目を `span` にすると、`.gn_links-02 .menu-item a` など **`a` 前提の見た目 CSS**（幅・padding・font）が外れる。**href 無しの `<a class="…">` を残し、hover だけ `[href]`**。同じ失敗を繰り返さない（正本 `docs/wordpress-menu-unpublished-items.md`）
- **オリジナル以外の共通シェル**（`search.php` / `404.php` / `templates/template-form.php`。旧 oneColumn / oneColumnWide は削除）は、`page.php` の **MV → 本文 → パンくず（フッター側）**・`jwsnj_fixedPageMain` / `jwsnj_fixedPage` に合わせる。`page.php` を直したら同じ差分をこれらにも入れる。コース等の専用テンプレートは対象外。全案件 routing: `AGENTS.md` + `docs/wordpress-page-shell-siblings.md`（Human が「form テンプレとかも覚えて」と明示）

## 2026-12-15 — 未公開固定ページでもメニュー階層を崩さない（全案件契約）

Human 正本を Git へ記録した。短い routing は `AGENTS.md`、詳細は `docs/wordpress-menu-unpublished-items.md`、Budokan Current Authority にも pointer。

- 原因: WP が draft/private/pending/future の object 項目を閲覧者向けメニューから外し、親喪失で配下が最上位へ繰り上がる
- 対応: 外さない・タイトル残し・リンクなし・配下は子のまま・全メニュー経路・ログアウト確認・hover は `a.クラス:hover` のみ
- jwsnj 実装: `theme/inc/menu.php`（`wp_setup_nav_menu_item` で残す・URL 空、`wp_nav_menu_objects` で孤児剪定、全 Walker で `jwsnj_menu_anchor_*`）。ナビ CSS は hover を `[href]` 限定
- **罠:** リンクなしを `span` にすると `.gn_links-02 .menu-item a` 等の見た目 CSS が外れる（SP lower など）。**href 無しの `<a>` を残し、hover だけ `[href]`**。SNS の `gn_sns-link` と同じ型
- 確認はログアウト。ログイン中は下書きを読めるためリンク付きのまま見える（契約どおり）

## 2026-12-11 / 2026-12-15 — コミット報告と次案件向け反省（#921 周辺）

### 報告の不足（上げる Theme と残す Theme を分けなかった）

- PR #921 マージ直後の報告で、「見出し CSS と `css-qa-results/` は対象外でローカルに残した」と**一言**触れただけだった。
- Human が求めるのは、次のように**分けて**伝えること（W12 / `AGENTS.md` 完了前チェック12）:
  1. **Git に上げた Theme ファイル**（本番・他環境へ載せる候補）
  2. **意図的に上げなかった Theme 差分**（何が・なぜ・テスト破壊の有無）
  3. **上げない成果物**（`css-qa-results/` 等）
  4. **Theme に入らない作業**（管理画面・メニュー名・投稿・ACF 値）
- 当時の未 push Theme は `projects/jwsnj/theme/css/blocks/wp-block-heading-style.css`。`parts-heading-contract` を壊すローカル変更のため #921 に混ぜず残した。2026-12-15 時点の `cursor/jwsnj-preschool-finish` ではこのファイルの未コミット差分は無い（ブランチ切替等で消えた。必要なら別作業として再確認）。

### #921 で実証した技術メモ（jwsnj / 次案件でも手順として有効）

| 観測 | 対策 |
|---|---|
| カテゴリ chip の `min-width: 80rem相当` が `max-width: 100%` に勝ち、root 200% で行・文書がはみ出す | `width: calc(80 * var(--to-rem-func)); max-width: 100%; min-width: 0;`。短いラベルは通常 80、狭い列では縮む |
| `min-width: min(100%, 80…)` だけだと短いラベルが 80 未満になる | 上記の `width` 固定 + `max-width`。`max(80, max-content)` も短い側は 80 だが長い文言の扱いが別 |
| Firefox の `display: inline` タイトルは `clientWidth: 0` で `scrollWidth <= clientWidth` が偽 FAIL | 行全体の `fits` に加え、inline タイトルは painted clientRects が body 内かで判定 |
| media sideload が `name-1.webp` / `-scaled` になる | QA はファイル名完全一致ではなく stem + 数字 suffix を許容 |
| `$args['items'] === []` を「未指定」と扱うとサンプルが戻る | `isset($args['items']) && is_array(...)` なら空配列も明示値として採用 |
| fiscal カテゴリ overlay の記事位置比較が Firefox 320 で間欠 FAIL | open 前後で `document.fonts.ready` と未完了画像の load/error を待つ（本番 CSS を複雑化しない） |
| 赤 CI のまま merge しない | 今回の変更に関係する check が緑なら merge する。無関係な長い job の完了待ちで会話を止めない。force / `--no-verify` しない |
| この repo の push は `m-shogo` | `matsuzaki-codia` active だと 403。`gh auth switch --user m-shogo` |
| コース変更で `wp-form` 全体を待つとマージが遅れる | 幼児部 WP QA は `wp-preschool` 独立ジョブ。フォーム・ナビ等の長い直列検査はコース専用変更では起動しない |
| `wp-form` 1本に実WP検査を直列すると約15分かかる | form / nav / parts / blocks / editor / news を独立 job にする。検査は残し、待ち時間は最長 job に揃える |
| 1ファイル変更でも kitchen-sink path で全 suite が走る | `scripts/jwsnj-ci-scope.mjs` が変更面の job だけ起動する。共有 CSS / JS は範囲を広げる。2回目 push は今回差分だけ。全件は必要なときだけ手動実行。毎日 schedule は置かない |

### 固定ページ I/O（runtime 共通）

- 共有プラグイン `runtime/wordpress/plugins/menu-only-import-export/` に固定ページの書き出し/読み込みを追加した（v1.4.0、配布 ZIP 同梱）。
- path で照合、欠けたページは作るが JSON に無い既存は消さない。メディア・ページ参照・ACF meta・front/posts 割当を含む。
- **案件 Theme ではなく runtime**。次案件でもローカル間移行に使えるが、本番ライセンス・権限・破壊的 import は別判断。

### 次案件の着手前にやること（移植候補・未昇格）

1. コミット／マージ報告の最後に、上の4区分を必ず書く。
2. News 系 chip や「最短幅を保ちつつ狭い列で縮む」箱は、最初から `width` + `max-width: 100%` + `min-width: 0` を検討する（案件の数値は Figma 正本で決め直す）。
3. ブラウザ QA はエンジン差（Firefox inline / scrollWidth）を先に疑い、計測を直すか layout を直すかを切り分ける。
4. fixture メディア名は WP の sideload 命名を前提にする。
5. empty CMS / empty `$args` と「未指定」を混ぜない。
6. 間欠位置比較はフォント・画像の settle を先に足し、本番 CSS を間欠用にいじらない。
7. 共通 Foundation（色・フォント・画像形式・reset）を section より先に照合する（既存 `docs/frontend-foundation-preflight.md`）。

PROJECT_ONLY の観測と手順候補。数値・fileKey・禁止事項を他案件へコピーしない。共通昇格は証拠と `docs/knowledge-promotion.md` のレビュー後。

## 2026-11-21: repeated token audit stalled (recovery)

- Symptom: repeated attempts to inspect all 116 CSS/PHP/JS files consumed connector calls without completing a reference inventory or code changes. The exact previous limit/error was not captured; do **not** assume an API rate-limit diagnosis.
- This run: local `rg` is installed but no repository clone was present; GitHub code search for the literal CSS custom property returned HTTP 422 (`QUERY_PARSING_FATAL`), while a punctuation-free search returned no matches (not proof of no references).
- Recovery: **do not repeat 116 individual reads or delete tokens based on empty search results**. Prefer a local clone plus one `rg -n -- 'jwsnj-color-' projects/jwsnj/theme`, if repository access is available. Otherwise inspect only files affected by the next concrete change and record coverage. Proceed with independent header accessibility work while the token audit is blocked.
- Figma PC `0:1` and SP `263:12` screenshots were retrieved. Required design-to-code skill was absent from the installed skills listing, so detailed design context was **not** obtained; no font or visual-parity claims.
- Verification: the header `:focus-visible` CSS rule was checked in the PR branch. Browser keyboard navigation and WordPress runtime remain deferred; PR CI must pass before merging.

## 2026-11-22: @Figma design context is operational — use it every run

- Human reiterated **`@Figma` is mandatory** for this project. Do not substitute an old screenshot, search snippet, or generic Figma mention for a fresh connected-tool read.
- Load `figma-design-to-code` skill first, create a file session, and fetch BOTH design context and screenshots for the relevant PC/SP/open nodes. Current relevant nodes: PC page `0:1`, SP page `263:12`, PC menu-open `599:2726`, SP menu `480:3954`, footer `221:335`. Whole-page design context may require selecting a child node; the three component nodes returned actual high-fidelity context on 2026-11-22.
- **Do not keep reporting `get_design_context` as unavailable based on earlier runs:** this run successfully retrieved content for `599:2726`, `480:3954`, and `221:335`. Re-verify on new sessions rather than assuming availability or failure forever.
- Figma footer `221:335` confirms distinct decorative SVGs, a slogan, a logo, sitemap, contact and SNS presentation, green copyright strip, and page-top control. These are design evidence, not approval of phone number, SNS URL, external donation link, or Font Awesome Pro license.
- Reviewer must distinguish Figma SOURCE_CONFIRMED from actual assets downloaded, WordPress markup/CSS/JS implemented, static checks, and browser visual/runtime QA. No downstream phase until the Header/Footer gate is fully passed.
- Found a concrete regression: CSS uses desktop `min-width: 1080px` while JavaScript previously treated 1080px as mobile; align all related conditions and verify 1079/1080/1081px. Also ensure every mobile menu close path releases the scroll lock, including overlay and Escape.

## 2026-11-23: source-level parts transition and test integrity

- Human-approved project authority (PR #558) permits **parts catalog source implementation** with Header/Footer final SVG #524 and live WordPress/browser QA #523 separately deferred. Do not interpret this as full visual parity or permit unapproved URLs, CPT/ACF or unrelated downstream pages.
- PC parts `339:23` / SP `433:2015` design contexts are sparse at whole-page scale. Load precise child design contexts and screenshots before each component; this run verified heading, paragraph, list, bordered group and media/text nodes. Never use short-lived Figma download links in production code.
- PRs #559–#561 added focused component source changes and Node tests. However the existing CI workflow did not trigger for parts CSS or run their tests. PR #562 added paths and a parts Node test step to the **existing** JWSNJ Common UI Static QA workflow. Future component changes must confirm actual test-step success in job logs, not infer test coverage from an unrelated Project Guard PASS.
- PR #563 initially failed live CI despite correct numbered-list assertions: the older unordered-list test extracted CSS by searching a *comment* marking the next section. Changing the comment broke that brittle boundary. The recovery changed selectors to structural anchors in both unordered and ordered tests; rerun 3 GitHub checks SUCCESS before merge. Avoid coupling contract tests to comments or incidental formatting; assert semantically meaningful CSS declarations and existing selector ownership.
- A CSS change to shared Gutenberg selectors impacts fixed pages outside the parts catalog. Static/CI evidence only; record cross-page PC/SP, long text, viewport transitions, editor-side controls and WordPress runtime in #523 DEFERRED_RUNTIME_QA. Assets remain #524 BLOCKED until real bytes, SHA-256, rights, callsites and visual QA are verified.

## 2026-11-24: パーツ集Largeナビのsource差分

- PC `384:817` / SP `442:3079` を高精細contextで取得。既存ACF `navigation-large` のfield/PHPは維持し、Large専用CSS ownerを更新。PCは3列40px gap、SPは1列40px gap。画像比率3:2、radius5px、画像→本文24px、title18px/本文16px、本文内部20pxを照合。Smallナビは別仕様として変更しない。
- 長文のgrid/flex shrinkと折返し、focus-visible、reduced-motionを追加。画像・矢印装飾の完全一致は今回未実装。既存CMS画像/placeholderをFigma素材と同一とは認定しない。#524の素材作業と競合しないCSS変更のみ。
- 既存JWSNJ workflowのpathsへLargeナビCSSとテストを追加し、既存partsテストstepを利用する。実機PC/SP/中間幅、長文、keyboard、画像と矢印はPAGE-PARTSのDEFERRED_RUNTIME_QA。

## 2026-11-24: 公式 SVG は Cursor の Figma 取得で実体保存

- 以前の実行環境は `www.figma.com` の DNS が解けず、Issue #524 の SVG バイトを保存できなかった。この Cursor セッションでは同じ file から Footer `221:335`、SP 装飾 `279:2637` / `279:2687`、Header `221:334`、blossom `506:2533` の SVG を取得できた。
- 既存 `logo.svg` は公式の桜マークとバイトが違う。上書きせず、Header/Footer の呼び出しだけ公式ファイルへ切り替えた。CTA アイコンと箇条書きドット、blossom はバイトだけ保存し、未承認 URL や未解決の h4 には接続していない。
- 静的契約は `tests/official-svg-asset-contract.test.mjs`。表示・キーボードの実機確認は引き続き #523。
- パーツ集 `339:23` の未取得 SVG は外部リンク `ico-blank` だけだった。h4 と区切り線の花は `ico_blossom` と同一バイト。矢印・ページ内リンク・アコーディオンは Font Awesome で、SVG 化しない。
- TOP の残りベクターと写真は `src/images/top/` と `theme/images/top/` に保存した。写真は WebP。キャッチコピーの SP は PC と並びが違うので別 SVG。管理画面が持つ写真と未承認リンクは `front-page.php` へ直書きしていない。
- 他環境への引き継ぎは `docs/CURRENT_AUTHORITY.md` の「2026-11-24 公式素材は Git にある」と、`docs/DESIGN_FOUNDATION.md` の「残作業」。Cursor へ頼むのは未保存の Figma バイトだけ。保存済みの接続はどの環境でもできる。

## 2026-11-24: Codex desktop 接続とアコーディオン照合

- 実行環境はMacのCodex desktop local。Figmaプラグインのローカルcatalog掲載 `figma-design-to-code/SKILL.md` を直接読み、create_sessionとFooter高精細context/screenshotに成功。PC/SPパーツ集はsparseのためアコーディオン `344:1116` / `442:2906` とナビ `384:817` / `442:3079` を直接取得した。過去のskill取得失敗はこの手動環境の現在の状態ではない。
- 案件: 閉じた通常アコーディオンの左余白はPC/SPとも24px、右アイコン領域68px。既存desktopの32px上書きと余分な8px予約を除去。Q/A本文のflex子にmin-width:0を追加して長い非改行文字列による押し出しを抑える。
- Theme: iconのrotate状態は既存native detailsを維持し、reduced-motionでtransitionを停止。静的契約テストは実際のWordPress表示やkeyboard動作を証明しない。後者は#523の既存アコーディオンQAで再確認。
- 共通化候補（未昇格）: `git fetch origin so` はFETCH_HEADを更新したが、このcheckoutのorigin/soは別SHAだった。最新branch APIとFETCH_HEADの一致を確認してから分離worktreeを作った。`gh`の認証は無効でもGitHubプラグインとSSH fetchは成功した。秘密情報の取得やGit認証設定変更は行わない。
- scheduler: 同一chat heartbeat診断を登録。COUNT=1は「future runsなし」で拒否されたため、繰返しruleと診断後PAUSED指示を使用。自動呼出結果はまだ未観測。手動成功を自動成功として報告しない。旧ChatGPT毎時タスクは変更していない。

## 2026-11-25: H4・区切り線の公式花SVG接続（通常Chat、PROJECT_ONLY）
- 開始 so `36eceb51ecc9a1ff6a8334ec77f3adc6f4578538`。正式 figma-design-to-code skill、新規session、PC/SP H4 `344:901` / `442:2766` と区切り線 `344:1135` / `442:3204` の高精細context・画像を取得。既存の `ico_blossom.svg` を利用し、素材の再生成・再ダウンロード・SVG属性の書換えはしない。
- H4 は18px/500/1.4/5%・下20px・左装飾18px枠＋8px gap。通常テキストの折返しを保つため背景装飾とpaddingを採用。区切り線はnative hrの意味を保持し、背景レイヤーで公式花、白8px、緑50%の1px線を重ねる。SP 32px余白、PC 65pxのframeをCSSの17px装飾高＋25/23px marginで表現。SVGの固有比率を保つため高さ17px、横auto（Figmaの18×17枠との差は実機要確認）。
- 既存Gutenberg/editor ownerのみ変更。#523でPC/SP/中間幅・長文・リンク付き見出し・editor・隣接余白・SVGの実描画サイズを確認。source implementation と runtime visual PASS は別。自動スケジュールの復旧を意味しない。

## 2026-11-25: PC Footer sitemap の公式ドット接続（通常Chat、PROJECT_ONLY）
- Figma PC `114:523` / SP footer `506:1632` の高精細contextと画像を確認。PCは5.41839pxのドットと12px gap、Zen Kaku Gothic New medium 13px・5% letter spacing。SP referenceにはsitemapが見えないが、現行WordPress管理メニューと開閉機能を削除する根拠にはしない。
- PC既存 `.gfl_link-02` のownerで公式SVGを背景装飾として接続、13px/500/1.4で長文を自然に折り返す。固定メニュー項目、URL、階層、列構成、SP表示、CMS、SVGバイトは変更しない。既存の768px PC breakpointを維持。PC全体の3列構成とSP sitemap表示有無は別のsource/runtime review。#523で実描画・keyboard・中間幅を確認。

## 2026-11-25: H2の二色下線（通常Chat、PROJECT_ONLY）
- Figma PC `344:906` / SP `445:3209` の高精細contextと画像を取得。生成コードは単色borderと表現したが、画像は二色。正式figma-use skillを読み、読み取り専用Plugin APIで `344:907` / `445:3207` の実stroke paintを確認: 両色ともstop 0.16、横方向、bottom weight 3、main #28ac5f / base-lightgreen02 #eaffd9。
- 既存のH2 ownerとCSS tokenを再利用し、border-imageのhard stopで既存3px borderを描画。余白、見出し文字、HTML、Foundation値、H4は変更しない。生成コードの単色化を見抜くため、画像と構造が矛盾する場合は元のpaintを取得する。#523でPC/SP/中間幅の実描画・長文・editor/frontendを比較。自動スケジュールの復旧は未証明。

## 2026-11-25: 大・小ボタンの公式外部リンク SVG 接続（通常Chat、PROJECT_ONLY）
- PC `344:968` / SP `442:2832` の新規高精細context・画像、PC小 `344:985` と各iconのvariableを確認。公式保存済み `ico-blank.svg` は白13×12、大小で14×13/13×12の枠。色の反転はSVGを書き換えずCSS mask（contain）と既存色tokenで表現する。
- 大ボタンは既存右側pseudo、小ボタンは既存30pxの円を維持し、装飾だけ中央に重ねる。既存PDF/添付ファイル拡張子はSVG対象から明示除外しFont Awesomeを維持。target属性/URL/CMSは変更なし。PCの後段mediaが小ボタンに260px min-widthを再適用する重複を削除（大のbase指定は維持）。長文/hover/focusは既存ownerを維持。
- #523でブラウザPC/SP/中間幅、外部と添付/PDF、outline/hover、実描画と長文を確認。静的CIだけで視覚PASSとしない。本文の外部リンクは別PRで扱う。

## 2026-11-25: Gutenberg本文リンクの公式外部アイコン（通常Chat、PROJECT_ONLY）
- PC `344:968` / SP `442:2832` と外部アイコン `344:1029` / `442:2882` の高精細context・実画像、variableを取得。両アイコンは14×13枠、foreground main-orange #f0813b。本文のコーラル #ec6b61 とは別。保存済み白SVGの形をmaskで利用し、該当ownerだけの色として指定する（Foundation token追加なし）。
- 既存Gutenberg本文、リスト、表のリンク選択を維持し、ファイル種類の判定・フォーカス・hover・リンク属性は変更しない。共有 `.module_textLink` はヘッダー/フッター等への波及があるため今回変更しない。#523で折返しとアイコンのベースライン、色、PDF/file優先、editor/frontendを確認する。

## 2026-11-25: Largeナビの右下装飾（通常Chat、PROJECT_ONLY）
- 新規sessionでPC `384:914` / SP `442:3081` の高精細context・画像と親metadataを確認。白い48px四角（左上radius20）と右下32px緑丸、FA Regular f061 10pxが未実装。既存画像のoverflowと3:2は維持し、Large専用CSSの装飾だけを追加。画像とCMSリンク、ACF、Small、実際のhover動作は変更しない。既存is-disabledのカードには矢印を付けない。
- PC/SP両パーツ索引のナビはLargeの3columnのみ。Smallナビの独立デザインは未確認。スライダーは単一画像＋キャプションで操作/管理仕様未確認。既存Smallや新規slider/CMSは推測実装しない。#523で画像拡大中の重なり、キーボード、長文、リンク無し、PC/SP/中間幅を確認。

## 2026-11-25: リストの累積余白と native numbering（通常Chat、PROJECT_ONLY）
- PC `344:936` / SP `442:2795` の高精細context・画像を取得。子bulletは親左端から24px、子本文42px。既存親liの18pxにさらに24pxを加えていたため、子ulのpaddingは6pxに修正。12/8px間隔と色、文字は維持。
- 番号リストは既存独自counterがHTML start/reversed/valueを無視するため、暗黙のlist-item counterへ変更。番号の左揃えは実画像（1./10.とも左端）に従う。注釈と通常リストの隣接marginは既存48pxの高詳細度ルールより優先して20pxへ。注釈と他種類ブロックの余白は別実機確認。
- 既存WordPress構造・ACF・Foundation変更なし。#523で実ブラウザの番号属性、混在入れ子、長文、隣接余白、editor/frontendを確認する。静的CIは実描画保証ではない。

## 2026-11-25: ギャラリーのズーム装飾（通常Chat、PROJECT_ONLY）
- PC `344:1079` / SP `442:2973` の高精細contextと実画像、zoom `344:1106` / `442:3063` / `442:3069` の変数を照合。44px円・FA f002 20pxは既存ownerに存在。右下0pxとopacity hoverだけが不一致のためギャラリー限定でPC20px/SP16pxの内側配置と白背景/緑文字への反転を追加。
- 既存 .lightbox_wrap は common.js の画像ラップ処理が生成する。既存リンク/WordPress lightboxの操作・外部/PDFの装飾・他画面は変更せず、focus-visible/focus-withinとreduced-motionも装飾側に対応。実際のnative triggerとの重なり、開閉・フォーカス復帰、画像比率、キャプションへの干渉は #523 で検証する。実機PASSではない。

## 2026-11-25: Media & Text の配置と編集設定（通常Chat、PROJECT_ONLY）
- Figma PC `344:929` / SP `442:2788` 高精細context・画像でPC左410/右510、上揃え、SP画像→本文の縦積み、40px gapを確認。WordPress公式Gutenberg media-text style.scss と公式ブロック説明を参照し、coreが子にgrid-column/rowを指定し、通常のstackは600px、inline幅の上書きはstack時のみ、画像左右・縦位置・stackの選択が編集者設定であることを照合。参考: https://github.com/WordPress/gutenberg/blob/trunk/packages/block-library/src/media-text/style.scss / https://wordpress.org/documentation/article/media-text-block/ 。案件の実機core版は未確認。
- 既存の無条件1列では中間幅に暗黙の2列が発生し得るため、既定410:510、右画像は510:410、768px未満かつis-stacked-on-mobileでのみ1列＋明示行にする。core同様、stack時だけ!importantでinline幅を上書きする。stack無効は横並び、既定は上揃え（center/bottom明示選択を維持）。既存画像/キャプション、HTML、ACF、Foundationは変更なし。
- #523で実機の600/601/767/768px、右画像、stackオン/オフ、カスタム幅、垂直配置・crop・長文、editor/frontendを確認する。静的QAは実描画保証ではない。

## 2026-11-25: Largeナビの未設定フィールドとリンク意味（通常Chat、PROJECT_ONLY）
- 新規sessionのPC 384:914 / SP 442:3081 高精細context・画像とACF group/既存CSSを照合。既存 href="" は pointer-events:none でもkeyboardに残り得る。URLはesc_url後に判定し、URLなし/有効な名前なしはhref/targetなしのplaceholder anchorとする。既存is-disabledのCSS/矢印非表示を再利用。外部targetは有効リンクのみ、rel=noopenerを付ける。
- 画像未設定時は公式代替画像の根拠がLargeナビのFigmaにないため、既存サンプルnoimage.webpを出力せず本文を保持。空rowはskip、画像のみでaltなしならリンクにしない。画像altは編集済みattachment altを利用し創作しない。ACF定義/Small/URL/画像素材は変更なし。#523で空/不正URL、画像なし、長文、tab/focus、editor/frontを確認する。

## 2026-11-25: SP表の横スクロール案内（通常Chat、PROJECT_ONLY）
- 新規sessionでPC 357:970 / SP 445:3237 の高精細context・画像を取得。SPの既存表は幅960px/横scrollだが案内表示なし。Figma内の案内はライブラリUIの画像参照でありスクリーンショット自体を本番素材には使わない。同梱MIT ScrollHint 1.2.8のCSS/JS・constructorのinline overflow/position変更を確認し、既存の手・矢印・案内表示を再利用。公式Flexible Table Blockの公開save.tsxでfigureのis-scroll-on-mobile、tableのis-stacked-on-mobileを照合（main、案件の3.9.0実機は未確認）。
- 既存の横scroll選択かつ実overflowがあるSPだけ初期化。ライブラリのinline変更を直後に復元し、PC設定やstack/既存ヒントを上書きしない。DOM追加の案内はaria-hidden、必要なtabindexとラベルは自分で付けた場合だけ解除。既存caption/ariaを尊重。フォーカス時に案内を隠し、reduced-motionを追加。HTML/ACF/表データ/ライブラリ本体は変更しない。
- #523で実機のプラグイン版、PC/SP/中間幅、複数表、scroll/stack設定、caption、長文・横overflow、touch/keyboard、案内位置と実描画を確認。Figmaのラスタ案内と同梱UIの完全一致は未検証。

## 2026-11-25: Footer最下段とページトップ（通常Chat、PROJECT_ONLY）
- 新規Figma sessionでPC 114:536 / SP 279:2805 の高精細context・画像を取得。copyrightの高さ60px、左余白PC80/SP20、Roboto Condensed 12px/5%、右60pxの四角ボタン #4dce83、FA Regular f341 16px。旧CODIAの固定丸ボタン40pxとスクロール量による表示切替を撤去し、通常フローのgridへ。既存WPサイト名/年とhref="#"、pageScrollのreduced-motion分岐は維持。hoverはSPECのmain color。長文で行高を伸ばせる。
- プライバシーポリシーはPCデザインにあるがURL/ページ管理が未承認のため追加しない。ロゴ/住所/電話/SNS/メニューは今回変更しない。#523で実機のクリック/Enter・スクロール・focus・長いサイト名・短いページを確認。別案件publication-runtime失敗（tankoubon detail the_content owner missing）は開始soで確認し対象外。

## 2026-11-25: Footerのサイトマップ配置と外部リンク（通常Chat、PROJECT_ONLY）
- 新規sessionでPC 114:484 / 114:523 / 154:2619 とSP 506:1632の高精細context・画像を確認。PCは左サイト情報308px/右サイトマップ541px、3列、列間80px、縦16px gap。既存WPメニューは同じWalker/同じlocationで保持し、列はCSS multi-columnで可変件数に対応。固定個数/タイトル/URLによる並べ替えはしない。DOMはサイト情報→メニュー。SPは既存開閉メニューを残し、情報の後に表示（FigmaにはSP sitemapなし、非表示はHuman確認まで保留）。
- PC最上位の外部リンクはFigmaのFA Regular f2d2 12pxと4px gapを既存tokenで復元。共通.module_textLinkは変更せず、既存file拡張子の表示は維持。Footer hover色はSPEC mainに修正。住所・電話・SNS・プライバシーURL・英語サイト名の新規固定値は未承認のため追加しない。
- #523で実メニュー8件/増減/子階層/長文、列バランス、タブ順、SP開閉、PC/SP/中間幅を確認。実機未検証、CSS columnsの可変配置は実装判断。#614 merge済み。

## 2026-11-25: FooterブランドコピーのPC/SP flowと拡幅注記（通常Chat、PROJECT_ONLY）
- Figma PC 114:422 / SP 279:2632 高精細context・画像と線279:1516/279:1567の変数を取得。PC注記「パズルとLEARN IN～の距離をあまり広げたくない。ブラウザ拡幅時は線を伸ばす」、両線main #28ac5f。SPはコピー→左右絵の一段、現行flexはDOM順の左絵がコピー前の別段に出る。SPを2列grid、コピー1行目、絵2行目、外側余白0に修正。
- PCは中央484px上限、gap40px、左右既存SVG各408px上限を維持し、外側の可変空間だけ1px線で延長。左+1px/右+19.16pxの中心基準はFigma座標と保存済み枠寸法から算出した実装値。1380px超の線接合、狭幅の縮小・実描画は未検証。既存SVGバイト/HTML/font tokenに変更なし。旧Footer全体の50px上余白を削除して既存コピー56/40pxの余白と二重にならないようにした。
- #523で375/320/767/768/1079/1080/1380/1920px、長文、線の接合と公式SVGの寸法・位置を確認。#615は全CI成功でマージ済み。実機なしで視覚一致を宣言しない。

## 2026-11-25: ページ内リンクの空欄・literal ID（通常Chat、PROJECT_ONLY）
- Figma PC 357:1022 / SP 442:2948 の高精細context・画像を新規sessionで確認。既存ボタンの寸法/色/折り返しは維持。ACF既存repeaterのタイトル/IDの空欄を除外し、有効行だけで列数を計算。先頭#貼付は1個だけ除去、空白/#を含むIDは無効扱い、その他のIDをrawurlencodeして保持。新しいID/slug/CMS項目は作らない。
- common.jsの既存pageScrollはjQuery selectorではなくdocument.getElementById＋decodeURIComponentで解決。存在しない/壊れたfragmentで動かないよう、初期ロードの先行scrollTop(1)も削除。既存ページトップ、header offset、reduced-motionは維持。模擬DOMで日本語・記号・無効ID・ページトップを確認する。実機の初期hash/クリック/keyboard/長文は#523。

## 2026-11-25: アコーディオンのopen余白・Q/A位置（通常Chat、PROJECT_ONLY）
- 新規Figma sessionでPC 357:938 / SP 442:2908 の高精細contextと実画像を確認。閉じた通常タイトル24px、開いたタイトル32px、Q/Aは通常幅Roboto Medium 24px・本文と中央揃え・16px間隔。既存CSSのQ/A 32px枠と上揃えを16px枠・中央揃えへ修正、既存通常Roboto tokenを再利用。開いた直接summaryだけ左32pxにする。開閉minusとQ/A装飾のselectorを直接所有要素に限定し、親open/_qaが子detailsの状態を巻き込まないようにした。
- 既存field.phpのrender_blockがsummary/title/button/content/innerを付ける契約を確認。PHP/HTML/ACF/画像/JSは変更なし。ネストされたdetailsの旧regex変換は別の潜在問題であり、本PRでは未修正・実機未検証。#523で通常/QA、open/closed、長文、nested、keyboard/focus、PC/SP/中間幅、editor/frontと実Robotoを確認。#617はマージ済み。

## 2026-11-25: details render_blockの所有境界（通常Chat、PROJECT_ONLY）
- Figma PC 357:938 / SP 442:2908 を新規sessionの高精細context・画像で再確認。#618は全CI成功でマージ済み。既存field.phpは子のcustom summaryを検出すると親の変換をskipし、逆に全summary/全details終端を置換すると子HTMLまで壊す。coreの内側blockが先にrenderされる契約に合わせ、先頭のouter details/素のsummaryと末尾のouter closingだけを変換。本文の子HTMLはbyte-for-byte保持し、既存custom/未知のsummary属性付き構造は変更しない。装飾iconのみaria-hidden。CSS/ACF/保存形式は維持。
- NodeテストからPHP CLIで実際のcallbackを隔離実行し、子render済み/生HTML、親のopen/name/id、inline rich text、再変換、未知形式を検証する。WP実機ではない。#523でエディター出力形式とnested/keyboard/focusを確認。

## 2026-11-25: 背景付きテキストボックス（通常Chat、PROJECT_ONLY）
- Figma PC 344:916/918/920 / SP 442:2774/2776/2779 の新規高精細context・画像を確認。薄緑 #f5fdeb、角5px、PC40/SP32px内側、H4と本文20px、PC2列40px/SP縦24px間隔。既存枠付きstyleと通常Columnsは維持。Gutenberg core/group と core/columns に明示選択styleを追加し、既存token・H4の公式blossom SVGを再利用。既存ACF、保存済み画像、Foundationは変更なし。coreの幅/stack設定を強制しない。1カラムに背景groupのみの場合はflexで高さ追従。
- ブロックstyleによるCMS表現は実装判断（新ACFなし）。#523でstyle選択、実エディターのwrapper/余白、heading+paragraph間隔、画像の有効geometry、長文、同高、PC/SP/中間幅、coreのstack設定を確認。#619マージ済み。静的CIのみ。

## 2026-11-25: 本文の太字とマーカー（通常Chat、PROJECT_ONLY）
- 今回開始時3e96c1c。並行runの#619/#620を検出し、アコーディオンPHPと背景boxの重複書込みを中止、最新c22af79へ切替。Figma PC 344:916/SP 442:2774 高精細context・画像とmarker 442:2784 の変数を取得。本文のstrongはZen Kaku Gothic New Medium 500、下線例は5px #ffebb3のマーカー。既存の段落外strongと通常underline、編集者が背景を明示したspanを維持し、段落だけにmarkerを適用。box-decoration-break:cloneで複数行に対応する。単一callsiteの色のためFoundation tokenは追加しない。既存インラインのunderline指定を上書きするためtext-decoration-lineに限り!important。
- #523で実機の太字weight、長文・複数行のマーカーの位置と色、既存リンク下線、明示背景、editor/frontend、PC/SP/中間幅を確認。CSSの書式対応は実描画PASSではない。

## 2026-11-25: ギャラリーの連続余白と可変キャプション（通常Chat、PROJECT_ONLY）
- 新規sessionでFigma PC 344:1079 / SP 442:2973 の高精細contextと画像を取得。連続ギャラリー間40px、画像3:2、画像-caption間20px、PC14/SP12px、カード上揃え。既存margin-large 48pxを連続galleryに限り40pxに修正。gridの上揃え、img/captionのflex伸縮抑制、captionのmax-height/overflow/text-shadowを明示して長文の自然な伸長を優先。既存CMSの画像・caption・lightbox、全カラム設定と公式素材を維持。新規サンプル写真やNoimageの固定出力は作らない。
- #523で実際のcore/gallery CSS詳細度、1〜3行以上のcaption、画像の実寸、隣接gallery40px、PC/SP/中間幅とlightbox keyboardを確認。静的テストは実機PASSではない。

## 2026-11-25: 大小ボタンのグループ間隔（通常Chat、PROJECT_ONLY）
- 新規sessionでPC 344:968/969・SP 442:2832/2833/2842の高精細context・画像を確認。大ボタンのSP16px gapを20pxに変更し、連続大ボタン群20px、大小群の切替40pxにする。小ボタンはPC横30px/行20px、SP縦配置。既存CMSのcustom width、ラベル折返し、リンク/FA/公式外部SVG、hover/focusは維持。旧PC共通gap上書きは除去。SP例の小ボタン群は30pxと20pxが混在するが、既存CMSに同一群内の区別がないため項目番号による強制はせず20pxで統一する実装判断。#523で長文、配置、編集者指定、group分割、PC/SP/中間幅の実描画を確認。

## 2026-11-25: 注釈リストと通常ブロックの隣接余白（通常Chat、PROJECT_ONLY）
- 正式skill、新規sessionでPC 344:937/SP 442:2796の高精細contextと960×118/335×199の実画像を確認。注記は内部10px・隣接20px。#609の既存リスト同士の修正を維持し、段落・画像・ギャラリー・グループ・カラム・media-text・ボタン・details・表・既存ページ内リンク/Largeナビとの隣接時に次のブロックのmargin-topを20px、前のmargin-bottomを0とする。通常flowとmargin非相殺の編集レイアウトで二重余白を抑える意図。heading/区切り線の独立したセクション余白、未確認ブロック、CMS、画像、Foundationは変更しない。
- #523で実際のcore/editorのblock gap、インライン指定、両方向、連続注釈、最初/最後、PC/SP/中間幅・長文を検証。静的契約は実描画保証ではない。#515はdraft・mergeable=false・別scopeのため変更しない。#524のIssue本文は古い素材状態を含むためFoundation正本の#599/#600を優先する。

## 2026-11-25: 本文リンクのPDF/添付アイコン（通常Chat、PROJECT_ONLY）
- Figma PC 344:1027/344:1028/357:924 とSP 442:3202 の高精細context・実画像を照合。PDF F1C1・橙 #f0813b、添付 F15C・coral #ec6b61、双方FA Regular 13px。既存のglyph tokenを維持し、Gutenberg本文リンクの疑似要素だけ寸法・色を指定。外部SVG、リンク先・編集者設定、hover/focus、ボタンと共有moduleは変更しない。Figmaのサンプルhrefを採用しない。
- 実機#523でPDF/添付/外部/通常リンクの隣接、折返し、keyboard/focus、FAの実フォント、PC/SP/中間幅、editor/frontを確認。共有moduleの個別デザイン根拠は未確定。

## 2026-11-25: Human FB — 小ボタン矢印の視覚的中央揃え（PROJECT_ONLY / 未解決）
- Human指摘: 小ボタンの矢印が中央に見えず違和感がある。よくあるフロント実装の失敗として、数値やCSSの形式だけでなくデザイナーの意図を読み、完成画面を自分で見て判断すること。以前の#579/#623等の静的PASSを視覚的な合格と扱わない。
- 新規Figma sessionでPC 344:971 / SP 442:2835の高精細contextと実画像を確認。30×30pxの円、FA6 Pro Regular F061 12px、文字領域のcap/alphabetic trim、8pxのラベル間隔。意図は円の中の矢印が見た目で均衡し、ラベルと一体に見えること。現行CSSは円とglyphを同じ疑似要素にしFlexで配置、親ラベルのletter-spacingが継承され得る。glyphのside bearing・baseline・実描画領域・使用フォントの差も候補。実装画像未取得のため特定原因・補正量は未確定。
- 再発防止: 要素boxの中心と実際に描画された形の中心（optical alignment）を分け、円/枠内の上下左右の余白、形の重心、ラベルとの軸、状態間の位置をFigma原寸画像と実装画像で照合する。普通の矢印、外部、PDF、添付、hover/focus、長文・PC/SP/中間幅で確認。拡大は原因分析用、最終判断は原寸。見た目を合わせるために既存のラベル位置やクリック領域をずらさず、必要な補正はglyphに限定し、推測の1px補正を共通化しない。FA/公式SVGを尊重する。
- 実装の視覚修正はOPEN。#523の実機受入で優先。数値指定・静的CI・Figmaの取得だけで修正済みや視覚PASSと宣言しない。類似の丸アイコン、矢印、開閉記号、ボタン内のアイコンにもこの確認方法を適用する。横断的な改善候補だが値や補正量を別案件へ自動昇格しない。

## 2026-11-25: ボタンの視覚的整列 — 共通規約 #627/#628 を実装へ適用
- Figma PC 344:971/344:969, SP 442:2835/442:2842 の高精細context・画像を新規sessionで確認。小ボタンは30px円、12px FA Regular、8px label gap、cap/alphabetic trim。外部SVGは13×12、大小の添付ファイルはF15B（本文のF15Cと異なる）。現行はcircleとglyphが同じpseudo、label tracking継承、externalだけ別配置、alignment classのspecificity差を発見。
- circle ::beforeとglyph ::afterを分離、外部含め共通の中心軸とhover色、label trackingを除外、独立glyphはフォントの実メトリクスに基づくline-height:1（trimなし）。alignment classで円が左端から動く競合をowner specificityで解消。大小ボタンだけF15Bへ変更、本文変数は維持。推測offsetなし、円/ラベル/リンク面/既存CMSを維持。
- Source correctionのみ。FA6 Pro RegularのTTFはconnector直接取得のサイズ制限を既存CIのfont outline testで解決。unitsPerEm 512、hhea asc459/desc-75、capHeight431、F061 bbox [0,-7,448,391]、F1C1 [0,-64,496,448]、F15B [0,-64,384,448]。3 glyphの縦ink中心=192でhhea line centerと一致。cap/alphabetic中心215.5へ寄せると12pxで約0.55pxの差になるためFigmaのtrimを機械移植しない。実際のbrowser font metrics/描画は別途確認。簡略化したCSS・system fontによる隔離Chromium 144 probeでは320/375/768/1000pxで30px circle・15px中心・長文・alignment class・hover色の幾何確認PASS（WP/FA実描画ではない）。小ボタンHuman visual defectは#523でOPENのまま。Figma/実装原寸、各glyphとhover/長文/PC/SP/中間幅で確認後に閉じる。

## 2026-11-25: 同系統の丸矢印レビュー — ページ内リンク・画像付きナビ
- 新規sessionでFigma 357:1022/442:2948（ページ内リンク）・384:1005/442:3085（大ナビ矢印）の高精細contextと画像を確認。24px mint円/10px FA Solid F063、32px green円/10px FA Regular F061・48px white corner。既存配置/寸法/色/ACFを維持し、ラベル/親のtracking・font-styleの継承をglyphだけ隔離、border-boxとuntrimmed line-height:1を明示。小ナビ未承認scopeは変更なし。
- FA Solid 900 TTF（Git blob e19253e7b2e409279f58b3da9ecd7ac0f064a59a）を直接読み取り、unitsPerEm512 / asc459 / desc-75 / F063 advance384, bounds[0,-32,384,416]を確認。Regular F061は#629のCIでadvance448/bounds[0,-7,448,391]。いずれもx中心=advance/2、縦ink中心192=hhea中心192。推測offsetやFigma trimの機械移植は不要と判断。実WP/browser描画でのvisual合否は#523のまま。


## 2026-11-25: ギャラリーの丸ズームアイコン（通常Chat、PROJECT_ONLY）
- 新規Figma session PC 344:1079/SP 442:2973の詳細contextと画像を確認。通常/反転は44px円、1px border、FA Regular F002 20px、PC20/SP16px inset。既存gallery限定ownerにbox-sizingとglyphのstyle/tracking/trim隔離を明示。単一glyphのため本文字間は継承しない。非gallery・外部/PDFのvariant、native lightbox、画像・CMSはそのまま。非対称な虫眼鏡の視覚重心は実描画なしで補正量を決めない。既存TTFテストでF002 outlineを記録するが視覚PASSではない。
- H3 PC 344:903/SP 445:3236の白文字/水色背景は正本と現行CSSが一致するが、WCAG contrast不足の可能性ではなく色値上の不足を確認。承認済み色を無断変更せずHuman/デザイナー判断待ち。次の候補: galleryのCMS列数（columns-1等）の既存仕様とscopeを確認。#523の実描画は未完。


## 2026-11-25: H2の内側strokeをCSS外寸へ翻訳（通常Chat、PROJECT_ONLY）
- 同sessionでFigma PC 344:906/344:907/344:908 とSP 445:3209/445:3207/445:3208を詳細context・画像・metadataで再照合。PC heading frame 70px = text42 + bottom28、SP 126px = text102 + bottom24。画像の3px線はその枠内。CSSは従来padding28/24にborder3を加算。stroke幅を局所変数にしpaddingから一度引くことで線込み28/24を再現する。色、16%分割、typography、後続40/32 marginと自然な複数行は維持。
- 隔離Chromium（system font、実際のWP cascade/Zen描画ではない）で320/375/767/768/960/1380幅の長文を旧・新宣言で比較。各幅で高さ差3px、線3px、padding21/25px、水平overflowなし。#523でeditor/frontendの実font・複数行・block gapを測定して視覚受入。H3配色は変更せず、gallery未指定の列数は元CODIAも固定gridだったため新しい列数仕様を発明しない。

## 2026-11-25: 共通UI総点検 第1回
- Fresh Figma PC menu 599:2726, SP menu 480:3954, footer 221:335 context + images; parts 339:23/433:2015 の全体contextは今回有効な出力なし。既存19 block CSSのうち15種の寸法/overflow/typography/focus関連宣言を抽出確認、残りの個別精査は未完。#629/#630の修正は再実装しない。
- SP navの100lvhはbrowser chrome表示中の可視高さを超えるため100vh fallback + 100dvhへ変更。既存PC height:auto維持。可変ラベルのflex itemにmin-width:0を追加（既存footerと同じ）。実機のaddress bar変化、末尾到達、長文は#523で未検証。
- Header/FooterのFigmaと現行templateに構造差あり（header CTA/英字名、footer contact/SNS/privacy/copyright）。未確定CMS・URL・素材#524と既存承認を先に照合する。勝手に追加しない。配色はHuman指示で変更対象外。

- 2026-11-25: tabsの57pxはコメント内の無効な旧装飾指定だった。誤検出を訂正し不要コメントを削除。既存横スクロールを保持し、単一タブの長文が表示領域を超えないようmax-inline-size/overflow-wrapを追加。lightboxは90vh fallbackと90dvhを併記。配色変更なし。実機未検証。

## 2026-11-25 — 小型ACFナビの実装健全性点検

- Figma `384:817` / `442:3079` の大型ナビと区別し、小型ナビは既存の画像左・文言右の構造を保ったままCMS長文で `min-width:auto` が横溢しないようflex最小幅・画像幅を限定。
- 小型ナビの元実装はURL未設定でも `href=""`、未設定画像時にCODIAサンプル `noimage.webp` を表示し、空行を描画する可能性があった。URL無しは非遷移、完全空行はskipし、サンプル画像は使わない。画像とタイトルの二重読み上げを避けるため画像は装飾扱いに限定。
- 小型ナビ専用のFigma高精細nodeは今回未照合。構造維持のソース健全性修正であり、正確な画面一致やブラウザ検証をPASSとはしない。

## 2026-11-25 — 中間幅でのGridトラック長文耐性

- PCメガメニュー `.gnl_list-02` と小型ナビPC2列は `repeat(n, 1fr)` だと最小コンテンツ幅が広い場合に横溢の原因となる。固定列数はFigma通り維持し、トラック最小値だけ `minmax(0, 1fr)` に変更。リンクの`overflow-wrap:anywhere`と小型ナビのflex shrink対策を合わせて適用。
- フレームの色・列数・gap・Font Awesome・URL/ACFは変更しない。ブラウザ/WordPress実描画は #523で確認。

## 2026-11-25 — アコーディオンの死んだ装飾コード整理

- Figma PC `357:938` / SP `442:2908` 高精細contextとスクリーンショットを再取得。既存 summary の75pxは`min-height`で可変、タイトル複数行に対応し、今回変えない。
- 未使用のコメントアウトされた旧背景擬似要素と空の擬似要素宣言だけを除去。開閉・Q/A・表示スタイル・CMS・キーボード挙動は変更しない。静的契約テストで不要痕跡と可変高さを確認。WordPressブラウザ視覚QAは #523 `DEFERRED_ENV`。

## 2026-11-25 — 残りのパーツCSSコメントアウト整理

- 画像・タブ・見出しの旧CODIAコメントアウト宣言/空メディア・空セレクタを除去。既存アクティブなスタイル、Gutenbergの整列・タブ操作、Figma指定値はそのまま。
- PC/SPのgallery、media-text、accordion、注釈、表はFigma高精細contextとスクリーンショットを再取得してソースと比較。未確認のslider/タブ旧ACFの動作を推測で復旧しない。実WordPressの視覚・操作・編集画面は #523 のまま。既存機能の追加・変更を伴わないコード整理に限定。

## 2026-11-25 — 共通UI監査一巡の完了境界と次工程

- #633〜#638のsource修正を独立PR/CIでマージ。Figma PC/SP個別ノード・最新版authority・関連テーマ/ACF/WP JSを照合。残るものは実WP/browser #523、未取得公式bytes #524、未承認Footer/CMS/slider/ページの契約であり、**静的監査が全デザイン一致を保証するものではない**。
- 修正探索を長引かせるより次のHuman-approved工程へ移る。#515のニュースアーカイブDraftは存在するが、承認なしにmergeしていない。新規記事詳細/固定/TOP/コース下層は実装しない。


## 2026-11-25 — 記事一覧の既存Draft継続
- Human承認後、PC/SP詳細context+画像と旧#515を照合。WordPressのhomeがindex.phpにfallbackする経路とGET cat=0の不確実性を解消するため、共通一覧partと実category URLのnative disclosureを採用。固定高を避け、長いカテゴリ・複数タグ・長いタイトルを自然に折返す。SP/PC paginationは同じWP queryとリンクを使用。hero・下部バナーは別scopeで素材/管理owner確認。#523実機未検証。

- 記事一覧heroでは旧共通visualを流用するとsample fallback・中央overlay・パンくず位置が異なるため、承認ページ限定partを用意し既存ACF optionを利用。PC/SP画像は同一attachmentのcrop。未保存人物SVG/バナーは描き直さず受入待ち。旧1280px body最小幅は一覧body classに限定して解除し、共通化は他ページ承認時に判断。

- 一覧のパンくずは既存ownerをoptionで拡張。Figmaのホーム表記とLight glyphは一覧に限定し、既存TOP表記や他ページを変更しない。固定幅・高さで長いカテゴリを切らず、現在頁/カテゴリ祖先/WordPressリンクは実値のみ。PHP stubで設定済み/未設定・階層・escape・既存表示の回帰を検証。


- 記事一覧のPC 390:669 / SP 478:3027 とpager 392:1244 / 478:3089を新規sessionの高精細context・画像で照合。PC末尾は線なし、SP末尾は線ありのため最終行のborder解除をPC限定へ移動。PCのデザイン例は5件ずつの反復で中間にも線なしだが、CMSの5件グループ仕様は未承認のため作らない。pagerの文字tracking 5%を再現（glyphは0を維持）。既存共有newsListの非リンクhover色を一覧限定で無効化。静的契約のみ、実描画#523。


- 2026-11-25: 一覧のカテゴリ解除URLをWP表示設定と公開済み固定ページに限定。静的フロントで投稿ページ未指定・非公開・削除済み・不正post type・frontと同じIDの際、無関係なホームへの「すべて」リンクを出さない。heroとパンくずも同じ検証済みID/URLを受け取る。既存ACF・slug・他ページは変更しない。PC 392:1265とhero 390:799/SP 507:2741を新規sessionで再照合。人物SVG公式URLは今回curl DNS失敗（6）、下部バナーは透かしのため原本待ち。#523実機、#524素材受入を継続。


- 記事行 PC 390:1178/SP 478:3039 の詳細contextと画像を新規sessionで照合。既存news行・通常投稿カテゴリownerを維持し、esc_url後に空となる記事リンクを非リンクにする。親カテゴリ欠損時に前項目のslugが漏れる/未定義になる問題を解消し、属性をescape。正常URL・既存CMS/slug・CPT分岐は維持。共有部品の異常系のみ修正し他ページのデザインに着手しない。隔離PHP契約、実WP #523。


- 一覧行 PC 390:1178/SP 478:3039 とpager PC 392:1244/SP 478:3089を新規sessionの高精細context・画像で再照合。非リンクの記事行はdiv/h2等のflow contentを含むためspanからdivへ変更（CSS class/外観/リンク挙動維持）。pagerのFA矢印はaria-hiddenの装飾spanへ分離。通常/無効の幅確保と既存のPC/SP順・gap・fontを維持。PHP stubで検証、読み上げ・実描画は#523。別の確認事項: 既存front-page.phpがshow_on_front=postsでも優先される可能性があり、#643のhome_url('/')全件リンクの実ルーティングは#523で検証する。TOPは未承認につき編集しない。


- Human包括承認でページごとのgate解除。記事詳細は通常投稿のみ新partへ分岐し既存singleのredirect・非対象経路を維持。Figma PC/SPのタイトルとpagerを根拠に、既存news hero/breadcrumbとGutenbergを再利用。CMS本文を写経せず、未保存素材は#524。#523実機検証と区別。


- 固定ページ PC 384:1046/SP 445:3245、hero 384:1400/507:2729、sidebar 476:1741、bread 384:1395/507:2812を新規session画像と高精細contextで照合。既存page_img ID・タイトル・the_content・password gate・sidebar-nav walkerを維持。共通news heroの形を再利用し画像焦点はbottom。英語副題は既存ACFにないため未設定、人物SVGとバナーは#524。PC本文840/rail256/gap75、上80下100、SP 20inset上56下64。中間幅1024未満は本文一列（SP意図を保つ実装判断）。Figma例にない旧dropdownは既定page.phpから除外、既存owner自体は保持し、必要な別ページでの接続はデザインに従う。#523実機未検証。


- TOP重要なお知らせ PC 114:349/SP 279:2233の高精細context・画像で照合。既存ACF top_notice_select/top_notice-01/date/textarea/noneのみを使用。空/非表示行は出力せず、raw Ymdが不正なら日付を省略、HTMLはwp_kses_post。PC60min/横並び、SP20inset/縦並び、FA Solid F0F3の装飾。CMSに実リンクがある時だけ下線と操作状態を付ける。長文・複数件の伸縮を維持。静的/PHP stubと実機#523を区別。TOPの他sectionは未実装。


## 2026-11-26 TOP News source implementation
- PC 114:542 / SP 279:2524 high-fidelity context and images: 5 standard posts, heading 46/36px, 560/295px panel, 32px heading gap, 24/20px row padding, PC 40px row gap, shared date/category and official flower. Existing post URL owner and actual published configured posts-page only; no fake URL or CMS fields. TOP marker uses existing light-green token; exact marker color not specified in the hover instruction, review against actual hover reference. Instagram sibling, remaining TOP sections, TOP body min-width and complete layout remain separate. Runtime QA #523.


## 2026-11-26 TOP MV固定キャッチコピー
- PC 114:29/220:7、SP 279:2142/279:2144の高精細contextと画像を取得。既存公式PC glyph 5点とSP専用SVGを接続し、後続コピーはHTML（Zen Kaku Gothic New 48/28px）。装飾だけ位置指定、可変テキストはflexで自然に折り返す。既存TOPの1280px body最小幅をhome限定で解除。PC切替1080pxは785pxコピーと既存headerの境界を踏まえた実装判断で、Figma中間幅仕様なし。画像グリッド・CTA管理・motionは既存ACFと実装指示の確認後の別READY。実機#523。


## 2026-11-26 TOP旧イベントサンプルの除去
- PC 114:541/SP 279:2523 News親ノードの高精細contextと画像を照合。現行はNewsとInstagramの並びであり、CODIAのイベント一覧は存在しない。CURRENT_AUTHORITYのevent/event_cat登録停止に合わせ、front-pageのサンプルイベントsectionと専用CSSのみ除去。学習用関数や投稿データ、既存ACF、バナー・MV・Newsは変更しない。InstagramのURLは未確定のため捏造しない。次のREADY: TOP Aboutの固定テキスト/公式素材の接続、CMS依存部の切り分け。実機#523。


## 2026-11-26 TOP About固定紹介文・地図装飾
- PC 220:57/114:180、SP 279:2241/279:2318 の高精細context/画像で確認。SPECのTOP管理対象にない固定テキストをHTML化し、既存公式map/pin2点/強調点/花SVGを接続。PCは文と地図の自然なgrid、SPは装飾のみ背面配置。1080切替は既存headerに合わせた暫定中間幅判断。カード・共通背景・リンク・重なりの完成配置は別作業（CMS/リンク/素材受入を照合）。新規ACF・URLなし。実機#523。


## 2026-11-26 TOP News / Instagram integration
- Fresh PC 114:541/114:581 and SP 279:2523/279:2562 context + images. Fixed Instagram copy, saved official SVG and FA Brands icon; two-column PC 560/80/320 within 960, stacked SP 40 gap. 1080px column boundary is implementation choice; intermediate width remains stacked. Account URL/owner unconfirmed: omit Follow action, not a fake/disabled link. News arrow escape corrected to one CSS backslash. No new ACF/CPT or footer menu change. Actual CTA and runtime #523 remain pending.


## 2026-11-26 TOP For Applicants 固定部分
- PC 158:2645 / SP 279:2443 high-fidelity context+images, flower 506:2537. SPEC does not designate this section as CMS-editable. Connect saved official ico_flow/fee/visit and img_applicants; heading flower uses existing official blossom silhouette with the Figma cyan color as mask. PC 440/90/430, SP30 inset/64 block/40 gap, photo aspect 4:5 and 6.98% decoration; topic rows min80/100 (no fixed text height). Existing links/slug contract unconfirmed: rows are static information, no arrow/action/focus until actual destinations are provided. 1080px layout boundary is provisional. #523 actual browser and asset rendering pending.


## 2026-11-26 TOP MV初期静止コラージュ
- PC 114:29/184:797、SP 279:2142/279:2172 high-fidelity context and images: four PC columns with 20 gap, six slots; SP two columns 11 gap, slots 1/2/3/6 only. SPEC specifies each image CMS-managed; existing group_top_slider.json uses top_slider-01/img_pc/img_sp attachment IDs. Keep schema and all saved rows/text untouched; initial still uses first six valid image rows in order (PC fallback to same row SP if PC invalid, SP fallback to same row PC), fewer rows natural grid without empty placeholders; extra rows reserved for future motion mapping, not deleted. This slot mapping is implementation decision, not a newly confirmed editor/motion contract. Remove obsolete sample full-screen slider markup/CSS/initialization. No production fallback photos, no CTA URL or animation invented. 1080 boundary matches prior TOP decisions; real rendering and motion reference #523 pending.


## 2026-11-26 TOP既存バナーの異常系修正
- PC 114:419 / SP 279:2630の高精細context・画像を確認。確定デザインは全幅の写真だが現物に透かしがあり、権利確認済み原本未受入 (#524)。既存 `group_top_banner` のrepeater（img/title/url/target）と編集者のデータを維持し、実画像なし・空タイトルのrowは出さず、WP生成画像/タイトルescape、有効で名前のあるリンクのみ、外部relとfocusを追加。長文はgrid内で自然伸縮。これは既存CMSバナーの安全修正で、確定写真の実装・視覚一致ではない。#523実機未検証。


## 2026-11-26 投稿一覧のフロントページ経路
- Figma PC390:666/SP478:2615 fresh context + screenshots, existing index/archive owner unchanged. WordPress front-page.php has precedence even when is_home() is true (latest-posts reading setting); delegate to existing index template before header output. Static front continues existing TOP. PHP CLI integration stub verifies one header/footer/main and no TOP on posts route. Actual WordPress Reading settings, category reset and paginated root #523 remain deferred. No new slug, data or fields.


## 2026-11-26 TOP MV attachment validation
- Fresh PC114:29/SP279:2142 context/images confirm same responsive photo layout. Existing ACF attachment ID owner stays unchanged; use positive integer/string validation before WP lookup instead of absint (negative, array, float or boolean can coerce to unrelated ID). Keep valid same-row fallback; no asset replacement, crop, motion, CMS schema or CTA change. Added malformed and numeric-string PHP stub cases. #523 actual WP remains deferred.


## 2026-11-26 コース詳細：和文＋英文セクション見出し
- Human包括承認の範囲。PC 534:1282 はsparse metadata、子609:3046/612:3095/612:3256の個別高精細context・画像を確認（534:2369は導入見出し36/15pxで別）。PC section H2 Zen Kaku Gothic New 32px/700/tracking10%、英文Roboto Medium 13px/tracking5%、gap20、green。既存core/groupのopt-in style `jwsnj-course-heading` を追加し、Row内に標準H2と英文Paragraphを編集者が置く。中央揃えはRowの既存設定で指定。新ACF/CPT/URL/固定ページ・本文の自動生成なし。SP正本未提示なので24px H2・自然wrap・縦gap8は暫定実装判断。PCの通常H2の線をこのstyle内だけ解除、その他既存見出しは不変。両CSS importと静的テスト。エディタの選択・保存・再編集・PC/SP実描画は#523。


## 2026-11-26 コース詳細FAQの独立実装
- PC 612:3182 closed/612:3193 open high-fidelity context + screenshots. Both course question states left32px, unlike existing generic parts closed24/open32. Existing core/details renderer, Q/A markers, 68px icon rail, native keyboard/open behavior, focus and reduced-motion CSS stay shared. Add opt-in core/details style `jwsnj-course-faq` (editor label コースFAQ（Q・A）), stable PC32px / provisional narrow24px inset, no fixed text height, preserve normal `_qa` behavior. No FAQ content hardcoded or CMS field/URL added. SP Figma not provided; editor style selection and real keyboard/open/long text QA #523.


## 2026-11-26 コース詳細導入のタイポグラフィ
- Fresh PC534:2369/534:2363 high-fidelity context + screenshots; SP page 263:12 metadata confirms no course detail frame among top-level frames. Intro Japanese 36px/700 tracking10%, English 15px/500 tracking5%, gap20; lead 24px/500 line-height1.8 tracking5%. Reuse existing bilingual Group/Row rules with opt-in `jwsnj-course-intro-heading` and native paragraph `jwsnj-course-lead`; no automatic page/content creation, new ACF/CPT/URL, photos or CTA. Narrow heading24, lead20 and natural wrapping are provisional implementation decisions (not SP design). Native editor save/reopen and real layout #523. Existing section heading remains32/13 on PC.


## 2026-11-26 コース詳細の対象学年行
- PC539:3627/534:2360/534:2357 fresh high-fidelity context and screenshots. Native Group/Row with editable Paragraph label + unordered List, opt-in `jwsnj-course-grades`. Figma coral label13px/500 with FA Pro Solid pencil f303, padding4/12 and radius3, label-list gap20; grades14px, line-height 26.4/14≈1.886, item gap16, separator and 8px end padding. Existing font/color tokens only. No grade values hardcoded, no new CMS fields or links. SP detail frame absent: narrow list stacks without separators, 8px gap provisional; actual editor/list semantics/FA glyph rendering/long text PC-SP #523 deferred. Native paragraph/list remain editable; generic lists unchanged outside opt-in group.


## 2026-11-26 TOP既存バナーの画像ID型検証
- Fresh PC114:419/SP279:2630 high-fidelity context+screenshots reconfirm visible stock watermark; no final photo substitution. Existing editor-owned banner renderer uses FILTER_VALIDATE_INT which can coerce boolean true into unrelated attachment 1. Reject non-integer/non-string values before lookup (same invariant as MV); valid positive numeric-string remains accepted, title-only row remains valid. Existing ACF/CMS/links/layout unchanged. Added PHP stub cases, actual WP #523 deferred. #524 licensed source unchanged.


## 2026-11-26 コース詳細「幼児部の一日」交互配置
- Fresh course full-page screenshot 534:1282 (3000px), PC text children 608:3037/608:3044 and image slot children 617:3477/617:3478 high-fidelity context + images. Correction: all eight schedule image slots are gray #d9d9d9 rectangles in the current Figma, not existing photos (previous '8 official photos missing' was inaccurate). No gray placeholders or invented assets are shipped. Opt-in native `core/group` style `jwsnj-course-schedule`: outer Group contains one ordinary Group per chronological entry; optional standard Image then editable Paragraph (time and text). PC alternate left/right, slot 200×150 ratio4:3, text15px/500/1.5/tracking5%. Natural wrapping, no fixed text heights. PC gap16, max row600, 1080 breakpoint and narrow non-alternating layout with 24px row gap are provisional implementation decisions; SP design absent. Theme text token preserved (Figma schedule text black). Actual editor DOM, image crop, empty images/long text and PC/SP layout remain #523. No content seeded, no ACF/CPT or link invented.


## 2026-11-26 幼児部一日パターン（任意挿入）
- #666 merged d113c0e after all 3 CI logs. Fresh individual high-fidelity context/screenshots PC 608:3037,3044,3039,3040,3041,3042,3043,3045 and 612:3095 establish exact eight chronological text rows and heading. Native theme pattern `patterns/preschool-schedule.php` (jwsnj/preschool-schedule) composes existing bilingual heading and alternating Group styles, with editable Figma text and no image placeholders. WordPress editor chooses to insert; no post/field creation, page-template auto-insertion, new ACF/CPT/URL. Content is the Figma example, not a claim of current actual school timetable. Images are added by editor within each child Group before paragraph, using approved media only. Pattern discovery, block validation/save/reopen, copy edits and image insertion remain #523. No new design values.


## 2026-11-26 Course導入レイアウト・任意挿入パターン
- Latest Human hold #668: PC534:1706 original page and descendants excluded; this change based exclusively on separate course PC534:1282 child539:3658/539:3628/534:2350 high-fidelity context/screenshots. Opt-in native Group `jwsnj-course-intro-layout` uses existing heading/lead/grades and optional editor-owned Image. PC inner geometry 1040, 520/440 and 80 gap, image 440:461 bottom crop and radius5. Pattern `jwsnj/preschool-intro` contains exact Figma editable title, lead, body, grades; no invented URLs, no photo or CTA placeholder, no page/template automatic insertion. Photo original hash is not matched to saved TOP sources (#524). Narrow single-column and gap32, 1080 boundary, simplified copy gap40 are implementation choices; full-width green background/breadcrumb owner and photo/CTA assembly still pending, no claim of complete introduction. Actual editor and rendered crop #523.

- #669 review: ordinary image style has a higher-specificity fit-content rule for unaligned figures. Match its opt-out selector only inside the new intro layout, and cap image width by its actual grid track as well as 440px. No global Image style change; actual computed CSS still needs #523.


## 2026-11-26 コースFAQセクションの任意挿入
- Fresh PC 612:3259/612:3256/612:3182/612:3193 high-fidelity context + images: centered bilingual title, 48px title-to-stack gap, 24px between native Details, 961px maximum. Reuse existing jwsnj-course-heading and jwsnj-course-faq; new opt-in Group jwsnj-course-faq-section and pattern jwsnj/course-faq. Only the one visible non-placeholder Q/A is included as editable design example, closed by default; five hidden answers repeat sample copy and are not published or seeded. Editor must confirm actual answers before publication. Narrow heading-to-stack gap24 is provisional (SP course reference absent). No automatic page insertion, new ACF/CPT/URL, original-page change, or new assets. Actual editor/save/reopen/keyboard/layout #523.


## 2026-11-26 コース紹介ページ shell（任意選択）
- PC 534:1282 full screenshot (1380×6000 original), 534:2336 and 539:3659 high-fidelity context/screenshots: no sidebar, light-green intro, breadcrumb top40/inline64, intro gap64/bottom80, content1040. New opt-in page template `templates/template-course.php` reuses current CMS title/body/password and shared breadcrumb, with no slug assignment, auto-content, new field or CTA. Only first explicitly styled intro Group gets full-width background; real page H1 is visually hidden only then (visible fallback otherwise). Narrow padding and bottom spacing provisional; SP course reference absent. Shared breadcrumb selector extends existing owner; no archive behavior change intended. Exact photo/CTA/feature assets and remaining section rhythms still pending; #523 editor/template selection, rendering and actual keyboard/viewport QA, #524 assets. Original 534:1706 held.

- 2026-11-26 course schedule media: fresh official skill/session PC 617:3477 (200×150 gray design slot) and 608:3037 image/context. The later shared Image rule has equal specificity for direct unaligned figure and centers it; scope the same exclusion selector inside schedule only, retain width cap and natural wrapping. PC gap0 also makes text-only rows touch when the editor has not added photos. Add 12px vertical padding only to rows without Image, yielding 24px between adjacent text-only rows; this is an editorial fallback, not a new Figma spacing value. No photo placeholders, no shared Image change. Isolated Chromium invocation timed out (no completed browser evidence); static CI and #523 actual WP/browser remain distinct. Feature art PC612:3073 exact illustrations still need authorized local asset transfer; no substitute or short-lived URL.

- 2026-11-26 course rhythm refinement: fresh PC full screenshot 534:1282, intro copy high-fidelity 539:3628 (nested gaps 32/40/48), schedule heading 612:3095 and first slot 617:3477 context/images; metadata y1550+46→1670 = 74px. Existing flattened intro copy had uniform 40px; preserve natural grid flow with 32 heading→lead, 40 lead→body/default, 48 body→grades. Existing adjacent schedule heading/body had shared 24px margin; scope 74px to adjacent opt-in styles and explicit centered heading. Narrow 32px schedule heading gap is provisional; SP course design absent. No new pattern, assets, schema or links. Actual WP/editor/browser remains #523; no repeated isolated Chromium launch under unchanged conditions.

- 2026-11-26 course title fallback: PC534:2369 actual design context/image shows the intro's visible bilingual heading. The course template always renders the actual CMS H1; CSS previously visually hid it whenever the first content Group merely had the intro style. Narrow the selector to a non-empty H2 inside the styled intro-heading descendant. A removed heading or literally empty H2 now fails the suppression selector; no change to full-width background or password gate. CSS :empty does not validate whitespace/nested blank markup or computed visibility. Actual editor/AT/browser #523 deferred. No new layout, schema, links or assets.

- 2026-11-26 news single sparse pager: PC392:1740/SP480:3921 show full pager and SP40px gap between adjacent links and return link. The existing PHP correctly emits only real destinations, but CSS grid-row:2 on a lone return link creates an implicit empty row and gap. Set only-child row1, keep full-state positions and DOM unchanged. Verify all eight destination combinations via PHP stubs and CSS contract; actual rendered widths, focus/hover and layout #523 deferred. Missing-link geometry is implementation judgment, not a separate Figma frame.

- 2026-11-26 TOP MV responsive image hints: PC184:797 six slots and SP279:2172 four slots confirmed in fresh context and images; existing source/attachment sizes=100vw for all slots can over-select responsive candidates. Complete grid uses conservative 25/50vw PC and 50/100vw SP, intentionally ignores gaps to avoid undersizing. Partial auto-fit remains 100vw. Core WP_HTML_Tag_Processor changes only default 100vw or auto,100vw with srcset; custom/plugin sizes and older core stay untouched. Actual candidate selection, resource bytes, LCP and core parser runtime remain #523. No measured savings or visual PASS claimed.

- 2026-11-26 TOP MV motion: Human right→left continuous loop recorded in #677 (merged b62cdf4). Fresh official skill/session PC184:797/SP279:2172 high-fidelity context/images, motion context nodes empty on both. Reference school page fetched as static text only; direct curl DNS failure, no timing/visual runtime measured. Existing six-item ACF grid stays single semantic owner; progressive enhancement duplicates only complete grids, aria-hidden/inert copy, gap-inclusive linear translation, pause/resume native button, reduced-motion static layout, decode failure static fallback. 18s SP/36s PC and button location below grid are provisional implementation decisions, not Figma or measured reference values. Extra rows retain first-six rule; incomplete grid static. No new assets, CMS schema or URL. Actual WP/browser #523 remains open.

- 2026-11-26 Swiper migration: Human requires Swiper for slide components (#679 merged 880d73e). Fresh official Figma PC184:797/SP279:2172 context/images; no authored motion tracks. Bundled Swiper 14.0.1 JS/CSS confirmed in theme. Three identical responsive grid panels (only original semantic; clones inert/aria-hidden) use Swiper loop, 0-delay autoplay, linear wrapper transition and measured CSS column gap. Remove prior custom keyframes. Native pause button stops autoplay and freezes current Swiper translate; resume completes interrupted slide via Swiper API then restarts autoplay. Reduced motion and breakpoint changes destroy/rebuild; incomplete/missing library/decode/init failure static. 18s SP/36s PC still provisional; reference speed and real Swiper seam, resize and accessibility remain #523. No new dependencies/assets/ACF/URLs.

- 2026-11-26 MV Swiper lifecycle: v14.0.1 source S() uses requestAnimationFrame for delay:0 and stop() cancels timer/clock but not every queued slide callback. slideNext checks enabled before loopFix, so public disable()/enable() is a stronger stop/resume gate than allowSlideNext alone. Resize module emits beforeResize then resize; core resize computes slides/snapGrid, so refresh CSS gap on beforeResize. Fixture models queued move and event order; actual WP/browser and mid-transition continuity not verified. No new visual values or libraries.

- 2026-11-26 fixed-copy rhythm: Figma parent groups distinguish title→lead from lead→body; preserve existing PC gap+margin composition and use SP20px grid gap plus4px title margin to reach24/20px. Applicants first SP icon/text gap10px is distinct from remaining16px; preserve PC16px. SP horizontal insets20/16px as authored. No fixed text heights, new assets, links, colors or schema. CSS contract is not rendered verification.


- 2026-11-26 TOP Course: Human explicitly split frontend from ACF. Keep presentation template input separate from CMS adapter and fixtures outside deployable theme; do not copy stale W9-blocked PR or invent links. Existing bundled Swiper owns SP slide motion; desktop uses the same DOM as grid. No JS/library fallback keeps all cards available. Real render/keyboard/resize not certified by source tests.


- 2026-11-26 About cards: distinguish confirmed frontmost visual selection from unknown navigation destination. Use one native button per card, progressively enabled, aria-pressed state plus focus z-index, and QA-only example rows. Existing intro remains unchanged without data; actual responsive crop/overlap and keyboard visibility require real browser. Do not infer missing link semantics.

- 2026-11-26 preschool features: split verified native text/layout from missing official illustration and numbered blossom; do not approximate SVG or deploy placeholder. Optional editable Group pattern and Image slot only on actual inserted media; narrow fallback provisional where no SP frame. #523/#524 remain independent. Course/About frontend inputs merged #689/#690; Cursor owns adapter and W9 remains held.

- 2026-11-27 local runtime: `wp.ps1 up jwsnj` works when Docker Desktop is running. Existing groups load from theme JSON. Course still needs the five SPEC fields as a new group; do not treat a work request as the W9 `Human-Approved: acf-json` trailer. Archive and fixed-page hero figures are the same vector bytes, so one file pair is the official asset. Watermarked banners stay out of Git. Empty hero must not emit decorative `<img>` because the archive contract treats any image there as a sample fallback.

- 2026-11-26 CSS robustness: nested `&` resolves the complete selector, not the last class. Avoid reversing a deeply scoped selector as `.parent > &`; express a proven sibling relationship on the owner (`&:has(~ .jwsnj_topAbout_cards)`). Custom properties accept token streams, so merely placing a modern math value after a fallback does not ensure a usable computed value; guard the consuming property syntax with `@supports`, keep a simple rem fallback and `var` default. Reduced motion should suppress non-essential transform itself, not only its transition. No Figma design/color changes. Actual browser/WordPress remains #523.

- 2026-11-26 CSS audit: CSS native nesting cannot concatenate `&-suffix` as Sass does. Use explicit `.label-need`/`.label-any` in their existing dt scope. Search module removes invalid top-level IE `&` and redundant width, nests page-context query on owner; min-height and natural wrap instead of fixed text height, explicit transition properties, focus visible. Basic form fields/textarea retain baseline min-height, Formidable label focus added without changing plugin data. Legacy custom checkbox/file/button/confirmation design needs actual plugin output before deeper changes; don't infer markup. No color-value change or form template/ACF changes.

- 2026-11-26 Stylelint actual 17.16.0 source scan (PR #697 run 45793160124) found 65 CSS files excluding minified/scroll-hint; 305 nesting-depth, 35 duplicate selectors, 92 descending-specificity and 3 duplicate properties. Warnings are review candidates, not proof of bugs. Tracked-project text inventory 285 files/61 global tokens; 12 zero-source-reference tokens removed under Human sample cleanup, including unused project aliases and generic sample values; external DB/custom CSS/plugin runtime references still unknown, check before final deployment. Remaining values unchanged. Remove three definite redundant declarations; flatten About direct BEM owner blocks while retaining full original selector prefix/specificity. No automated cascade flattening for plugin/WP cross-owner exceptions. Browser/visual QA remains #523.

- 2026-11-26 continue CSS owner locality for legacy news card/list and pagination modules. Keep existing editor/frontend contexts and same breakpoints/state declarations, remove only empty rules and exact redundant values. Move admin page-top hover to owner and restore focus/opacity and reduced motion. Admin source map comment removed because source changed. Existing project-specific news implementations unaffected; actual editor/plugin visual QA #523 remains.

- CSS forms: don't render choice controls via input::before/after or hide real label text. Formidable public style source uses actual checkbox/radio inside labels and plugin important dimensions; restore native appearance, accent-color, focus, flex wrap, preserve chip selected state via :has and min-height. Leave plugin-owned dropzone interaction untouched, add visible focus; Pro runtime/real form DB separately. Free plugin fixture is not actual school form or Pro acceptance.

- Formidable runtime attempt #699: actual disposable WordPress boot and plugin activation succeeded, but activation defers database initialization; form fixture failed on missing wp_frm_forms. Explicitly call public plugin installer in local-only fixture and assert table exists, never in production theme.

- Formidable runtime #699 run 45796317596: actual disposable WordPress + free plugin initialized successfully; Chromium/Firefox/WebKit at 375/768/1380px each passed keyboard Space checked state, native control geometry and visible 2px focus outline for checkbox/radio (18 checks). Pro upload and school production settings remain outside this fixture. Previous parallel CSS job cancelled; rerun on updated base.

- 2026-11-26 legacy news/pager CSS: removed implicit all transitions on news card/list containers (actual title color transition already owns hover); added local reduced-motion to title and pager links. Preserved original hover selectors, color values, external/file icons and PC/SP declarations. Removed three exact adjacent-heading PC margin redeclarations (h1/h5/h6); six heading adjacency rules remain. Static source contract added; isolated browser suite and final WordPress visual acceptance are separate.

- Legacy follow-up: added isolated actual CSS computed-transition checks for all four news/pager owners plus adjacent h1/h5/h6 margin checks at 375/768/1380 in both motion modes; combined with latest #714 before final CI. This is not school WordPress visual acceptance.

- 2026-11-26 form scope: SPEC uses Formidable, not CF7; inherited CF7 input selector was global and hid unrelated native checkbox/radio, while normalize also removed appearance. Scope the legacy decorative rules to :where(.wpcf7) (same specificity) and restore native appearance/accent on choice inputs; keep the tested more-specific Formidable integration unchanged. Add reduced-motion on base fields and Formidable submit, remove two commented-only rules. Extend disposable WordPress fixture with ordinary native controls and reduced-motion probes. Pro/production forms remain #523; no new plugin or CMS schema.

- 2026-11-26 responsive consistency P0-1: Header and Footer use existing CSS-equivalent matchMedia queries (67.5rem / 48rem) for disclosure, touch, focus/inert and scroll-lock reconciliation, with media change listeners as well as resize. No layout boundary or CSS values changed. Unit stubs and isolated browser CSS/query tests added. Legacy html flags, other JS consumers, actual initial browser font preferences and full WP behavior still need review; #523 remains open.

- 2026-11-26 P0-2 form JS: constrain inherited CF7 file adapter to an explicit `.wpcf7 .file` with one input and its associated plain-text label. Use text not HTML, handle empty/multiple FileList, clear actual input with `.val('')`, restore original text, avoid duplicate controls. Consent only for matching same-form controls and initial checked state; remove unregistered legacy AjaxZip3 handler (existing YubinBango transfer retained). Formidable select wrapping idempotent and scoped to plugin. Disposable WP test extends actual plugin select and synthetic legacy/unrelated input cases; Pro uploads, actual school editor configuration and AJAX replacement acceptance remain #523. No CSS/design/CMS changes.

- 2026-11-26 cache: changing only the parent CSS version cannot invalidate unversioned child URLs. Preserve import-only manifests for standalone previews; WordPress registers each local child with its own mtime and ordered dependencies, then keeps the existing entry handle as an alias (WordPress wp_register_style documentation). Unsupported entry syntax/incomplete deployment falls back to previous entry URL, not a partially loaded cascade. Editor-only declarations moved byte-for-byte to editor-content.css (charset added), loaded last; admin CSS/JS use mtime. No new build or design changes. WordPress form fixture checks actual link order/version and existing controls. Actual editor iframe and HTTP/CDN cache behavior remain #523. A cache configured to ignore query strings requires server configuration, not just PHP versions.

- 2026-11-26 PHP and DOM: never pre-render the_content for asset detection (shortcodes can have side effects); scope the postal script detection to actual template rendering, use WP_HTML_Tag_Processor for class token, enqueue registered footer dependency and remove filter in finally. Query-object-based page classes must guard missing root/ancestor; retain valid slug and root-child selector. For editor DOM decoration, only remove anonymous empty p, do not erase editor anchors/classes, guard existing wrappers and namespace listener replacement. CSS import handles can collide after flattening paths; detect before registering any children, keep existing manifest fallback. Tests distinguish actual disposable WP, PHP stubs, isolated browsers and real editor/site. Real postal service and Pro forms unverified.

- 2026-11-26 actual menu integration: test WP-registered locations with existing Walker and real JS, not only synthetic DOM or static assertions. Disposable local-only fixture with long labels and scrollable content proves keyboard, aria/inert, lock restore, breakpoint and Footer behavior across 3 browser engines. Physical touch and real school data remain separate. Secondary link file detection uses the last URL path extension case-insensitively, not substring in hostname/query/fragment; preserve existing owner and explicit target. WordPress attachment APIs may return false after editor deletion: guard before accessing array offsets, omit empty CSS URL, preserve valid source and preexisting unset behavior without inventing assets. Existing legacy noimage source remains a separate visual acceptance concern. #734/#736/#737 merged; see WORKFLOW_LEARNING for exact evidence and next READY.

- Fiscal archive: save original query year before changing WP fiscal date range instead of indexing request path; verify both direct year and paginated requests plus packed year with actual disposable posts on the exact boundaries. Real runtime log can reveal separate title ownership bugs even when current assertions pass: page_for_posts=0 must not accidentally use the first loop post. For browser QA, log actual input capability; distinguish unsupported emulation from site failures, and never equate Chromium/Firefox/WebKit layout PASS with physical touch or Figma pixel acceptance. Editor asset hookup must distinguish actual canvas from editor chrome; consult WP official handbook and test real iframe when available. See roadmap and pending PRs for exact evidence.

- 2026-11-27 Header visual recheck: use current full Figma context and actual screenshot per PC/SP state, then change independently owned CSS only. A close icon composed of CSS strokes can be measured with DOMMatrix angles, pseudo-element computed dimensions/colors, parent center and keyboard focus, with closed-state recovery in actual WP; don't equate this with full screenshot parity. Navigation row tests must use authored CSS and verify both sides of the media boundary, not only default mobile width; separately run actual WP long labels and menu behavior. Preserve actual CMS hierarchy and use padding/natural wrap rather than fixed text height; log interpretation of Figma normal line-height. Touch capability must be observed; unsupported engine emulation is DEFERRED_ENV, not PASS. PC compact flyout/asset identification and real visual comparison remain separate READY, #523/#524.

- 2026-11-27 actual rendered QA: GitHub Actions artifact download produced a mounted ZIP; extract and inspect exact PC/SP screenshot, not just static success or computed styles. Fixture browser screenshots exposed Chromium partially clipped desktop flyout while existing interaction tests passed. Check the actual transition owner specificity: a desktop shorthand can override a less-specific reduced-motion rule. Test reduced motion on exact owner, open panel text hit targets, and mobile collapsed state carried through desktop resize. Use a pointer exit outside a full-width flyout (header padding rather than arbitrary body coordinates); assert actual exit, not merely a timeout extension. Compare classic scrollbar gutter and overlay scrollbar engines without automatically changing global policy. Fixture CMS names, blocked Google Fonts, physical devices and unapproved identity/CTA remain separate visual-acceptance boundaries. Exact compact SVG remains #524 after DNS failure; independent typographic repairs can merge without substituting assets.

- 2026-11-27 Footer and SP secondary navigation: for responsive menus, keep the mobile data-open grid-track override within the mobile breakpoint even when JS removes inert on desktop; an enabled link's bounding box can otherwise remain clipped. Test explicit open→close on SP before desktop resize, include a real WordPress grandchild, and inspect descendant geometry and hidden buttons rather than only inert or aria-expanded. A later grouped display:grid rule can undo an earlier display:none for nested controls. For a list with a specified gap after the preceding section, avoid an expanding 1fr track in a fixed-height scroll container; verify measured gap, text wrap and link icon with actual CSS across widths, preserving editor-managed links and separate PC layout. Do not treat a classic scrollbar's reserved gutter as a universal defect or delete shared normalization without measuring lock/unlock and responsive impact.

- 2026-11-27 scroll lock: inspect actual computed page policy rather than assume root min-width applies to all templates. Responsive page CSS can override inherited legacy constraints. Test normal WordPress page and explicitly labelled disposable legacy-width reproduction separately; require observed scrollX before testing its restoration, compare body/header geometry before/open/after and do not count a failed fixture assumption as production defect. Preserve classic scrollbar gutter unless measurements demonstrate a problem. Footer empty CMS menu: capture native wp_nav_menu output with echo=false and fallback=false, omit empty wrapper/landmark, preserve assigned walker and render output once. Isolated PHP stub is not actual unassigned WordPress runtime evidence.

- 2026-11-27 short viewport: fixed flyouts need a content-driven maximum available height tied to existing header geometry, vh fallback before dvh, and a scrollable inner owner. Stress test short viewport plus long editable label, measure actual scroll and final text hit/focus, inspect the actual PNG after reaching the end; do not claim Figma compact-panel parity from this functional repair. For real CMS empty output, exercise native WordPress template with unassigned and assigned-empty menus, restore the populated QA assignment in finally, and distinguish CLI output evidence from rendered browser evidence.

- 2026-11-27 parts catalog: Human said future design checks use the local fixed page `●●パーツ集●●` at `/parts/` (post 109). The body is the pasted Gutenberg catalog (headings, text, columns, lists, buttons, Flexible Table, galleries, details, ACF in-page link / post list / navigation, tabs, viewport visibility). It is fixture content in the local DB, not a sitemap page and not in the menus. Image slots use local dummy WebPs in the media library (landscape/wide/photo/small), including the page featured image for media-and-text. They are not school photos. Do not treat this page as school copy or as TOP.

- 2026-11-27 parts audit: don't reimplement existing matching rules; check computed geometry for nested native lists and long editable labels across breakpoints. Width caps must cover explicit editor width variants, not just default buttons. A stress fixture for authored width is separate from a real WordPress editor integration claim. Keep native list structure and existing icon/asset owner.

- 2026-11-27 parts/news visual review: native outside list markers use the li box, so splitting the total inset between ol and li can place a two-digit marker outside the screenshot/content boundary even when the text inset test passes. Move the complete inset to ol, preserve native numbering and inspect actual PNGs in all engines. Distinguish label text geometry from anonymous flex item/intrinsic sizing and count text rows rather than raw rects; Firefox actual WordPress regression proved width:max-content alone insufficient. Explicit span and grid fixed the observed wrapping; test the actual page's computed geometry, 20px gap and open/closed flow, inspect screenshots rather than accept static CI. Remaining native single-digit marker alignment is a documented visual deviation, not a complete Figma parity claim. QA fixture must stay isolated from production/CMS data.

- 2026-11-27 native Details motion: supported browsers can animate intrinsic content with `::details-content` grid tracks and discrete content-visibility (MDN https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/::details-content). Local Chromium144 probe reproduced links receiving Tab focus during closing despite native open=false. Keep native semantics rather than delaying open attribute or replacing summary; scope a temporary inert guard to transition and release it when finished to preserve browser find-in-page. Test intermediate geometry, settled closed/open flow, rapid reversal, Escape and reduced motion in actual WP; preserve feature-detected no-motion fallback. Separate editor block validity/save/reopen from PHP serialization and frontend rendering; use isolated native core fixture, actual editor canvas and WordPress documented data APIs, no production test seed. Results of #770/#771 are pending real CI and should not be promoted to proven shared rules yet.

- 2026-11-27 actual Gutenberg editing: first-login onboarding modal can intercept canvas pointer despite visible/editable block. Close the real dialog; do not use force click. #771 passed 0 invalid blocks, editing, save/reopen and frontend persistence, but the actual editor screenshot exposed visual mismatch; functional editor validation and CSS canvas parity are different gates.
- Real third-party/core CSS can override isolated CSS probes: Flexible Table Block v3.9.0 emits duplicate-class defaults from classes/class-helper.php and class-enqueue.php. Actual SP padding was 7.5px vs Figma 12px. Theme scoped specificity adjustment preserved explicit inline cell padding18px and 12/12 table cases. WP7.0.2 core gallery cropped selector uses :not(#individual-image) (ID specificity), flex:1 and align-self:inherit; actual long caption beside short caption stretched only the latter photo (ratio0.697 vs 1.5). Verify native registered blocks and actual screenshots, not synthetic CSS only. Gallery correction and true native zoom hit target pending real CI. For transient state tests, sample geometry, native open, inert and focus atomically in one browser frame rather than successive RPCs; still require all conditions during transition, not just after settling.

- 2026-11-27: #773 real WP motion tests should wait for fonts, remeasure both intrinsic endpoints immediately before each animation, keep intermediate state/inert/focus assertions, and capture actual geometry on timeout. The WebKit failure was against an earlier measured height; final run proved 36/36 motion and 12/12 table cases. Do not infer exact root cause from a flaky result alone. #776: check reduced-motion at the actual hover transition owner, including link width caps and long words in all 3 engines. #774: native WP lightbox state must be hydrated (core assigns aria-label) before keyboard interaction, and actual dialog focus and delayed native focus restoration must be verified. Chromium passed; Firefox non-active overlay with absent aria-label requires module diagnostics, not a skip/forced focus.

- 2026-11-27 native module integration: Firefox gallery failure was accompanied by bare specifier @wordpress/interactivity not remapped; real DOM proved a local Vite module preceded the WP import map. WP7.0.2 classic theme script-module add_hooks prints the import map at wp_footer because blocks discover modules during template rendering. Move the existing local-only Vite module after wp_footer, not into earlier head markup; test actual module order and native hydration/focus/open/close in all engines. Avoid treating the missing Vite server's CORS log alone as a production failure. Fix in #774 is pending new CI; do not claim verified compatibility yet.

- #774 import map repair verified: after moving local-only Vite module below wp_footer, all 12 actual WP gallery/lightbox/media-text cases passed in Chromium/Firefox/WebKit, plus 12 table, 36 Details, editor save/reopen. Preserve classic theme map-before-module ordering for future local tools. Artifact15180599658 reviewed 24 images; fixed header appeared over top in a few zoom-control captures, so use separate unobscured gallery capture and actual hit-target evidence. Do not equate QA fixture with real school data or full Figma match.

- 2026-11-27 Navigation: native href-less anchors can report tabIndex=0 without being focusable. Verify direct focus exclusion and sequential navigation to a real following control; if the last focus stop lacks a successor, Firefox/browser chrome can invalidate a fixture-only Tab expectation. #780 actual CSS 15/15 + 6 screenshots. Existing ACF Large/Small field contracts are confirmed from the exact Human Gutenberg comments plus current JSON; use field keys and actual adapters, remap only fixture media/destinations. #782 actual PHP with stubs and read-only WP-CLI snippet generator are not proof of actual Pro editing. Preserve existing /parts/ local content and use a copy/draft.

- 2026-11-27 Small Navigation: existing ACF markup + isolated authored CSS passed 15 cases, Large regression15, 6 reviewed screenshots. Native tabs in Human catalog are core/tabs, not legacy ACF tabContainer; WP7.0.2 tabs/view.js specifies manual activation, arrow focus without selection and Enter/Space activation via native button click. Verify actual core runtime, do not reimplement core JS. Native viewport visibility in WP7.0.2 uses 480/782px (not project 768px): use explicit boundary tests before changing anything. Slider Figma only shows image/caption, no matching catalog block or controls, so do not invent ACF schema or claim slider operation verified.

- 2026-11-27 native visibility: #787の実WP初回FAIL（481px）を境界値の誤りと決めつけない。診断run46012005630/job140549610124でactual viewportとmatchMedia、出力styleとCSSOMを同時確認。Coreが付けたclassは正しく、Themeの専用CSSが旧768/1024pxで隠していた（native support CSSは出力されていない）。Core 7.0.2の480/782px契約とThemeのlayout breakpointを分離し、変更ownerを限定する。7.1以降の可変viewportはversion gate、実CI合格前に修正成功と書かない。#785でCore tabs未登録も再現：Git上のview.jsの存在ではインストール済み登録を証明しない。依存変更は承認後。
- #788: Group/Columnsを実Theme CSSだけで測るとCore Columns CSSがないためPCでも縦積み。15ケース・6 PNGでpadding、見出し、長文と保存済みSVGを検証したが、2列配置の合格には実WPが必要。CSS computed gapのPASSを実際の列間隔やcanvasの証明にしない。PROJECT_ONLY。

- 2026-11-27 区切り線：#793 実WordPress3engine×4幅12/12、実Gutenberg登録・invalid0・保存再編集/front成功、PC/SP6 PNG確認。CSS scopeのみのPASSからnative core CSS込みのPASSに更新したが、fixture本文幅とFigma960pxの差、学校実機は未受入。添付リンクの属性操作は正規表現によるHTML再構築より既存WP_HTML_Tag_Processorを優先する候補。#794で明示target/既存rel/data属性/パス判定とidempotenceを実WPで検証予定、未合格の段階で共通ルールに昇格しない。CSS拡張子判定の整合は別途。

- 2026-11-28: #794 初回実WP属性8/inline11はPASSだがWebKit768 Details Escape中間状態の計測タイムアウトで全体CI FAIL。前回の同一frame条件を維持したまま、keyboard送信前にrAF観測を用意して失敗時のframe traceを残す。サンプリング欠落を根本原因と断定しない。#796 CSSのhref suffixはASCII case-insensitive flagでPHP側のcase-insensitive判定と整合する候補。query/fragmentのpath判定には別の正確な分類が必要で、単純な部分一致を採用しない。両PR最新CI/画像未確認。小ボタンの意匠gapは既存#622決定を維持。

- 2026-11-28: #796 ASCII case-insensitive suffix selectorは実CSS15/15・6 PNG・既存実WP回帰PASS、merge dd71c19。URL query/fragmentは未解決。#794診断catchで別loop内のread()を参照しReferenceErrorとなり本来の失敗を隠した。診断関数も同じscopeで定義し、失敗時ログが元エラーを覆わないようにする。修正ef739bcd未検証。小ボタンhover/解除の実CSS QAを独立追加、実canvas/実機とは区別する。

- 2026-11-28: #798 actual CSS small button15/15 and six PC/SP PNG reviewed, merge8f9f19f; existing CSS verified not real editor/physical device. #794 WebKit trace confirms rapid height collapse with correct focus/inert, opening height not yet exact; hypothesis reversal before settled. Separate ordinary close and real reverse with actual elapsed duration/stable frames, not near-end geometry alone (325af07f pending). Inline decoration hover color transition instead of discrete underline line toggling is candidate implementation pending CI; keyboard focus must remain immediate. PROJECT_ONLY.

- 2026-11-28 #800実iframeのCSSOMとcomputed tokenで、フロント正常・editor variables.css不在/6 tokens空を実測。個別の見出しCSSは読込済み。WP公式のenqueue_block_assets/content iframe契約に沿い、既存CSS loaderを管理画面に限定して移す候補。Foundationの変数値を複製せず、実測3見出し×2幅を厳格assertへ昇格、frontへのeditor CSS流出を検証。CI合格までは未解決、実字体・全ブロック・実機への一般化禁止。

- 2026-11-28 #801 restored six shared tokens and H2/H3/H4 computed metrics at actual iframe1100/744; CI3/3, 4 PNG, merge1671c7d. PC H3 remains1084px vs sibling840px. Keep native editor width ownership; candidate scope existing max-width to frontend only and verify actual alignment rather than hardcode840. #802 root32 H2 range out-of-box despite matching scroll/client; collect exact rects and PNG before deciding whether actual ink/layout or range metrics. No pass/skip until evidence. PROJECT_ONLY.

- 2026-11-28 #803 actual editor width mismatch solved by scope of existing max-width (not fixed840), CI5/5 & 4 PNG, merge8a1468e. #802 range font box can exceed line box without clipped glyph; actual trace top2px, height70 vs67.2, screenshot intact. c7687152 uses derived half-leading only visible overflow, keeps horizontal/scroll/client/size/focus criteria; pending CI. Editor CSSOM lacks FA/Google sheets; candidate shared existing font handles in content hook, assert actual FontFaceSet loaded rather than font-family alone. Google request blocked in disposable editor QA, no exact typeface acceptance. PROJECT_ONLY.

## 2026-11-28 — TOP heading inline icon sizing must be measured

- Actual static front-page fixture in #824 run46128281366 (job140927663987) exposed 94.2px/119.2px News blossom despite natural size/HTML attributes 12×12; failed Chromium768 also exposed category label width71 vs 80. The screenshot artifact15256597607 additionally shows the About heading blossom oversized. Image existence and correct source are insufficient: global responsive image rules and flex basis can override HTML attributes. Design PC220:57/SP279:2241 confirms the same 12px About blossom. Restore explicit owner-local 12px inline width/flex basis and intrinsic aspect, preserve existing official SVG. Avoid broad reset of responsive images. Add actual stylesheet browser probe for size, loaded asset, gap, long wrapping and horizontal overflow at five widths. Exact font and full TOP visual acceptance remain separate; #824 has its own actual WP checks, this probe is isolated. #825 merge910c8dc; no Course/ACF/URL/owner/schedule changes.

## 2026-11-28 — Avoid duplicate QA markup for fixed TOP sections

- Human requests avoiding rework. Fixed TOP Applicants and catchphrase views already exist; use their real PHP output in the existing isolated CSS browser probe, with only URL helpers stubbed, rather than manually reimplementing a divergent fixture. Fresh Figma PC158:2645/SP279:2443 and PC220:7/SP279:2144 context/images checked; existing official icon/photo/art files are nonempty. Verify full photo/shadow geometry, badge, 12px flower, actual rows, 24px arrows, layout at 320/375/768/1079/1080/1380, artwork visibility/intrinsic dimensions, plus 150/200% root text stress at375/1380 and full captures. Actual CI pending; no production PHP/CSS changes, no WordPress or ACF acceptance claim. Keep #824 existing runtime PR independent; #664/#814/#785 owners and blocked CTA/MV/asset/schedule unchanged.

## 2026-11-28 — Distinguish viewport from layout width in TOP QA

- #827 f5b02c3 CSS run46140757987/job140965922132: Chromium320 passed, 375 failed a hardcoded content315 assertion. Log proves actual section/inner360 (15px classic scrollbar), 30px insets, content300, photo279.0625×348.828125, matching 6.98% offset and 4:5 ratio; no production change justified by this failure alone. Assert independent root client width minus Figma insets and original photo ratio, preserve actual overflow check against client width, record both widths. Capture before assertions and collect failures across engine/width cases; fail at end, no skip or relaxed threshold. Remaining text enlargement, full image review and other browsers not yet accepted. #824 final4105a54 actual WP46140529296/job140965225093 15/15, CI4/4, artifact15260988880 six reviewed images; short list label single line and neutral state restored. Latest unrelated research update29013fd preserved; merge404b3eb. Integrate latest accepted base into #827; no production change and no duplicate News implementation. Fresh Figma session2da7ac6d-4646-4ebf-be66-b594cf1e7310 PC/SP News, Applicants, Catchphrase context/images verified. Next READY #827 final CSS logs/captures and fix proven mismatches only. #664/#814/#785/CTA/MV/534:1706/ACF/owner/schedule unchanged.

## 2026-11-28 — TOP Applicants photo offset and reserved gutter

- #827 head78c6ed1 run46147276563/job140985996220 Guard/Audit PASS, CSS FAIL: fixed sections 11/18 PASS, Chromium375 and all engines768/1079 FAIL. Chromium root client375 but actual layout360; prior assumption that clientWidth always excludes classic/reserved gutter was incorrect. Compare independently measured main owner width and section/inner width, retain 30px SP insets, all overflow assertions. Artifact15264611248 12 full PC/SP captures plus Firefox1079 failure reviewed. At tablet the photo is 440px but percentage padding resolved against wider grid area (e.g. Firefox1079 image373.07 instead of409.29), asymmetric shadow geometry visible. Local production fix: flow-root photo, child width93.02% and block-end margin6.98% resolving against photo itself; shadow already uses photo-relative width. Preserve PC/SP approved geometry, no fixed height or new assets. Assert both offsets at all six widths and 150/200% stress. Fresh formal skill/session de09174e-8d7d-4005-ab86-908530036ef6 PC158:2645/SP279:2443 and PC220:7/SP279:2144 context/images. Latest CI and visual review pending, actual WP/official font acceptance separate. No changes to News or other owners, CMS, schedule or blocked asset/MV work.

## 2026-11-28 — TOP About photo crop and adjacent-section verification

- #828 head62bb50f CI3/3, browser46150845466/job140996937912: About42/42, mouse21/21, text enlargement12 and fixed18 regression. Artifact15265677861 six neutral PC/SP screenshots reviewed against fresh Figma PC220:57/SP279:2241; crop geometry follows recorded matrices, visible subject range improved. Exact color/brightness and font acceptance remain open; isolated fixtures are not actual WP/CMS. Merge1718da3b3b934b2639108ed1076bc1821505ed9e. Do not redo accepted crop or bind generic editable photos to slot-index rules.
- Next independent actual WP News/Instagram sibling probe: use existing approved runner and existing SVG/Brands glyph; test geometry, original dimensions, missing URL/non-interactive state, layout at five widths and long label/text enlargement. Keep accepted News assertions and existing production behavior. No new workflow, URL or CMS schema. Final CI and images pending.

- 2026-12-02 #890: href-less inline anchors should not advertise hover underline or external/file glyph even when stale target/marker remains. Use :where([href]) at existing selector owner to preserve specificity; do not change valid link motion, focus, color, CMS or icon assets. Distinguish local synthetic href-less evidence from three-engine CI normal-link regression and actual WordPress acceptance. All four CI passed, six hover images reviewed, merged 5401746. No exact Figma/physical device claim. PROJECT_ONLY.

- 2026-12-02 — News category URL contract: latest so17bbc091, official design-to-code session f654cb5b-6af5-4930-a7e1-a6b1da1e743d PC390:669/SP478:3029 context and renders. The existing archive template tested raw URL truthiness before esc_url, allowing unusable filtered URLs to create href="" and an empty native disclosure; PHP doubles reproduced four failing tests. Validate the escaped destination once, retain valid current/category links and query encoding, omit an empty disclosure, keep raw valid posts URL for the existing breadcrumb caller and clear posts page ID/URL together when invalid. Exact source blob13d8a9a4a89e8bc6572b9bb23aa45a920f1933b3 locally linted; isolated PHP contract old0/4→new4/4. No CSS/JS/assets/ACF/TOP/schema/owner/schedule change. This is a simulated WordPress-filter edge case, not observed school data or actual WP browser acceptance. #880 b663bd3 actual WP46899004991/job143523100837 category21/21, normal News15/15, About15/15 PASS; TOP Course15/15 FAIL at688:16 0!=5. #907 662226d WP46897639799 cancelled during browser installation, not Box failure. Next READY: static CI and review this independent template fix, then actual WP filter edge cases and owner-approved #664 normal/fixture contract, #872 before #880, #907 raw/component-only captures. #523/#524/534:1706/#785 remain gated.

- 2026-12-02 — News detail list-return contract: start so72cf15b8, Figma formal design-to-code session49f716e2-3137-4813-b8fe-867207b0db2f PC392:1740/SP506:2611 high-fidelity context and renders (260px return button; existing CSS/icons retained). Current front-page.php already delegates is_home() to index, but detail omitted the existing home_url('/') when Reading settings show latest posts. Resolve the URL from WordPress only; static front page, assigned posts page, invalid destination and breadcrumb ID behavior unchanged. PHP CLI with WP doubles old6/8→new8/8, php -l PASS; source blob e7441a1a8690eac15a7bd7648be34915a42a6b76 matched local candidate. Actual WP Reading settings navigation, styled PC/SP/focus/hover and physical-device acceptance remain pending; no CSS/JS/assets/ACF/TOP/owner/schedule change. #880/#872/#907 full runtime gate remains separate; #664 owner contract not changed. Next READY: scoped CI and review, actual WP Reading settings verification; retain existing #523/#524/#785/534:1706 gates.

- 2026-12-02 — News breadcrumb filtered parent destination: start so5adba0cf, fresh formal design-to-code session9b6aaf6a-b025-4a83-88d8-b19bc174d5c3 PC392:1362/SP507:2824 context/renders; footer506:1632 and fixed CTA510:2300 also retrieved for existing #872, no footer change. News breadcrumb ancestor code already omitted WP_Error/empty URLs but not values emptied by esc_url. Extend that existing guard, preserve raw valid URL for renderer, existing icon/CSS/current label/positions. Local PHP isolated decision probe with doubles old3/5→candidate5/5, not full WP or full template; actual template regression added, CI pending. No legacy breadcrumb branch, CMS/ACF/TOP/owner/schedule change. #872/#880/#907 remain gated; #664 Course contract unresolved. Actual WordPress and responsive visual acceptance pending. Next READY: scoped regression and all related CI, no merge on red shared WP gate; owner-approved Course contract before full acceptance.

- 2026-12-02 — #911 related archive pagination destination guard: start so5adba0cf, fresh formal design-to-code session9f8bc2d0-5243-4b30-85f9-b8cb981e0ad1, PC392:1244/SP478:3089 context and renders (PC five/SP three number window, 40px number, existing previous/next disabled treatment). Existing get_pagenum_link filters may yield unusable URL; old exact blob965ca04 rendered empty href for numeric/previous/next links. Candidate c50b2f143ad123bb4eb04dae9574d18c899fcb82 retains active page and normal link order, omits invalid numeric destinations, reuses disabled previous/next spans; no CSS/asset change. Local actual old/new PHP blobs, PHP doubles: invalid cases old0/4→new4/4, normal DOM signature6/6 unchanged, lint PASS. Chromium isolated actual PHP output with transcribed pager CSS excerpt and fixture tokens/font substitutes: 42/42 across 7 widths×100/150/200%×normal/invalid, Tab/focus/hover/overflow and visible numeric count. Not actual WP, full theme or official font/visual acceptance. Previous #911 a111e574 WP46907050880/job143551980793 completed failure: navigation line593 timeout, native/fiscal/editor steps skipped; TOP 15/15 FAIL (1!=0), unrelated integration blocker, no test waived. Existing breadcrumb static subtest42 PASS; add pager regression to same PR rather than competing branch on same test/doc. Next READY: exact new head scoped CI and actual WP integration; #872/#880/#907 and #664 owner contract remain gated. No TOP/ACF/CMS/owner/schedule change.

- 2026-12-03 — #911 pager hover: base so455d8cd, fresh formal design-to-code session4365e22b-8396-4e07-83af-f1aeecb7c4bd PC392:1244/SP478:3089 context + separately reviewed 482×40/335×102 renders. Existing numeric hover switched color/background immediately and previous/next underline toggled discretely, despite Human 0.3s rule. Scoped anchor-owner transitions reuse token, transparent underline to currentColor, reduced-motion none; current/disabled/focus/geometry unchanged. Local Chromium representative DOM, transcribed pager CSS and fixture tokens/fonts, 5 widths × 2 motion modes × 15 assertions: old120/150, candidate150/150 (hover/leave endpoints, duration, focus, disabled, geometry and overflow). Not full theme, official fonts, actual WP or visual acceptance. Add existing static regression (old first 3 fail, new all 4 pass in isolated source assertion); keep #911 existing branch, no new workflow or PR, no change to ACF/TOP/owner/schedule or shared WP test gates. #912 records runtime recovery; prior #911 WP run46909316103 cancelled during browser installation. Next READY: exact new head CI, owner-coordinated WP runner and Course fixture gate, actual WP/PC/SP and keyboard review before merge.

- 2026-12-04 — Course panel: Figma PC 114:635 and SP 279:2336 are white rounded panels. The phone slider track `279:2347` has `clipsContent` false and starts left of the panel, so neighbors run outside the white card and are cut by the 375px page. A transparent panel and `loop: false` left the about scene showing through the heading and an empty left side on the first card. PC `114:116` stays inside the white panel. Footer PC `114:485` keeps the school name on one line beside the mark; a 308px flex basis wrapped it and made the identity row 196px instead of 169px. PC 1380 stays a static 3-column grid. Not physical device acceptance. PROJECT_ONLY.

- 2026-12-04 — Fixed chrome focus: after #914 merge a3a4a948, local WP 7.0.2 / PHP 8.3.33 at http://127.0.0.1:28000. A fixed 60px scroll-padding misses wrapped and 200% text (real CTA 60px at 16px root, 106px at 24px, 219px at 32px on 320px width). Measure `#global_header` and `.jwsnj_spCta:not(.is-space)` with ResizeObserver, including 0 when the bar is `display:none` or absent; CSS tokens remain the no-JS fallback and desktop bottom padding stays 0. Edge headless matrix 320/375/767/768/1079/1080/1380, height 667 and 350, content focusables outside header/CTA: covered 0. Keyboard parts-catalog anchors (`event.detail === 0` on `.module_inPageLink-01` only) focus the decoded heading with a temporary tabindex and `preventScroll`; pointer clicks do not. Delegated click covers links added after ready. Not physical iPhone/Android, not a Figma visual pass. PROJECT_ONLY.

- 2026-12-04 — Media caption: Figma session 6190bcd2 PC344:929 / SP442:2788. Local WP 7.0.2 `core/media-text` attributes have no caption and `inner_blocks` is null, so the native block cannot save a caption. Opt-in columns style `jwsnj-media-caption` plus pattern `jwsnj/media-caption` keeps existing media-text posts unchanged. Draft insert parsed columns/image/paragraph and kept the caption, then the draft was deleted. Edge on /parts/ injection: SP375 stacks, image ratio 1.5, caption 12px/1.6/margin 20; PC1380 columns 590:735 (410:510), caption 14px/1.5. Editor click-through and physical devices remain open. `core/tabs` is not registered. Formidable Pro is installed and published forms are 0. PROJECT_ONLY.

- 2026-12-04 — Important notice slider: existing ACF `top_notice_select` / repeater `top_notice-01` / `date` / `textarea` / `none` only. One visible row stays the static PC 114:349 / SP 279:2233 bar. Two or more rows that are not `_hide` and not empty become one Swiper slide at a time with previous/next arrows (`rewind`, no autoplay). Hidden and empty rows stay out of the count. No new field. PROJECT_ONLY.

- 2026-12-04 — PC Course white panel: `114:635` stays 329px over the 1380 background (`220:56` bottom 2200, course top 1871). The photos `114:633` end at 1771, so 100px of the scene stays visible above the white. A 100px top pad and 60px row gap dropped the cards into that panel (10px at 1380, 57px at 1202). PC padding-top is 0, the card row gap is 49px, and padding-bottom is 429px (100 + 329) so a taller row still clears the panel while the overlap stays 329. SP 242px is unchanged. Edge headless 1080/1202/1380 measured gap 100/100/101 and overlap 329. Not physical device acceptance. PROJECT_ONLY.

- 2026-12-04 — About top margin and MV motion: PC notice `114:349` ends at 758 and About starts at 820 (62px). SP notice `279:2233` ends at 819 and background `279:2137` starts at 850 (31px). The section margin is that gap; it was 0. The MV stop button is removed. The photo loop keeps running, and reduced motion still does not start it. No DB change. PROJECT_ONLY.

- 2026-12-04 — SP About long label: the 1870px min-height left empty space under the four cards, and a longer last label used that space until it covered the white panel (sample gap 63px, four long labels -182px). SP padding-bottom is 306px (64px clearance + the existing 242px overlap). The course margin stays -242. PC 100px / 329px is unchanged. PROJECT_ONLY.

- 2026-12-04 — Fixed-page visual: Human confirmed PC `384:717` / SP `507:2724`. The English pill is the page slug, not a new field. The photo stays the existing ACF `page_img`. 404 and search use the same visual; their photo is the existing option `page_img-other`, and the English labels are `404` and `search`. PROJECT_ONLY.

- 2026-12-04 — Parts slider: Human asked for an ACF block. Repeater `jwsnj_slider` is image + caption only. The catalog H2 stays a heading. One valid image is the static PC `344:1139` / SP `442:3073` figure (660×439 / 335×223, radius 10, caption gap 20). Two or more use the TOP course arrow (40px accent circle, `\f061`, previous rotated) without autoplay. The next arrow always brings the following image in from the right, including the return to the first image. Empty and missing images are skipped. Not physical device acceptance. PROJECT_ONLY.

- 2026-12-07 — Empty navigation image uses Figma Noimage `442:2977` / `442:2978`: the image slot is `--jwsnj-color-base-lightgreen` with radius 5px, and the saved `img_njws-logo.svg` is 40×38, centered. A real attachment stays. A row with no image and no text is still skipped. The logo does not scale on hover. PROJECT_ONLY.

- 2026-12-07 — Remaining page heroes use the same visual. Form, one-column, and wide one-column templates take `_fixed-page-visual` (slug + `page_img`) and keep their own body. Tag, date, and author archives use the News archive. Other post types use `page_img-{type}` and that type slug; a single keeps the article `h1` and the hero title is a paragraph. The News bubble rule now matches the hide rule’s specificity, so a photo shows it from 768px up. A slider rendered without `.wp-block-acf-slider` still gets the block margin. Course child pages `534:1706`, unknown URLs, and empty Formidable forms stay untouched. PROJECT_ONLY.
