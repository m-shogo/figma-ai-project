# jwsnj 実装品質チェックシート

Human 指示（2026-11-20）に基づく案件固有のチェックシート。各作業単位で着手前・実装中・コミット前・マージ前・完了後に確認する。共通正本は `docs/frontend-quick-contract.md`、`docs/agent-human-fb-weak-spots.md`、`docs/css-strategy.md`。既存の品質ゲートや project guard を置き換えない。

記録方法: 各項目は PASS / FAIL / 未検証 / N/A（理由付き）で判定し、該当する検証ログ・スクリーンショット・コミット・PRへの参照を作業記録に残す。未検証をPASSとして扱わない。

## ローカル実行環境の制約（案件固有の決定 2026-11-20）

- [ ] ローカルWordPress・実ブラウザが使用できない場合は、該当QAを `docs/DEFERRED_RUNTIME_QA.md` に ID付きで保存し、`DEFERRED_ENV` として扱う。実機未検証をPASSや完了と書かない
- [ ] Figma/GitHubで実行可能なFoundation/パーツ実装・静的レビュー・CI・小さいPRを止めない。環境がないだけで全案件をBLOCKEDにしない
- [ ] **ローカル環境が使用可能になった最初の作業回は**、DEFERREDリストのENV-01からP0に着手する。対象コードSHA・Figma・ブラウザなどの実証を残してからPASSへ更新
- [ ] 新規パーツを実装・変更したら、ローカルで後日確認する項目をリストへ反映。既存PASSが無効になる共有CSS/Font変更には回帰QAを設定

## 初回・Foundation先行（画面実装より前）

- [ ] `DESIGN_FOUNDATION.md` とFigma現物PC/SPを読み、全体のカラーコード、フォント名/weight、画像/SVG、アイコン、余白・ブレークポイント、共通部品とテーマ読み込み設定を収集する
- [ ] CODIAベースThemeの既存CSS変数、font-face、既存JS・ACF・素材と照合する。サンプルは学習材料、Figmaが完成形。足りなければ適切に再利用・改修・追加する
- [ ] Figma由来アセットを本物の素材で管理し、仮の画像・文言・URLが本番表示されないようにする。フォント・アイコンの提供/ライセンスを確認する
- [ ] 共通の色・タイポグラフィ・画像/フォント読み込み・レイアウト基盤を導入し、PC/SPで検証する。文書だけで済ませず、導入と未検証箇所を区別する
- [ ] Foundation導入後は「ヘッダー → フッター → 一覧 → パーツ集 → 詳細 → 固定 → TOP」。コース紹介は未着手。未確定URLは作らない

## 着手前
- [ ] GitHub `so` のSHA、未マージPR・作業ブランチ、他の担当との競合を確認する
- [ ] `CURRENT_AUTHORITY.md` / `SPEC.md` / `DIRECTORY_MAP.md`、ベースTheme、関連テンプレート・CSS/JS/ACF、既存チェック・過去のLEARNINGSを確認する
- [ ] Figma最新PC/SPの実装対象・周辺セクション・hover/open状態・assetsを比較し、デザイン意図を理解する
- [ ] 変更対象ファイル、依存範囲、受入基準、実施できる検証と実施できない検証を整理する
- [ ] 通常テキストをFigmaの1行表示・座標だけで設計しない。2〜3行時の改行・高さ・周囲への影響を想定する

## 実装中
- [ ] 通常コンテンツは文書フロー・Flex・Grid等で組み、意図しない `position:absolute` / `height` でレイアウトを固定しない。装飾・意図的な重なりは例外可。**jwsnjの新規実装では `white-space: nowrap` は禁止**
- [ ] **通常テキストに `line-height: 1`（100%）を残さず、原則 `1.3`（単位なし）にする**。単体アイコンglyph等、必要な例外は理由を記録する
- [ ] 見出し、ボタン、ナビ、カードの文字列を2〜3行にした場合、行の重なり・周囲の余白・隣接要素・クリック領域が崩れない
- [ ] PC/SPと中間幅・長い日本語/英語混在文言・CMSの可変テキスト・フォント差を想定し、`height` / `min-height` / `overflow` / `flex-shrink` などを確認する。**150〜200%文字拡大の専用テストは不要**
- [ ] **視覚的中央揃え（Human FB 2026-11-25）**: 円・枠内のアイコンや矢印はCSS boxの中央とglyphの見た目の中央を区別。Figma原寸と実装原寸で実描画領域・重心・上下左右余白・文字との軸・状態間の位置を照合し、デザイナーの意図を再現する。font/side bearing/baseline/letter-spacing、公式SVGのviewBoxと余白を確認。長文・PC/SP/中間幅・hover/focusでも不自然にならないこと。実装画像未取得なら視覚未検証とする。
- [ ] 使用アセットと実装位置・サイズを確認。ナビは **PC hover / SP click・tap** を主動作として操作検証。既存のfocus・keyboard操作を破壊しない
- [ ] 既存のWordPress/ACFとThemeの書き方に合わせ、未承認のfield・slug・ダミー文言を創作しない

## WordPress編集用パーツの完了条件（Human 2026-12-11）

- [ ] 対象の投稿タイプの実編集画面で、ブロック挿入・スタイル一覧・ACF編集欄のうち該当する入口を開く。追加・選択肢の順序・編集項目を確認する。ブロック登録、挿入許可リスト、スタイル登録、ACF Local JSONの読み込みも該当するものを確認する。
- [ ] テスト用の下書きで実際に追加・選択して内容を入れ、保存して開き直す。設定値の保持、編集画面内の表示、プレビューまたは公開側の表示と該当する操作を確認する。
- [ ] ACF Local JSONの定義を手で変更したら、対象グループの `modified` を変更時点のUnixタイムスタンプに更新する。既存DBの定義より新しい変更が、実際の「ACF → フィールドグループ」で同期候補に出ることを確認する。

