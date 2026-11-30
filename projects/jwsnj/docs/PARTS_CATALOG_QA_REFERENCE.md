# パーツ集 — Human提供の Gutenberg 確認サンプル（2026-11-27）

Human「パーツ集のサンプル？参考覚えてGIT入れといて これで確認できたらいいんだけど、、、」。

## 正本と用途
- [提供原文（839行）](../qa/fixtures/parts-catalog-owner-reference.html) は **QA参考資料**。WPコードエディター用のブロックコメントを保持。テーマ納品物ではない。原文は改変せず保管し、実際に投入するfixtureは現環境に適応した別物とする。
- JWSNJのデザイン正本は Figma K3SANPVHIEerfYBQtM4lXF PC 339:23 / SP 433:2015。提供例の40/20/10/15px・270px等をデザイン値として採用しない。
- 他案件では会社・Themeごとの既存ブロック、プラグイン、フィールド契約を照合し、テスト観点のみ再利用候補とする。サンプルCSS/画像/文言を本番へ流用しない。

## 確認マトリクス
| 対象 | ケース |
|---|---|
| 見出し・段落 | H1〜H6、見出し直後、太字/下線/コード、左中右揃え、長文、アンカー |
| Group/Columns | 背景あり/なし、2/3列、SP積み重ね有無、複合ブロック |
| Image/Media & Text | 左右回り込み/中央、caption、lightbox、リンク画像、左右配置、上中下揃え、SP積み重ね有無 |
| List | ul/ol/注釈、入れ子、2桁、リンク/強調、長文 |
| Link/Button | 標準/輪郭、左中右揃え、長文、内部/外部/PDF/添付、href未設定 |
| Flexible Table Block | ヘッダー、結合、等幅/可変、caption、縦配置、ストライプ、SP横スクロール |
| Gallery | 2/3列、奇数枚、caption有無、lightbox、Columnsとの比較 |
| Details | 通常/FAQ、長いsummary、画像/表の内包、開閉・keyboard・reduced motion |
| その他 | separator、引用、ページ内リンク、投稿出力、Large/Small Navigation（画像なし・長文・外部リンク）、タブ（長文・複合内容）、端末別表示 |

## 実際の WordPress 確認手順（#523 の実機 QA）
1. ローカル/使い捨てWPに検証専用固定ページを下書き作成。既存ページや公開コンテンツを上書きしない。
2. 原文を直接公開しない。現Themeの登録済みブロック、ACF field key、プラグインとバージョンを照合。旧投稿ID・画像ID・patternName・旧環境URL/パス・外部URL・イベントCPTを実環境の検証専用データへ置換。原文に含む空のmedia figure、重複段落、素のpは意図/ブロック妥当性を確認。画像は保存済み正規素材またはローカルQAダミー、外部画像への依存は避ける。新規ACF JSON、CPT、未承認プラグインを導入しない。未対応ブロックは個別に未検証記録。Cursor側の正式CMS接続を妨げない。
3. 適応済みHTMLをコードエディターに貼り付け、ビジュアルエディターに戻して無効/復旧ブロックがないか確認。保存→再編集で破損がないか、実際のフロント出力でも照合。必要なら既存QA seedに統合（再実行可能・明示的な開発限定・本番自動登録なし）。
4. PC/SP/中間幅・境界前後でFigmaと比較。長文の折り返し、余白、画像比率、表のoverflow、リンク状態、hover/focus/touch/keyboard、タブ/アコーディオン開閉、動きの軽減、レイアウト変動を確認。固定高さ・nowrap・本番ダミー禁止など現Authorityを維持。
5. 検証したSHA、WP/プラグイン版、画面幅、スクリーンショット、各ケースPASS/FAIL/DEFERREDを#523へ記録。静的HTMLの確認は実WPのPASSではない。

## 現状
原文保存とチェック観点の整理のみ。WPへの投入・ブロック登録/復旧・実際の描画・操作・Figma照合は未実施。#523/#524、ACF W9/#664、オリジナル534:1706の保留を解除しない。既存theme/スケジュール変更なし。

## 第1段階 — native Gutenberg 検証fixture（2026-11-27）