## コミット・push前
- [ ] スコープ外の差分や整形が混入していないかセルフレビューする
- [ ] `line-height:1` / `100%` の通常テキストと、固定高/折り返し不可の指定がないか（通常テキストへの `white-space: nowrap` は使用不可）変更箇所と関連部品を検索する
- [ ] 実行可能な構文・ビルド・静的チェックを実行し、結果を保存する
- [ ] 実行可能なら実機で2行・3行、PC/SP・中間幅、hover・open/close、横スクロール、共通部品の回帰を確認する
- [ ] 独立した小さな変更としてコミット・pushする。未検証は理由を明示する

## PR・soへのマージ前後
- [ ] PR差分、CI結果、競合、対象SHA、他の作業との整合性を確認する
- [ ] 未解決の重大な差分を残したままマージしない
- [ ] マージ後に `so` を再取得して反映を確認する
- [ ] 今回発見したミス・見逃した理由・再発防止・検証を `LEARNINGS.md` とチェック項目へ反映し、次回の作業単位を明示する

## テキスト行間の判断例
- 通常の本文・見出し・ナビ・ボタン：`line-height: 1` と指定されていたら原則 `line-height: 1.3` にする
- アイコンフォントや装飾のみ：必要なら `1` を維持可能。ただし文章テキストへの流用はしない
- Figmaとの差異：単一行の高さだけで合わせず、複数行やレスポンシブでの自然な伸びを優先し、実測して説明する

## 2026-11-30 — 細部品質チェック（共通・パーツ・Header・Footer・TOP）

Human「aiでよく注意、修正してる細かい部分しっかりやっていって リスト作ってパーツ、ヘッダー、フッター、top」。
ChatGPT/Cursor共用の着手・受入チェック。既存の共通 W1–W10、frontend-quick-contract、DESIGN_FOUNDATION、P2/P2-TOP、CUR-01〜09 を置換しない。数値はJWSNJの既存Figma/承認済み差分を優先。今回の一覧は確認項目であり、全項目の合格や新規仕様承認ではない。

### 共通（C）
| ID | 確認する細部 |
|---|---|
| C01 | Optical Alignment: CSS box中心だけでなくglyph/図形の視覚重心を原寸確認。 |
| C02 | 日本語・英語・数字・アイコンのbaseline、字面、左右の見た目の余白。 |
| C03 | family/weight/size/tracking/line-height、実フォントロードとfallbackを区別。 |
| C04 | margin/padding/gap、先頭末尾、二重余白、隣接セクションの境界。 |
| C05 | 2〜3行、長い英単語、日本語混在、文字量増加時の自然な高さ・折返し。 |
| C06 | CMS文字箱の固定高なし。素材寸法・意図的装飾・承認済みHeader等とは区別。 |
| C07 | 通常文字のnowrap禁止、min-width/overflow/クリップによる文字欠落なし。 |
| C08 | SVGの公式バイト・viewBox・比率・stroke、FA family/style/glyph、向きと重心。 |
| C09 | 正式画像の選択、aspect-ratio、crop/焦点、radius、解像度、読込失敗。 |
| C10 | hoverの枠厚・外形・当たりをrestから確保し、レイアウトを動かさない。 |
| C11 | hover/状態変化は原則既存tokenまたは0.3s。対象propertyのみ、reduced-motion。 |
| C12 | 開く/閉じる両方向、途中連打、開いた形を維持したclose、同期。 |
| C13 | 実際のpointer/tap対象と見た目の一致、無効要素は操作対象にしない。 |
| C14 | Tab/Shift+Tab/Enter/Space/Escapeの該当経路、focus-visibleと復帰、ARIA同期。 |
| C15 | Figma基準1380/375、狭幅320、該当768/1080境界前後と中間幅、往復resize。 |
| C16 | Chromium/Firefox/WebKit差、scrollbar gutter、フォント読込後の同時点計測。 |
| C17 | 0/1/見本/見本超過、画像・リンク・項目なし、余計な空白やダミーなし。 |
| C18 | CMS追加・編集・削除・並替え・保存再編集、実編集値とQA fixtureを区別。 |
| C19 | class owner内にmedia/state/hover、同じ部品の重複定義・不要overrideなし。 |
| C20 | specificity/cascade/inheritance、CSS/JS breakpoint整合、隣のownerへの漏れ。 |
| C21 | 自作2スペース、既存Theme/責務/escape、公式素材・共通変数再利用。 |
| C22 | CODIA残骸・仮URL・不要なサンプル素材を消す。正当な既存機能/vendorは保護。 |
| C23 | 全可視layer、装飾/背景/影/透明余白、重なり順、full-bleed/inner幅、hidden区別。 |
| C24 | 実画像＋操作＋測定、font/画像条件・SHA・viewport・engine・状態を記録。静的合格と視覚合格を分ける。 |

### パーツ集（P）— PC339:23 / SP433:2015
| ID | 確認する細部 |
|---|---|
| P01 | H1〜H4の上下余白、二色下線、花・マーカーの位置、複数行の下線幅。 |
| P02 | 本文・太字・黄色marker・リンク下線・日本語組版、段落間の余白。 |
| P03 | Box/Group/Columns: 枠・背景・内側余白、横/縦並び、最後の子の余白。 |
| P04 | Media/Text: 410:510比率/40gap、SP順序、画像とcaption20、14/12px、可変CMS画像・左右指定。 |
| P05 | リスト/注釈: bullet/数字と2行目の字下げ、入れ子、隣接注釈20、長文。 |
| P06 | ボタン各種: 文字幅/余白/高さ、矢印と外部/PDF/添付glyph、hover反転、hrefなし、keyboard。 |
| P07 | 表: 見出し/罫線/セル余白、長文、SP横スクロールとヒント、ページ全体は横overflowさせない。 |
| P08 | Accordion/Details: plus/minus、行高、開閉motion、長文、他行への自然な押出し、focus復帰。 |
| P09 | 区切り線・ページ内リンク: 長さ/花/余白、anchorとHeader offset、リンク当たり。 |
| P10 | Gallery: 2/3列のSP配置・間隔、3:2 crop、caption、zoomの位置/hover/keyboard/close。 |
| P11 | Large Navigation: 画像と矢印・タイトル/本文、カード間隔、0/1/複数/長文/画像なし/リンクなし、既存表示PHP共有。 |
| P12 | Small Navigation: 既存CMSの動作/長文/空状態。専用Figma未確定をデザイン合格としない。 |
| P13 | 共通slider: Figma画像幅/ratio/radius/captionは確認対象。操作/CMS未承認を勝手に作らない、確定後は既存Swiper。 |
| P14 | Gutenberg editor canvasとfrontの差、既存native/ACFブロック保存再編集。core/tabs版gate、無断更新なし。 |

- 2026-12-02 P06/P07/P14: 受入証拠集約（開始so61507443）。#881 head2741af3 WP46803843615/job143196760966 actual WP core/button DOM変種8状態×3engine×4幅=96/96 PASS、nativePartsEditor invalid0/save/reopen PASS（保存fixtureは既存2 linked、8変種はブラウザ内のみ）。CSS46803843683/job143196761166 normal15/15 stress12/12、Static46803843619/job143196761162 parts126/126、Guard/Audit成功。artifact15568466991 native-button-state PNG6枚（375/1380×3engine）をダウンロード目視、通常色・outline・矢印・focus表示確認、SP Chromium/WebKitに固定headerも写る。新session 5f6745f6-d72c-4a27-9be3-0feb44dc2507 PC344:968/344:969 SP442:2842/442:2833 context/実画像。実WP全体FAILはnavigation-browser-qa.mjs:593:24とTOP News15/15 1!=0、合格済みのボタン再検証を単独理由にCIを繰り返さない。#885 e246bd0 native/legacy8/8、#887 19d2a1b table18/18の既存証拠も保持（各PR headの結果で最新so統合合格ではない）。いずれも未merge。次READYは#872の既存footer/normal About QAと#664 ownerの空ACF固定5カード・QAリンク付きfixture契約の整合、#880実WP再受入、最新soと各差分の安全な統合。#664 ownerへの依頼は既存コメントにあり新回答なし、重複依頼しない。実ACF Pro/物理端末/全体visualは未受入。今回production/CMS/owner/schedule変更なし。

- 2026-12-02 P09/C17: ページ内リンクの全角・NBSP・EM spaceのみのラベルがPHP trimを通過し、空リンクと誤った列数を生成することを実PHP＋ACF/WP doublesで再現。Unicode空白のみを除外し、非空文字の全角空白・改行・0・既存fragment・escapingを保持。旧2/2失敗、新2/2成功、PHP lint PASS。元blob08fc5da、新06ad61b、test79cb980はローカル実行とGit一致。正式Figma session a33f5e41-e848-4ab2-a08a-08d63dc54e5c PC357:1022/SP442:2948 context/画像照合。CSS/JS/ACF schema/ownerは変更なし。実ACF Pro/PC/SP/keyboardは#523/CUR-08残検証。#885デバイス切替QAとは別作業、次READYは各最新CIと実ログ。

- 2026-12-02 P11/P12/C17: #886のUnicode空白問題を兄弟のACF Large/Small Navigationで実PHP再現。旧各4/4 FAIL（全角/NBSP/EM空白のみの行・有効行混在・空見出し・画像のみで無名リンク）、候補各4/4 PASS、正常長文・0・内部全角空白の出力は同一。PHP lint PASS、修正blob47dec6c/cc75b16は実行した候補とGit一致。正式Figma skill/session bb8511f8-059a-487c-b69d-fde3550a2d84 PC384:817/SP442:3079 context/画像、Small専用Figma未確定につき視覚合格とはしない。ACF callerのみ修正し共有card/TOP/CSS/schema/素材不変。既存PHP回帰テストを拡張、既存Static workflow navigation*.php対象で実行。実ACF Proと物理端末は#523/CUR-08未検証。#887 head19d2a1b WP46801288517/job143188064538 actual table normal12/12 fault6/6 PASS、3engine、artifact15566594141 33 PNG目視（通常hint/末端到達/focus確認）。job全体は旧footer QAとTOP News FAILで未merge。#885 native/legacy 8/8の受入証拠は当該PR、#872既存修正済みnav QAと#664 ownerのCourse fixture契約未解消。次READY: 本PR静的CI・差分merge、#872/#664 owner整合後に既存赤CI解消、#885/#887安全merge。

- 2026-12-02 P07/C17: #887 isolated Chromium前回5/5合格に加え、actual WP table probeへ実bundle constructorを完了後に先頭表のみ意図的にthrowする回帰QAを追加。既存実WP表をブラウザ内だけで複製、2表のnative keyboard/最終列・失敗hint非表示・正常hint・inline復元・PC/SP往復・再試行なしを3engine×2開始幅で検査。通常12ケースは保持。WP setup成功/非cancel条件を表stepに限定して追加（#885と同一行、先行FAILを合格化しない、#785と重複統合しない）。正式skill/session e99b73dd-16ec-405b-8f6f-9ffbb15353d0 PC357:970/SP445:3237 context/実画像。構文PASS、新実CI未検証。#885 最新head e246bd0 WP46800012012/job143183728916 native4/4 legacy-v2 4/4 PASS、旧API Desktop1380非iframe→Tablet781/Mobile479 iframe→Desktop1380非iframe、保存再編集PASS。ただし既存navigation/TOP News FAIL、actual ACF Pro固有ページ未確認、#885全CI未合格。次READY: #887新head実WP table正常12/障害6ケース実ログと画像、#885 artifact review・ownerの赤CI解消後のみmerge。production JSは#887既存修正のまま、ACF/schema/owner/schedule不変。

- 2026-12-02 P07/C17: 既存ScrollHint初期化が例外を投げるfault injectionで後続表の初期化が停止することをGit正本JSで再現。optional enhancementの失敗を表単位に隔離、partial vendor hintはlistener参照を壊さずhidden/aria-hidden、CSS inline復元、ネイティブスクロールと既存Tab/aria維持、再試行なし。正常な後続表は既存ヒントを表示。旧/新の隔離JS doublesで例外・後続表・resize復帰を確認。正式Figma session bf901fc9-908f-4fbf-89a1-01cf09aca604 PC357:970/SP445:3237 context/画像確認。実WPでの発生は未確認、CSS・素材・ACF定義・vendorコード不変。既存Static/WP CIと実画像は未確認。次READY: 最新CIの結果確認、#885の実デバイス切替結果を優先。