- 原文839行はそのまま維持。`qa/fixtures/parts-catalog-native.html` は現Themeの見出しH2–H4・段落・入れ子リスト・番号付きリスト・注釈・標準/長文ボタン・通常/長文/QA Detailsに絞った別fixture。外部画像、旧投稿ID、ACF、CPT、旧patternName、旧数値付きラベルは取り込まない。
- `qa/seed-native-parts-qa.php` はlocal・loopback・`JWSNJ_PARTS_QA_DISPOSABLE=1` の明示条件を要求。登録済みcore blockだけを許可し、既存の非fixtureページを上書きしない。使い捨てWPで保存・再読一致を確認する。実サイトの自動seedではない。
- 既存disposable WordPress CIで `qa/native-parts-browser-qa.mjs` を実行。3 engine × 320/375/768/1380px、見出し/本文の実測gap、ネイティブリスト、ボタン幅、Detailsの実際のPHP描画・キーボード・フォーカス・展開後の通常flow・閉状態復元・画像を確認する。Figma Details PC357:938/SP442:2908の新規session context/画像を確認済み。
- 設定時点では新CIの合否未確定。PHP parse/save一致はGutenbergビジュアル編集のvalidation/保存再編集を証明しない。外部フォント、実デバイス、Flexible Table Block、ギャラリー、ACF Navigation、タブ、端末別表示、全体視覚一致は別途#523。新規ACF・本番仮画像・未承認ページ・スケジュール変更なし。

## 第2段階 — 実エディター / Table / Gallery（2026-11-27）

- #771 merged `583e75b`。実Gutenberg core block 0 invalid、末尾段落のUI入力・保存・再編集・front反映PASS（Chromium、WP7.0.2）。案内modalを通常Closeで閉じる。再編集画像を確認したがeditor CSSの見た目はfrontと一致していないため別QA。Human原文839行は変更なし。
- #773でFlexible Table Block3.9.0の登録済みブロック・保存再読・4列固定/可変/縦並び・結合・長文・横スクロールhint/keyboard/resizeを実WP検証。既定セル余白のspecificity修正後12ケースPASS、ただし既存motion回帰がFAILしたため再実行中。#774で実core gallery 2/3列・奇数・3:2/長文caption・native lightbox・media-textを既存媒体の隔離コピーで検証中。各PRの最新CI/画像が完了するまでmergeしない。

## Navigation — 既存ACFブロックを正本として使う（2026-11-27）
Human提供839行の `acf/navigation-large` 2行・`acf/navigation-small` 3行のブロックコメントと現行ACF JSONを照合。repeater keyと全5 subfield keyは一致。画像ID・title・text・URL・target（checkbox「はい」）の既存契約を維持。旧添付IDと旧URLは使わない。

- `tests/parts-navigation-acf-reference.test.mjs` は原文から毎回データを抽出し、現行field keyと実PHP adapterを検証。PHP API stubであり実ACF Proではない。
- `qa/prepare-navigation-blocks-qa.php` は明示されたlocal loopback環境だけで、実登録済みACFブロック・field key・選択した2つのQA用添付IDを照合して、コードエディターへ貼れる適応済みブロックコメントをstdoutへ出す。DB更新なし。既存ローカル `/parts/`（post109、●●パーツ集●●）のコピーまたは別下書きで使用。既存ページを自動上書きしない。
- 実行例（CursorのローカルWP CLI、実際のQA画像IDを指定する）：`JWSNJ_PARTS_QA_DISPOSABLE=1 wp eval-file /path/to/project/qa/prepare-navigation-blocks-qa.php <QA画像ID1> <QA画像ID2>`。Dockerでは環境変数をコンテナへ渡す。出力はQA専用、実サイトへ登録しない。実ACF Proでの追加/編集/保存/再編集/表示、外部リンク・未設定URL・画像なし・長文をCUR-04で検証。TOPはパーツ合格後。