- 2026-12-02 P07/C17: #887 latest base3af3c0c8 includes #888/#889. Checklist insert conflict only; preserve both branches' evidence, historical test results and accepted base changes. Exact production/test/workflow blobs from head19d2a1b retained. Actual WP table normal12/12 fault6/6 at old head, not current integrated acceptance. Fresh skill/session cfe79698-13e9-4f4f-acb9-8e38c90baa0c PC357:970/SP445:3237 context and images. #880 latest head877c913 WP46809663825 actual category/fiscal30/30, nav step PASS, remaining TOP Course 0!=5 linked-card assertion. No new owner answer; no production Course/ACF or test weakening. Next READY after explicit owner contract: integrate shared runtime workflow and footer/category QA, then full latest-head acceptance. New CI triggered by resolving merge conflict; do not rerun unchanged failures.

- 2026-12-02 C17/P11: #882 merge e3e2fa0、最新head93278e1のStatic 46785977716/job143135889528 parts114/114、Guard 46785977762/job143135889646 2 commits/0 failed、Audit 46785977789 PASS。空一覧を初回有効行まで出力しない。処理と整形を別commitにする。PC384:817/SP442:3079新session571fecc4-e57c-4277-bcde-1d82ee94f383 context/画像確認。P12兄弟の同一空一覧を旧PHPで再現（新テスト旧1/2失敗、新2/2成功、PHP lint成功）。Small専用Figma未確定のため表示CSS/画像/文言/リンク判定/ACF定義/TOP変更なし。実ACF Proと実機はCUR-04/08・#523の残QA。Small最新CIと差分確認が次READY。#881は末尾追記のみのためP11/P12付近の独立追記、他の記録を保持。

- 2026-12-02 C13/C17/P12: #883 merged 3d628a9, source blob bf0a1cd. Small Navigation had inconsistent emptiness rules: string `0` passed row/link validation but PHP truthiness suppressed the label, and whitespace-only sibling text generated empty markup. Normalize trimmed strings once, use strict empty-string comparisons, retain internal newlines, escaping, existing href/disabled behavior and ACF ownership. Local PHP stub with verified source/test blob identity: old 2/3 PASS, new 3/3 PASS, PHP lint PASS. Fresh official Figma design-to-code session 584ad1ce-093a-47b5-b8c4-077f43593f47, Large Navigation PC384:817/SP442:3079 context and images inspected; Small-specific Figma still unconfirmed, no visual CSS changes. Actual ACF Pro and PC/SP rendering/keyboard not accepted by stub; #523/CUR-04/08 remain. #872/#880/#881/#785/#664 paths untouched; existing WP integration failure is not a new regression. Next READY: final scoped CI/diff, then independent approved parts with demonstrated mismatch; retain Course empty-ACF contract decision with existing owner.

- 2026-12-02 P14: 実WPのDevice Previewを Desktop→Tablet→Mobile→Desktop と切替する独立回帰QAを既存 native-parts-editor-qa.mjs に追加。外側viewport固定、各回の実document/iframe/幅、root tokens/CSSOM、heading geometry、button長文/FA、palette theme/core値、PNG、保存内容不変を検査。正式Figma session 887bb5b6-bb1c-4ebb-8648-069121d44626 PC344:906/344:901 SP445:3209/442:2766 context・実画像確認。旧実ログ job140708009484 では iframe 1100/744 に themeEditorPaletteBlockEditor stylesheet が存在しており、admin_print_styles が必ず欠落するとは断定しない。WP公式 https://developer.wordpress.org/block-editor/reference-guides/block-api/block-api-versions/block-migration-for-iframe-editor-compatibility/ に従い実切替を検証。既存QAを保持し、production CSS/PHP/ACF/owner/workflowを変更しない。構文チェックPASS、実CI・画像未確認。次READY: 各modeの実ログ、失敗があれば実selector/asset/tokenの原因に限定して修正。実ACF Pro混在ページはCUR-08/#523、#785/#664/#872/#880/#881は別ゲート。

- 2026-12-02 P14/P07: #885 WP46793893881/job143163018389 は browser install 中にcancelled。#887 WP46796292281/job143171091667 は環境構築/Formidable成功、navigation-browser-qa.mjs:593 footerButton非表示timeout、TOP News 15/15ケースで1 !== 0。これらは#872/#880の既存owner範囲であり本PRで変更しない。Gallery/Table/native seedが先行失敗でskipされeditor QAもseed gateでskip。既存wp_setup成功かつ非cancel条件を3 stepに追加し、既存failureはjob failureのまま、continue-on-errorなし。実editorがgallery/table fixtureに依存するため3 stepを対象とした。最新so c0bcce8cの#886を保持し、既存3パスのみを統合。正式skill/session 979b65de-8717-486c-9153-60836a4555f8 PC344:906/357:970 SP445:3209/445:3237 context/画像確認。実WP新CIと画像未確認、production CSS/JS/PHP/ACF/schedule変更なし。#785のtabs追加は別差分で保留。次READY: 新CIで独立seed・editor Device Previewの実ログ確認。#887は表の実検証未到達のため未merge。

- 2026-12-02 P14: #885 head4604349 / WP46797566397/job143175331022 actual WP7.0.2: Device Preview Desktop1100→Tablet781→Mobile479→Desktop1100、4/4 PASS、全mode iframe=true。H2/H3/H4 30/24/18→30/24/18→24/22/18→30/24/18、palette theme/core #f8f8f8、FA loaded、長文button overflow0、native保存再編集・tableEditorPersistence PASS。artifact15565675277をダウンロードし device heading/button 8枚を目視、CSS消失なし。Gallery/Table/native fixture到達も成功。ただし同jobは既存navigation/TOP News失敗、#887固有JSはこのSHAにない。現象はnative-onlyで未再現、ユーザー実ACF Pro混在ページは未検証。公式 https://developer.wordpress.org/block-editor/reference-guides/block-api/block-api-versions/block-migration-for-iframe-editor-compatibility/ のWP7.0 legacy API<=2条件に基づき、既存probeを共通化し、実editorの一時client-side API2ブロック（保存なし、再読込で内容不変検査）でDesktop非iframe→Tablet/Mobile iframe→Desktop非iframeを追加、palette値もassert。QAのみ、production schema/ACF/URL/owner/schedule不変。正式skill/session 383a3e1a-569f-4c0d-aaf6-c7405e41b7d2 PC344:906/344:969 SP445:3209/442:2833 context/画像確認。次READY: 新headのlegacy probe実CIと画像、実際のACF Pro混在ページで再現条件採取。全CI合格前にmergeしない。

- 2026-12-02 #885: head5a3d972 の Guard run46799008032/job143180315680 は旧commit41f1b0aeで整形200行/268行と機能変更が混在しFAIL。自己所有PR branchのみ、旧headをlease確認して4604349以降の機能/整形/文書commitを分離（テスト内容・既存承認・#886保持、guardルール/閾値変更なし）。両版構文チェックと空白以外同一を確認。旧head static/audit PASS、実WP46799007668は進行中。正式Figma session 6bda4878-7be5-4468-b303-58fecfc5cb47 PC344:906/357:970 SP445:3209/445:3237 context・実画像確認。次READYは新head Guard実ログ、旧API混在runtime、全CI受入。#887固有のJS runtimeは未受入。

### Header（H）— PC603:2939、開状態599:2726 / SP480:3954
| ID | 確認する細部 |
|---|---|
| H01 | 正式ロゴSVGの寸法/余白、日本語・英語校名のweight/字間/baseline・改行。 |
| H02 | 90px単列（補助なし）/120px既存補助あり/60px SPの現行実装契約、wrapper/anchor/flyout offset連動。 |
| H03 | PCナビ文字/矢印の間隔、active/hoverの下線と色、長い親子メニュー・中間幅の衝突。 |
| H04 | メガメニューの幅/開始位置、下層の線/写真/矢印、shadow/union等の正式素材と重なり。 |
| H05 | hover移動経路、隙間で意図しない閉鎖なし、複数menu切替、keyboard/タッチ代替。 |
| H06 | SP hamburger/closeの線・中心・白いfocus、固定Headerとスクロール領域の境界。 |
| H07 | SP子階層の＋/−、余白・罫線・タップ領域、開閉motionとARIA。 |
| H08 | overlay全幅・穴/ちらつきなし、z-index、scroll lock/復帰、外側/Escape/resize閉鎖。 |
| H09 | CTA3種の公式SVG・文字・PC/SPの方向/寸法、境界に隙間なし。未確定hrefは空のまま非操作。 |
| H10 | WP global-nav/sp-nav/sub-navの割当と空状態、二重出力なし。実CMSはCursor、#849実WP検証と区別。 |
| H11 | 320/375/1079/1080/1081/1380、ブラウザ差、safe-area・物理端末、長文・フォントfallback。 |

- 2026-12-02 H09/C17 #899: SP固定CTAのhrefなしhoverを抑制。旧CSS CI46858214744/job143380229977 は css-browser-probe.mjs:290:23 の旧未リンクopacity<1期待でtimeout。実ブラウザQAを未リンク3件のopacity=1、隔離fixtureだけのhref付き3件の既存opacity token・復元・href除去に分離。代表DOMのChromium比較は旧未リンク0/3→修正3/3、linked/restored両版3/3。正式skill/session ebcf08fc-a7e1-4c76-8f62-10e26876192e SP510:2300 context・実画像確認。#880共有runnerの別hunkは変更しない。新CI/画像、実WP統合、物理端末未受入。#872/#664の既存gate、owner/ACF/TOP/URL/schedule維持。

### Footer（F）— PC221:335 / SP506:1632
| ID | 確認する細部 |
|---|---|
| F01 | 公式左右イラスト・生徒・パズル・線のPC/SP切替、寸法、位置、重なり、欠落なし。 |
| F02 | 広幅でもイラストを拡大/移動せず線だけ延長、端点・継ぎ目。 |
| F03 | 英文の正式fontで2行、46/28等の既存設計値、和文/英文位置、lang属性。fallbackは自然wrap。#847の500/32調整を維持。 |
| F04 | 日英ロゴ、連絡先との20px、SNSとの24px等の既存実測契約、電話glyph/ブランドglyphの中心。 |
| F05 | footer-navだけを1回、親子孫/長文/空メニュー、SP並びと罫線。 |
| F06 | Instagram/外部リンク/電話のhrefと操作状態、正式情報のみ、未確定先を作らない。 |
| F07 | 下帯・copyright・プライバシー・ページトップの位置/hover/focus、リンク未設定時の非操作。 |
| F08 | ページ末尾/直前sectionの余白、背景全幅、横overflow、実スクロール。 |

- 2026-12-02 F06/C11/C13: Footer Instagram未リンクのhover反転とreduced-motion詳細度不整合をowner内で修正。正式skill/session4f57eff2-eaef-4d08-b231-ac447ef4d192 PC221:335/SP506:1632 context・実画像確認。代表DOM・CSS抽出を隔離Chromiumで7幅/8条件検証、旧42/56→新56/56（未リンクhoverとreduced-motion各7件改善）。既存PHP/URL/Brands glyph/32px/色/余白維持、実fixtureの3engine hover/focus/transition検査追加。新CI・実WP・物理端末未受入。#872/#664契約、owner/schedule不変。