## 2026-11-27 Native tabs version gate / viewport visibility
- #785 head 89b506c, actual CI run45971303769/job140412133060 failed at disposable seed: `unexpected or unregistered tabs block: core/tabs`. WordPress official [Tabs block documentation](https://wordpress.org/documentation/article/tabs-block/) requires WP7.1+. Current WP7.0.2 runtime cannot establish this block family. Prior reading of a tabs view.js did not establish installed registration. Keep #785 open and unmerged; no automatic WordPress upgrade, Gutenberg plugin install, native block emulation or legacy ACF substitution. Confirm actual Cursor target version and authorized dependency choice before resuming.
- Fresh Figma official skill/session PC339:23/SP433:2015 indices and PC357:995/SP442:2771 high fidelity context/images: heading/body geometry confirmed; no separate viewport visibility visual target. This QA validates native CMS behavior, not visual parity.
- Native viewport metadata from exact four Human paragraphs added only to disposable fixture; original 839 lines unchanged. [WordPress 7.0 visibility dev note](https://make.wordpress.org/core/2026/03/15/block-visibility-in-wordpress-7-0/). Verify actual rendered native classes/display/zero geometry after resize (375/480/481/767/768/782/783/1380) in three engines; editor metadata save/reopen. Core 480/782 boundaries are separate from Theme 768. Existing theme and workflow unchanged. CI and screenshots pending, no runtime or visual PASS claimed.
- Cursor next: verify native tabs availability in actual target, viewport visibility editing, actual ACF Pro navigation and editor canvas parity. No TOP, #664, held page 534:1706, new schema, owner, schedule or production data changes.
- #787 diagnostic run46012005630/job140549610124 confirms real viewport481, native media matches tablet, no native visibility style element, and only Theme CSSOM rules 768/1024px. Source owner `theme/css/blocks/wp-block-hidden-style.css` is imported by front and editor styles. Align only its three media queries to installed WP7.0.2 Core 480/782px; do not alter Theme layout or global-style suppression. New QA also tests 1023/1024, three engines × ten widths, including the former breakpoints. WordPress 7.1 configurable viewport migration is a separate version gate. No production metadata/schema changes; runtime CI and screenshot verification pending.


## 2026-11-27 区切り線・リンクの実WP確認
- #793 merge 6ad4aa5f、CI3/3・実WP separator12/12（320/375/768/1380px、3engine）、Gutenberg core/separator登録・invalid0・保存再編集・front PASS。artifact15207771083 PC/SP6 PNG確認。実測はPC65/SP81px、直前見出しgap40/32、後段落24、公式花SVG decode成功。fixtureのPC幅はFigma960pxと異なるので厳密視覚受入は別。
- #794 は添付リンクの明示target/既存rel/path拡張子を維持する修正とQA。既存参照の旧URLは使用せず隔離fixtureの未遷移リンクを検証する。CI未確認。WP7.0.2標準タブ未登録の#785は承認されたバージョン/依存変更まで保留。既存本番データと原文は変更しない。


## 2026-11-28 添付リンクの合格・実エディター意匠の差分
- #794 head325af07f CI3/3、実WP run46033426367/job140622715384 checkout f716b00 (so8f9f19f1とのmerge ref)、属性8/8、inline12/12、Details motion36/36、Gutenberg invalid0/save/reopen/front PASS、artifact15216055810 PC/SP6 PNG確認。merge756954c00669908db1d1dfc6e4ce8a8b96800e2a。通常closeと反転を分けた試験で合格、以前のWebKit早期collapseの原因断定・物理端末保証はしない。
- 同artifact native-parts-editor-reopened.png はH2/H3/H4・ボタン・本文リンクがフロント意匠と大きく異なる（見出し16px程度の視覚・H3背景なし・本文serif風、実測前の目視）。実editorの保存機能とCSS parityを区別。新規session公式Figma PC357:995/998/1001、SP442:2771/2768/2765 context/画像、PC H2/H3/H4 30/24/18、SP24/22/18、H2 3px stroke、H3 mint、H4公式花。既存editor PHP/CSSを照合し、実canvasでroot/scope/heading token、CSSOMのrule/読み込み、actual viewport・heading computed・PCと狭いshellのPNG、front375/1380を記録する検証追加。診断結果のMISMATCHは合格を意味しない。Foundation変数や読込ownerは原因確定まで編集しない。#799 CIの旧transition期待値FAILは6c2a274bで契約更新し再CI待ち。#523/#524/#785/#664/held 534:1706/ACF/owner/schedule維持。


## 2026-11-28 実Gutenberg変数欠落の再現と修正候補

- 2026-11-28 continuation: start so756954c; official Figma skill/new session PC344:1027/SP442:2880 and headings PC357:995/998/1001 SP442:2771/2768/2765 high-fidelity context/images. #799 head25b52a1 CI4/4, CSS run46036534260/job140633244285 inlineLinkMotion15/15, artifact15219435028 six PC/SP PNG reviewed, merge6ef26723. #800 head60b9338 CI3/3, actual WP run46036457810/job140632986806 Details36/36 and invalid0/save/reopen/front PASS; actual editor mismatch3 headings at both shell widths (iframe1100/744), root/scope/all six heading tokens empty, H2/H3/H4 16px, Times New Roman, H2 border0, H3 transparent, H4 blossom URL present but padding0. CSSOM contains individual block sheets but no variables.css; front375/1380 has variables.css and expected sizes/colors. Artifact15219405231 four heading screenshots reviewed; merge c8ceca95 of evidence collection, NOT editor visual acceptance. WordPress official https://developer.wordpress.org/block-editor/how-to-guides/enqueueing-assets-in-the-editor/ documents enqueue_block_assets for content iframe and selector-based compatibility filtering for enqueue_block_editor_assets. Candidate minimal repair moves existing editor CSS entry to enqueue_block_assets guarded is_admin(), preserving split import order/cache version/variables owner; promotes previously diagnostic heading mismatches to strict regression, verifies no editor-content.css on front. No Foundation values/assets edits, no schema/owner/schedule/TOP changes. Exact Google font/FA render and actual ACF/other block editor parity still separate; current external requests are blocked in editor QA. Latest CI/PNG required; next READY query/fragment icon classification after independent loader change, #785 WP7.1+ gate and #523/#524 remain open, #664/534:1706 held.


## 2026-11-28 編集キャンバス変数復旧・見出し幅の残差

- 2026-11-28 continuation: start so c8ceca95. Fresh official Figma skill/new session PC357:995/998/1001 SP442:2771/2768/2765 plus PC344:1027/SP442:2880 context/images. #801 c0f9d347 CI3/3, actual WP run46039047156/job140641751612 tested merge fa28df1c, editor iframe1100/744 six tokens restored, heading metrics mismatch0/0, Details36/36, invalid0/save/reopen/front PASS, artifact15219945092 four PC/narrow/front PNG reviewed. Merge1671c7dd57af90df8c4850e84b6bac2a6923eb6d. Actual fonts external requests blocked, all-block parity/physical device not proven. Remaining actual editor PC H2/H4 width840 vs H3 width1084 (all728 at iframe744); Figma same width. H3 shared max-width:100% likely overrides Gutenberg native content max width. Candidate scope existing max-width to front only; actual canvas strict sibling width/left alignment and front regression at 375/1380, no new pixel width, no Foundation edits. #802 initial45c6871 run46039157095/job140642138250 failed after one resize PASS, Chromium375 root32 H2 range fits=false while scrollWidth/clientWidth320, scrollHeight/clientHeight781; extent/root cause unknown. 7f1fdced retains exact offending rect/delta/style and element PNG before assertion, same thresholds/no skip, CI pending. No blind CSS changes to address unknown glyph/range issue. #785 WP7.1+ gate, #664/#523/#524/534:1706, owner/ACF/TOP/schedule unchanged. Next READY #802 exact trace/PNG then appropriate correction, editor H3 strict actual QA, file query/fragment classification after these owner paths settle.


## 2026-11-28 見出し幅合格・編集iframeフォントの残課題

- 2026-11-28 continuation: start so1671c7dd. Fresh official Figma skill/session PC357:995/998/1001 SP442:2771/2768/2765, inline PC344:1027/SP442:2880, buttons PC344:968/SP442:2842 context/images. #803 head8724bcf CI5/5 actual WP run46044367092/job140659789542 tested merge ca910e32; iframe1100 H2/H3/H4 now all840px left130, narrow744 all728 left8; mismatch0/0, Details36/36, invalid0/save/reopen/front PASS, artifact15221901700 four heading PNG reviewed. Merge8a1468e5a0f9b781d10f9502966183e3b6f46a6d. #802 7f1fdced run46044297362/job140659557820 trace: Chromium375 root32 H2 first range top exceeds box by2px, range70px vs CSS line67.2, scroll/client exact, overflow visible; artifact15221138624 failure PNG shows intact long text and stroke. c7687152 derives vertical half-leading allowance only when overflow visible, retains horizontal/scroll/font/height/focus conditions. This changes measurement semantics (range font rect not ink), not production CSS; CI pending, actual browser zoom still untested. #803 actual editor CSSOM shows no all.min.css or Google stylesheet despite frontend/admin declarations. WP official _wp_get_iframed_editor_assets creates separate queue and enqueue_block_assets re-enqueues content: https://developer.wordpress.org/reference/functions/_wp_get_iframed_editor_assets/ . Candidate shared existing Google/FA enqueue helper plus dependencies inside existing editor hook; no Foundation values or new fonts/assets. Actual document FontFaceSet.load must return loaded Regular face, button arrow pseudo correct; Google declaration only (network blocked), both front/editor screenshots and strict heading regressions. CI pending. #785 version gate/#664/#523/#524/534:1706, ACF/TOP/owner/schedule unchanged. Next READY latest #802 and font PR CI/PNG; query/fragment file icon classification still separate.


## 2026-11-30 — native editor list acceptance / transition to approved TOP integration
- #832 head038211b CI3/3, actual WP46267029432/job141359176970 checkoutdeb5604. Editor list layout PASS at shell1380/1024 (canvas1100/744, block840/728); list/nested/ordered/annotation gaps16/8/15/10, nested upper12, adjacent annotation20/20, overflow0, start10 and filled/outlined marker correct. Artifact15312369788 six editor PNG inspected. Existing native parts/gallery/table persistence PASS invalid0. Merge83d2a03d152397711ce54693aa358458ea4c6832. Official Figma skill/session c004c44e-098b-4824-ab4d-9ee216a9e12b, PC357:1004/344:947/344:937 and SP442:2816/442:2806/442:2796 high-fidelity context/images. No production edits; narrow editor is not actual mobile, external fonts blocked, school device/live CMS acceptance remains open.
- Human transition approval #523 comment7236856796: do not turn minor remaining parts combinations into an indefinite TOP gate. Existing approved fixed TOP catchphrase PC220:7/SP279:2144 and applicants PC158:2645/SP279:2443 context/images rechecked; their isolated acceptance #827 already exists. Extend existing actual WP TOP News runner with real front-page callsite/asset decoding/responsive typography/photo/shadow/row geometry/no destination/overflow/adjacent News checks at five widths x three engines, PC/SP component and composed page screenshots. No duplicate workflow, new fixture data, production code or ACF changes. This does not test missing MV/CTA/Course/banner/ACF cards or clear #523/#524; official fonts and physical devices still separate. Latest CI and image review pending; correct measured independent defects only. #664/#785/534:1706/owners/schedule unchanged.


## 2026-11-30 — actual TOP acceptance / Applicants crop correction
- Start so83d2a03. Official design-to-code skill and fresh session8ef73e61-ad3a-494d-8c16-37b10b938a28, PC220:7/158:2645 SP279:2144/279:2443 high-fidelity context and images. #833 head ed71c0d CI3/3, actual WP46333914093/job141569749499 checkoutc83a90c: fixed TOP15/15, News15/15, Instagram15/15. Artifact15339866150 all18 component/composed images inspected; captures hide header. Merged469d5f99b4a219cd2f6de795f316ac56c115e6b3 for regression coverage, not full visual parity. Applicants original crop was centered, visibly shifted right relative to Figma.
- Read-only Figma property inspection via official figma-use skill: PC161:3368 (400×500), SP279:2522 (293.023×366.279), same image hash a7556fe3679ddb50653116b529637f3d5c2e7776, original1448×1086, same axis-aligned CROP [[0.599999964,0,0.048874028],[0,1,0]], no rotation. Existing bundled WebP has matching natural dimensions and subject; not claiming byte-identical conversion. For 4:5 slot, cover shows 60% source width and full height; horizontal CSS position=0.048874028/(1-0.6)=12.2185%. Change only Applicants photo object-position, no asset rewrite/markup/box geometry change. Actual WP existing runner asserts effective normalized crop at all 15 cases; previous layout/News/Instagram checks retained. Latest CI/images pending. Next READY compare corrected crop, then remaining approved TOP real composition; missing MV/CTA/Course/banner/CMS, exact fonts and physical devices remain open. #664/#785/#523/#524/534:1706/owners/schedule unchanged.


## 2026-11-30 — Applicants crop acceptance / About cards actual TOP fixture
- Start469d5f9, formal Figma skill/fresh session1e4a3b0f-0c25-4256-9698-1febc797ba65, PC158:2645/SP279:2443 images/context. #834 0767058 CI4/4; actual WP46335498018/job141574791640 checkoutffe0b07 crop15/15 and fixed15/15, Instagram15/15, prior News checks retained, no error. Normalized width .599984–.600023, x .048871–.048876. Artifact15340315934 six corrected actual WP images and CSS15339404301 six isolated images reviewed. Subject crop matches; exact fonts/color and physical devices remain open. Merged82d2530a018e569878581f21a664483fe2d6b0a3.
- Human transition #523 comment7236856796: existing About cards PC220:57/SP279:2241 fresh context/images verified, isolated checks already accepted. Add opt-in QA-only route in existing disposable MU helper, guarded by local loopback, exact fixture front-page ID/marker and explicit query, no ACF/DB/theme changes. Reuse /project/tests/fixtures/top-about.php and real template via existing WP template hook; normal URL remains no cards. Actual TOP runner checks 5 widths x3 engines, source crop matrices and assets, map, overlap and adjacent section, native home.js keyboard/Tab/pointer and pressed state, PC/SP section/composed captures; existing tests retained. Not a production integration or formal CMS connection. #664/#785 paths checked non-overlapping. CI/visual acceptance pending; next READY verify/fix demonstrated differences, then MV/Notice composition subject to owner and asset gates. #523/#524/534:1706/owner/schedule unchanged.


## 2026-11-30 — About actual TOP acceptance / composed capture readiness
- Start so82d2530. Formal design-to-code skill/fresh session ae142de8-8435-4332-acfe-acf9962d5c8f, About PC220:57/SP279:2241, Applicants PC158:2645/SP279:2443, Instagram PC114:581/SP279:2562 fresh high-fidelity context/images. #835 head4f14e11 CI3/3, actual WP46336598296/job141578253231 checkout2fc94ad: About15/15, fixed15/15, no error marker. Artifact15340127927 six About section and six composed images reviewed; card crop, layout and operation accepted; ordinary URL no dummy. Merge eaf0a91ad43a1e17ff53352e00b435ef76104565. Existing MU local environment/loopback home URL + explicit query/fixture ID/marker verified. Exact fonts, brightness, shared background, CMS, physical devices still unaccepted.
- Composed captures showed absent offscreen lazy siblings (Firefox PC Instagram illustration and SP Applicants photo). Existing per-section decode/asset assertions pass on original navigation, so do not classify this as production asset failure. Add a capture-only helper to decode rendered TOP images on each document before full-page screenshot, preserve hidden PC/SP exclusion, assert actual Applicants/Instagram sources, log per-image before/after and timeout failures; 3 engines x2 widths x2 capture variants. Does not test production lazy timing or make missing CMS sections appear; no production PHP/CSS/JS, fixture, workflow, URL or ACF changes. #664/#785 paths checked, MV prior write refusal and CTA source constraint unchanged. Latest CI and images pending; next READY accept corrected capture or fix measured failure, then approved remaining TOP only with owner/asset prerequisites. #523/#524/534:1706/schedule unchanged.