### TOP（T）— PC114:28 / SP279:2136（共通パーツ受入後、既承認範囲のみ）
| ID | 確認する細部 |
|---|---|
| T01 | MV: PC/SPキャッチコピーの公式SVG、写真の順序・crop・段差・gap、余白・相対位置。 |
| T02 | MV Swiper: 右→左連続、継ぎ目/速度、停止再開/resize/画像不足/reduced-motion、semantic clone。 |
| T03 | 重要なお知らせ: ベルの重心、日付と本文、背景・余白、長文/0/1/複数、前後sectionと重ならない。 |
| T04 | About紹介: 地図/pin/花/ドット、公式素材と相対位置、本文と装飾の衝突。 |
| T05 | Aboutカード: 写真crop、回転・重なり・前面切替、hover/focus/keyboard、SP順序、長文と空状態。 |
| T06 | About〜Courseの共有背景: 正式画像出所・fill/blur/overlay・端/接続、近似素材を作らない。 |
| T07 | Course: Large Navigation共有、PC3列/SP既存Swiper、カード画像・タイトル/説明/矢印、花/背景、件数変化とdots。 |
| T08 | 入学検討者向け: 3アイコン、写真/影/花/バッジ、左右余白、hover、リンク未設定。 |
| T09 | News: 実投稿5件/0件、カテゴリ・日付・タイトルの列とbaseline、marker/矢印、長文、一覧共有row。 |
| T10 | カテゴリ選択等overlay: 背後コンテンツ高さ不変、開閉両方向、外クリック/keyboard。既存Figma該当箇所のみ。 |
| T11 | Instagram: 正式素材/Brands glyph、Newsとの左右比率・gap、SP順、アカウント未確定なら誤リンクなし。 |
| T12 | 下部バナー: 正式原本/権利・crop/余白・hover。透かし除去/本番仮画像は禁止。 |
| T13 | TOP全体: section欠落/意図した余白/背景と境界、Header/Footer・SP固定導線の重なり、全幅横overflow。 |
| T14 | CMS接続: 表示owner共用、実データ0/1/複数、ACFはCursor、QAダミーを本番に登録しない。 |

### 運用
- 実装前は対象IDと同family/隣接箇所を選び、Figma高精細context/画像・現行コードを照合。操作状態まで確認し、必要なら該当子nodeを取得。デザインが未承認/素材不明なら当該だけ保留。
- 実装後は既存テスト・fixtureを優先し、対象IDを PASS / FAIL / NOT_VERIFIED / N/A（理由付き）で記録。証拠は対象SHA・Figma node・幅/状態・engine・font/data・ログ/画像・PR。既存合格を変更で壊す場合のみ必要な回帰を追加。細部を直すだけの無限QAを避け、実証された差分から修正する。必要に応じて150/200%文字拡大をrisk-basedで確認し、通常の専用テスト一律追加を要求しない。
- ChatGPTは表示/操作・共通部品・CI、Cursorは既存CUR台帳に沿って実CMS/ローカル/公式素材/端末で同じIDを確認。未完了差分は既存LEARNINGS/DEFERRED_RUNTIME_QAに証拠とownerを残す。新規workflowやowner変更を伴わない。
- 既存の#523/#524、#664のACF承認、#785のWP版、534:1706禁止、Small Navigation/共通slider未確定、正式URL/素材権利の条件を維持。色はFigma正本を尊重。合格件数を推測しない。


### 2026-12-01 — TOPの大欠落を先に発見する運用改善（Human振り返り）

Human「top全然出来てなかった、たくさんやってもらったなぜchatで出来なかったか改善、反省次にいかして gitみて」。根拠・反省は [WORKFLOW_LEARNING.md](WORKFLOW_LEARNING.md) の同日振り返りを参照。既存の共通 Section Integration Ladder / T01–T14 / 承認・owner gate を実行するための案件内チェックであり、新規仕様の承認や共通ルールの自動昇格ではない。

| ID | 作業選択・受入チェック |
|---|---|
| T15 | TOPに着手可能になった最初のrunで、通常URLと明示的な非公開QAデータ入りのページ全体を区別してSP→PCでcaptureし、Figma親frameの全可視要素と照合。Header→MV/CTA→Notice→About→Course→Applicants→News/Instagram→Banner→Footer→固定導線の順序と有無を確認。親frameで見える部品がsection索引にない場合も漏らさない。 |
| T16 | 欠落・大きな配置差・背景/重なり・操作不能を先に一覧化。各項目は「画面に出るか」「表示/操作owner」「データ供給元」「素材・URLの承認」「通常/QA経路」「証拠」「最小の次作業」を明記。欠落を残して独立した細部QA/文書PRの件数を進捗の代用にしない。 |
| T17 | 既存表示部品があってもcaller/args/early return/ACF空/asset decode/CSS表示/JS初期化を実ルートで追う。正式データ待ちなら既存の明示QA経路で正規保存素材を組み合わせて描画し、未承認の通常fallback・仮リンク・CMS seedを作らない。固定の承認済み素材・文言とQAサンプルは別。 |
| T18 | 大欠落の修正後は関連sectionと隣接boundary/clusterを同じ実ページで検証。Header/MV/固定CTA、About/Course背景、News/Instagram、Banner/Footerの関係を先に見る。PC/SP・中間幅・必要な状態の全体画像を再取得し、以前の単体PASSを流用して統合PASSとしない。 |
| T19 | href未確定でもFigmaで承認済みの形・矢印・hoverは実装可能。実リンク/keyboard navigation/操作可能性は別。装飾アイコンの固有寸法は共通imgルール下の実測で確認。公開素材の権利や未承認の表示内容を推測しない。 |
| T20 | 大欠落を修復するPRは同じSHAの既存関連CI・差分・実画像を受入条件にする。関連CIが赤なら原因を確認して保留し、既存仕様を緩和して緑にしない。正式環境が必要な検証はCursorへ、Chat側のfixture/CIで可能な表示実装は先に。 |
| T21 | 報告は「実装済み」「通常URLで表示済み」「QAデータ入り全体表示済み」「操作・境界検証済み」「正式CMS/実機受入済み」を区別。各未完をFAIL/NOT_VERIFIED/BLOCKEDと理由で示す。Git変更件数・CI件数を完成率に変換しない。 |

既存パーツ優先・owner・#523/#524/#664/#785・534:1706の条件は維持。すでに合格した部品を一律再検査するのではなく、実ページの欠落・変更された依存境界・未受入条件へ作業を集中する。

### P06 検証記録 — 2026-12-02

- Human提供 `qa/fixtures/parts-catalog-owner-reference.html` に href 未設定の標準/outlineボタンが実在。Figma PC344:968/344:969・SP442:2842/442:2833 の通常/hover色を確認。未設定aを操作可能に見せないため frontend hover のみ href有無で制御し、既存 editor preview、native focus、0.3s、色・geometry・glyph を保持。隔離Chromium簡略DOMで5幅×大/小×標準/outline×href有無40/40候補確認。実Theme CSS・3engineの新規検査/画像と実WPは未受入。#880/#872/#664/#785と非競合、正式URL/CMS変更なし。

- #881 head 5f8c940decbf09fd23ff554a431301ac6854d9d3: CSS run46766080187/job143067013882 buttonLinkState 15/15 width-engine cases (120/120 button checks); Static46766080190/job143067014723 parts113/113; Guard46766080209 and Audit46766080553 success with actual logs. Artifact15550758682 downloaded and six PC/SP PNGs reviewed; neutral colors, visible arrows, long labels wrapping without obvious overlap. Exact Figma font/pixel and physical device acceptance not established. WP46766080232/job143067014604 FAIL: navigation-browser-qa.mjs:593:24 tries to scroll an invisible SP footer control at767 (current design hides sitemap under1080); TOP15/15 failures 1!=0 immediately after fixed sections PASS, base test still expects no ordinary About cards despite current caller; #872 already changes these expectations, and its own Course fixture contract remains red. Do not duplicate those changes or bypass whole CI. #881 merge withheld. Fresh formal session 81d18419-bd82-4b2f-b465-ac30d23d0e8d PC344:968/344:969 SP442:2842/442:2833 context/images. New independent follow-up extends same dedicated #881 runner, not shared #880 runner: verify small glyph color inversion, every sequential Tab and focus-visible, actual text ranges vs icon reserve at 150/200% and hover/stress PNGs. No production code changes in this follow-up; new CI not yet verified. Next: review new CI, fix only evidenced button faults, then integrate once existing #872/#880 actual WP owner gates clear. No new spec/ACF/URL/schedule/owner changes.

- #881 head197d19d9c0843ef0f5363d36a510207cc45b563b CSS run46768191280/job143074418698: Chromium/Firefox normal 10/10 width-engine cases (80 button checks) and 8/8 text stress width-engine-scale cases (64 button checks). WebKit 5/5 fail at large-fill-true leave: anchor white, glyph still rgb(168–177,222–227,191–197) after fixed350ms. CSS explicitly transitions both anchor color and currentColor-derived glyph, so the working hypothesis is cascading interpolation lag. Fresh mandatory Figma session 6b9051a4-0bec-49c6-beb9-9affd193fc17 PC344:968 SP442:2842/442:2833 context and actual images confirm matching label/arrow colors. Remove redundant large glyph transition; retain single anchor 0.3s, independent small glyph 0.3s with reduced motion, all geometry/assets. New probe asserts per-frame equality of large label/glyph, exact endpoint colors and declared durations, no bypass or tolerance. New CI pending, WebKit hypothesis not yet verified. Actual WP run46768190930/job143074417815 repeats known footer/TOP obsolete tests (#872); no cross-owner writes. Next: review fresh CSS log + hover/stress artifact, address evidenced failure; no merge until relevant runtime gates cleared.

- #881 head2e2ad975f14c91b0a589236829e34ee82958a1bf CSS run46769987780/job143080665552 PASS: 15/15 width-engine buttonLinkState (120/120), 12/12 text-stress width-engine-scale groups (96/96), including all WebKit cases; label/glyph same-frame equality, exact endpoints, reduced motion and sequential focus passed. Artifact15552126873 downloaded: reviewed 6 neutral, 12 hover, 12 stress PNGs as contact sheets, long labels retained and no obvious icon collisions; 375px/200% extreme continuous strings require many lines, not a visual parity claim. Static run46769987852/job143080665936 FAIL only in small circle/glyph test: regex stopped at nested reduced-motion closing brace, so letter-spacing/text-box-trim declarations were excluded despite unchanged CSS. Correct extraction using matching indentation for the complete owner-local pseudo rule; all geometry assertions retained and targeted extraction checked against exact branch CSS. No production change in this follow-up; full fresh CI pending. Fresh Figma session 8105e691-5e91-4887-b0c0-4b40c945759a PC344:969/SP442:2833 context and images. #872/#880 existing shared WP gates remain separate; no changes to other owner, CMS, approved scope, or schedule. Next READY: inspect final static+WP status before integration, avoid repeating successful browser work unless required by new CI.

- 2026-12-02 #881: start so615074435e171519d994f923a4da75f9d6b120c6 (#888 merge済み)。旧head84f2588 CSS46772211705/job143088371714 実ログでbuttonLinkState15/15・stress12/12、Static/Guard/Audit成功。WP46772211743/job143088372150 はnavigation/TOP失敗、native parts未到達。最新soを非force merge c6464cd、旧production/QA blobs保持。正式skill/session f6737ea2-cb39-4330-a3c9-a3f43e000b09 PC344:968/344:969 SP442:2842/442:2833 contextと実画像確認。実WPが出力したcore/buttonからブラウザ内だけで大/小×標準/outline×href有無8状態を複製、3engine×4幅でhover色/geometry/overflow/leave/focus/Tabを検査、後処理で削除。保存済みfixture/ACF/production CSSの今回追加変更なし。既存#885と同じ3 fixture gateを追加し先行失敗のjob statusは維持。構文PASS、実WP新CI未検証。保存されたhrefなしブロック/実ACF Pro/物理端末は別。#872 Course fixture owner整合が未解決、#664/owner/スケジュール不変。次READY: #881新CI・6 PNG確認、既存統合赤CIのowner整合後のみmerge。


- 2026-12-02 #881 latest-base integration: #897 CSS46854407467/job143367097460 actual logs show npm install start09:47:17Z → added116 packages in17m at10:04:29Z → probe10:04:38Z → CANCELLED10:06:41Z. Existing #881 owns CSS workflow changes; increase only this job budget20→35min (agent-selected bounded allowance), no dependency version/container/assertion/permission changes. WP workflow remains as previous #881; #880 owns separate WP45min proposal. Fresh official skill/session d6b474b5-89f0-4d36-8842-b8335e40bcef PC344:968/SP442:2842 context/images reconfirmed. Preserve original 8 paths and current so checklist; current CI/actual WP/physical device acceptance pending. No production change in this integration. Next READY #881 new CI and #880/#872 integrated gate; #664 empty ACF owner contract pending. PROJECT_ONLY.

- 2026-12-02 P01/P02 candidate (unaccepted): H2/H3/H4 following native paragraphs with has-background/has-text-color/font-size preset classes miss the heading-owned margin-top:0 selector. Fresh formal skill/session bfb7a41b-49e1-4e76-b6f0-081d21d4ced3 PC344:906/903/901 SP445:3209/3236,442:2766 context/images: preserve existing heading bottom gaps 32/40,24/30,20px. Extend the three existing selectors only; no font/color/assets or #892/#893 path changes. Isolated Chromium exact heading blob77da534→f2f151b, paragraph baseline b075f119 and #892 c059543a separately, representative WP flow margin/normalize/tokens (not full WP): each old408/744→new744/744, 4 widths × 2 scopes × 3 headings × (10 native variants × flow/grid/inline margin + 1 custom paragraph). Explicit inline margin/custom-only class unchanged, long wrapping, no overflow. Targeted new static assertion old fails/new passes. Actual WordPress/Gutenberg/official font/visual acceptance pending; no new asset or CMS. Next READY check scoped PR CI and actual runtime, #880 timeout/owner and #892/#893 integration. PROJECT_ONLY.

- 2026-12-02 #897 follow-up: head ce9bdb1 Guard/Audit/Static/CSS passed; Static46851239832/job143356199705 new heading assertion PASS, parts125/125; WP46851239715/job143356199769 failed existing navigation/TOP, native parts skipped. Dedicated `qa/seed-native-heading-support-qa.php` and `qa/native-heading-support-browser-qa.mjs` added (PHP lint, Node syntax; actual WP not executed). In an already prepared disposable JWSNJ runtime, from repo root: `cd runtime/wordpress; source scripts/runtime-env.sh; docker compose run --rm -e WP_ENVIRONMENT_TYPE=local -e JWSNJ_PARTS_QA_DISPOSABLE=1 cli eval-file /project/qa/seed-native-heading-support-qa.php; id="$(docker compose run --rm cli option get jwsnj_native_heading_support_qa_page_id)"; cd ../..; node projects/jwsnj/qa/native-heading-support-browser-qa.mjs "${WP_URL}/?page_id=${id}"` with CSS_QA_MODULE_ROOT pointing at existing Playwright installation. 24 saved pairs (3 headings × 8 variants), 288 planned actual browser cases, including explicit authored margin and long wrap. No shared workflow/fixture edits to avoid concurrent #880/#892/#893/#785 changes. Fresh design session 8b798c95-078b-43e8-8cf1-205dbe36774d, PC344:906/903/901 SP445:3209/3236,442:2766 context/images. No new production CSS changes or acceptance waiver. Next READY execute standalone on disposable runtime, review six images, integrate after owner alignment. PROJECT_ONLY.

- 2026-12-02 #897 latest 7fa7b59: Guard/Static/Audit/CSS PASS; WP46852912138/job143361957478 existing navigation:593:24 and TOP 1!=0 failed, standalone heading runner not invoked. Existing workflow now connects the dedicated fixture and 288-case runner after TOP and before artifact upload, gated on successful disposable setup and not cancelled, validates numeric page ID/fixture marker, leaves all original steps and failure semantics unchanged. Distinct insertion hunks from #880/#785/#892/#893/#887/#885/#881; no timeout duplication or new workflow. Figma session16aff7b2-e334-4a94-9b6e-90fb2727107d PC344:906/903/901 SP445:3209/3236,442:2766 context/images reconfirmed. Actual new runner execution, images and integrated gate still pending; 20-minute existing cap may prevent completion. Next READY inspect nativeHeadingSupport lines and six images; resolve demonstrated issues only. PROJECT_ONLY.

- 2026-12-02 #897 head `66f8e8fe8f2585efe8316dba57f8b0a67a8f0ae8` actual WP46854407459/job143367097774 dedicated nativeHeadingSupport 288/288 PASS, overall navigation/TOP FAIL, CSS cancelled. Fresh official skill/session3e0754c5-b988-447d-ae4e-e7b316b70623 PC344:906/903/901 SP445:3209/3236,442:2766 context/images: H2 40/32, H3 30/24, H4 20px. Add 767px boundary and 150/200% text stress at375/1380 to existing dedicated runner, 648 planned cases; assert measured root size and CSS-equivalent media boundary, scale heading-owned gap, preserve explicit authored 48px margin and require gap >= both margins. Preserve all original assertions, screenshots at baseline, fixture and workflow/production CSS unchanged. Local Chromium representative heading/paragraph selector and token excerpts with synthetic native class DOM, 5 widths and same scale matrix × 2 scopes × flow-root/flex × 24 pairs: 864/864 for both prior and current heading selectors (all synthetic paragraphs carried wp-block-paragraph; not a proof of old failure or full theme). New real CI pending; no change to running #903, #892/#893 branches, ACF/TOP/owners. Next READY: new #897 actual 648 cases and full gates, #903 combined/editor acceptance, #664 contract resolution; no waiver. PROJECT_ONLY.
- #897 自分の直前commit f2911f5 はGuardの整形混在検査でFAIL。既存commit/他ownerを維持し、直前commitだけを明示leaseでロジックと純整形の2commitに分離。検査・閾値の緩和なし。
