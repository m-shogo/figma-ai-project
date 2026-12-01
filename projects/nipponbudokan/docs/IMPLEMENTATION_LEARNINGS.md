# Budokan Implementation Learnings

更新: 2026-12-01

このファイルは、完成形の仕様ではなく **失敗・手戻り・レビュー指摘から得た再発防止知識** を残す。
`CURRENT_AUTHORITY.md` / `THEME_RULES.md` が正本仕様、ここは判断理由と学習ログ。

## 学習の残し方

各学びは次の順で扱う。

1. 何が起きたか
2. なぜ起きたか
3. 次回の判断ルール
4. どこまで一般化できるか

案件固有の内容はここに残し、複数案件で再現したものだけ Frontend Standard / Figma-to-Web Learning 側へ昇格する。

---

## 2026-09-15 刊行物は CPT archive と公開一覧が別物

**起きたこと**

CPT に `has_archive` があるので「一覧 = archive.php、詳細 = single」と短絡した。現行 Theme は固定ページが CPT を query し、ネイティブ `/budo-book/` はナビ非使用の二重 URL。DIRECTORY_MAP も最新号・バック・単行本を page path に置いている。

**原因**

データ層（CPT）と公開 IA（マップ path）を同じ「一覧 URL」として扱った。現行は最新号レイアウト、バック（最新 skip）、単行本の tax 1ページ、書写書道 PDF 行が、どれも標準 archive ループではない。

**次回ルール**

- 刊行物着手前に `PUBLICATIONS_CPT_ARCHITECTURE.md` を読む。
- お知らせ `/news/` だけ archive。刊行物一覧は DIRECTORY_MAP の page + query。
- 現行 `budokan` からクラスを移植しない。query 契約と既存 ACF 名だけ継承する。

**一般化候補**

`has_archive` があることと、公開メニューの一覧 URL が一致するとは限らない。既存 Theme の page template query を先に読む。

---

## 2026-08-28 News 全体再監査

### 1. TOPだけを先に完成扱いしない

**起きたこと**

TOP Newsを先に独立実装した後で、通常のお知らせ一覧にもほぼ同じ記事・カテゴリ構造があることを再確認した。

**原因**

「今見ているセクション」を局所的な実装単位として捉え、Figmaファイル全体で同じUI familyがどこに存在するかを先に調べ切らなかった。

**次回ルール**

- 新しいセクションに着手する前に、Figma内で同じ名称・同じ記事カード・同じナビ・同じCTAを検索する。
- `通常ページ / archive / TOP / sidebar / card` のどれが情報構造のマスターかを先に決める。
- TOPは原則として「特別な別実装」ではなく、共通部品の派生候補として疑う。
- 見た目が違っても、データ構造・意味・リンク先が同じなら markup/data contract の共有を優先する。

**一般化候補**

Reuse-Before-Build / Component Family Discovery として他案件にも昇格候補。

### 2. 共通化はCSSの見た目ではなく、情報構造から行う

**起きたこと**

TOPには表示用カテゴリ6個、ArchiveにはWordPress categoryという別経路があり、放置するとカテゴリ定義が二重化する状態だった。

**原因**

最初の実装で「見た目を合わせること」を優先し、データソースとnavigation contractまで共通部品として設計していなかった。

**次回ルール**

- 記事1件は shared item component を先に作る。
- category/tab navigationも shared markup を使い、TOP/Archiveの差は `context` とCSSで表現する。
- hard-coded labelsはFigma照合用fallbackに限定し、本番WordPress taxonomyと混同しない。
- taxonomy運用が未確定なら勝手にJS filterなど新しい契約を作らない。

### 3. Mobile-firstは「SPもある」ではなく、CSS cascadeまでSP正本にする

**起きたこと**

SPで正しい罫線・カテゴリ表現が、PC側へ不要に残るケースがあった。PCのNews八角、active/inactive bullet、記事先頭罫線なども個別修正が必要になった。

**原因**

SP→PCの見た目差分を確認していても、cascade上でどのSP ruleがPCへ継承されるかの監査が不足していた。

**次回ルール**

- base rule = SP。
- PCは `@media screen and (min-width: 768px)` の追加・明示的解除だけにする。
- SPの `border / display / pseudo-element / nth-child / positioning` は、PCへ漏れる前提で全て確認する。
- PC確認時は「追加するCSS」だけでなく「SPから残ってはいけないCSS」をチェックする。

### 4. Figma差分をCSSで無理に補正する前に、グローバル環境を確認する

**起きたこと**

Linux Chromiumの `scrollbar-gutter: stable` により15pxが予約され、375/1380の比較値がずれた。

**原因**

コンポーネント固有差分に見えたが、実際は既存global CSSとブラウザ環境由来だった。

**次回ルール**

- width差が一定値で全体に出る場合は、component CSSを触る前に `body/html/scrollbar/min-width/global_inner` を確認する。
- QA環境由来の補正を本番component CSSへ入れない。
- CI上のauthored viewportとouter viewportを分けて記録する。

### 5. Visual QAはフォント名ではなく、実測された文字幅まで見る

**起きたこと**

日付数字が日本語sansではFigmaより広く見え、Themeの英数字用Roboto 12pxへ寄せることで整った。

**原因**

font-sizeだけ合わせれば近づくと見ていたが、数字のglyph metrics差が大きかった。

**次回ルール**

- 文字位置のズレはpaddingだけで直さず、font family / weight / letter-spacing / glyph widthを確認する。
- Figmaフォントを無理に追加せず、Theme既存tokenで最も近いものを先に探す。
- Typography差を座標のmagic numberで隠さない。

### 6. QA selectorは位置ではなく意味で選ぶ

**起きたこと**

WordPressのdefault categoryやfixture順序が入ると、`nth-child` / 「最初のカテゴリ」のような位置依存QAは誤判定し得る。

**原因**

fixtureが常に同じ順で並ぶという暗黙前提を持った。

**次回ルール**

- category確認は表示名/slug/semantic classで選ぶ。
- WordPress default data（Hello world / Uncategorized等）はfixture作成時に明示的に処理する。
- QAはDOM順序を仕様にしない限り `nth-child` を契約にしない。

### 7. Runtime QAの失敗は「製品バグ」と「テストハーネスバグ」を分離する

**起きたこと**

一時QA workflowでshell quote errorやroute/locator timeoutが発生したが、Themeの表示ロジック自体とは別問題だった。

**原因**

実装検証とfixture/route/selector構築を同時に変更したため、failure sourceが混ざった。

**次回ルール**

- PHP lint → runtime起動 → fixture投入 → route HTTP確認 → selector存在確認 → screenshot/metric assertion の順で段階化する。
- screenshot timeoutだけでVisual implementationを壊れていると判断しない。
- workflow失敗時は最初に「実装 / fixture / route / selector / CI環境」のどこかを分類する。

### 8. 一時QA資産は証拠を取ったら最終diffから外す

**起きたこと**

Runtime証拠取得用のtemporary workflowがPR差分に入り得る。

**次回ルール**

- temp workflowは検証専用。
- merge前に削除し、最終PR diffを再確認する。
- 実装ファイルと永続的な標準だけを残す。

### 9. 親コンポーネントの寸法PASSだけではVisual QA完了ではない

**起きたこと**

Archive全体の幅、記事数、pagerの存在、HTTP、overflowがすべてPASSした後に、FigmaのSP pager子node `560:4260` を再取得したところ、実装がPC風のunderline page numbers / 赤八角矢印のままで、SP正本の「円形page numbers + 薄灰色の丸矢印」と異なることを発見した。

**原因**

Archive親frameのdesign contextとruntime geometryを確認したことで安心し、見た目が独立して切り替わる子componentのvariantを個別に取得・比較していなかった。テストもpagerの存在数しか見ていなかった。

**次回ルール**

- 親frameを取得したら、`pager / tabs / card / CTA / slider control / modal control` など独立したvariantを持つ子componentを洗い出す。
- SP/PCで形が変わる子componentは、親のscreenshotだけでなく子nodeのdesign contextを取得する。
- Runtime QAは「存在する」だけでなく、重要な子componentの `size / shape / background / border / state` まで最小限assertする。
- geometry PASSをVisual PASSと呼ばない。最後に必ず実captureとFigma子nodeを目視比較する。

**一般化候補**

Section Visual QA / Progressive Disclosure の実務ルールとして、他セクションでも再現すればFrontend Learningへ昇格候補。

### 10. variantが大きく違うときはspecificity戦争をしない

**起きたこと**

News pagerをSP/PC向けに作り直した後も、後から読み込まれるgeneric `module_pager-01` のnested `:not(...)` selectorがcurrent state、prev/next width、icon content/colorを部分的に上書きした。最初はNews側selectorを強くしてcurrent stateだけ直したが、実captureではSPの「前のページ」が縦に潰れ、PC矢印も黒いchevronへ戻っていた。

**原因**

見た目が根本的に別variantなのに、generic baselineを受けたまま個別propertyごとに上書きしようとした。

**次回ルール**

- variantの構造・shape・stateが大きく違う場合、まず「generic baselineを本当に継承すべきか」を判断する。
- 継承不要ならmodifier/variant classでdefault selector対象から明示的に外し、variant側にvisual contractを集約する。
- specificityを上げ続ける、import順だけで直す、`!important`を足す、の順で対処しない。
- 修正後はcomputed styleだけでなく実captureで文字折返し・icon glyph・stateを確認する。

**一般化候補**

CSS Cascade / Component Variant IsolationとしてFrontend Standard候補。別componentでも再現してから昇格する。

### 11. archive条件は画面種別より先にデータ種別を絞る

**起きたこと**

News masterへ通常投稿archiveを寄せる際、`is_date()` をOR条件で直接足すと、custom post typeの日付archiveまでNews layoutへ入る可能性があることを最終diff監査で発見した。

**原因**

`category / tag / date` という画面条件を先に足し、現在のpost typeとの積条件を十分に考えなかった。

**次回ルール**

- archive分岐はまず `post_type / taxonomy` というデータ種別を確定し、その内側でdate/category等のview条件を見る。
- WordPress conditional tagsをORで増やす前に、別post typeでもtrueになり得るか確認する。
- 0件archiveでは `get_post_type()` がfalseになり得るため、Theme既存のfallback helperも含めて確認する。

---

## 2026-09-11 Overlay / hover Human FB

詳細: `learning-notes/2026-09-11-overlay-drawer-human-fb.md`。案件正本: `CURRENT_AUTHORITY.md`。次案件の自動判断: `docs/frontend-quick-contract.md` 節4。

**起きたこと**

PC メニュー暗幕をパネル外形に合わせて欠ける、ヘッダーを `visibility: hidden`、パネルを header-height 分下げる、open で sticky を外す、閉じ開始で open class を外す、hover で枠や 100% 幅の箱が出る、という直しを繰り返した。

**原因**

閉じ Header の DOM 都合（sticky stacking、ハンバーガーが ×、パネルがヘッダー子孫）を、開いた Figma より先に最適化した。

**次回ルール**

- 暗幕は全面。パネルはその上。ヘッダーは消さず覆う
- sticky を relative にしない。閉じは開いた形のまま transform。duration は揃える
- hover は rest 枠・文字幅ヒット・disabled に箱を出さない・clip で stroke を食べない

**一般化候補**

PATTERN_LEVEL CANDIDATE。888px 等の数値は持っていかない。

## 2026-09-11 Local Nav ACF / octagon / row gap

詳細: `learning-notes/2026-09-11-local-nav-acf-hover-spacing.md`。

**起きたこと**

Local Nav を ACF 選択メニューで出したあと、(1) nowrap で1行固定、(2) 見出し八角 hover を clip+inset にして枠消失（再発）、(3) 親 `height: 34px` が次行 gap を約13px まで潰した。

**原因**

screenshot lock と、既に Theme 内で SVG chip 解決済みの family を見なかったこと。完了前に実測しなかった。

**次回ルール**

- nowrap しない。八角 invert は SVG chip。親の固定 height で padding/border をクリップしない
- メニューは2階層（見出し + 子）。ACF `page_local_nav` + 名前 `ローカル：`。位置割当4本は選択肢に出さない
- 完了前に対象行の上下 gap を測り、見出しを hover して枠が残るか見る

**一般化候補**

CANDIDATE evidence: `research/frontend-learning-evidence-local-nav-octagon-nowrap-2026-09-11.yaml`

## 2026-09-15 イベント一覧のリズムを News archive の gap に任せない

**起きたこと**

行事予定 PC（1619:9554）は `64`（月ナビ / 見出し塊 / カード行 / pager）の中に、見出し行とタブだけ `40` がある。`.news_archive` の一列 gap にタブを載せると見出し→タブが 64 になり、カード最終行の罫線も News 一覧の「末尾行は消す」に引きずられた。

**原因**

同じタブ部品（`news_tabs_archive`）と pager を再利用したあと、親の余白契約まで News のままにした。Event SP 専用 frame が無いので News SP の3列罫線タブも黙って継承していた。

**次回ルール**

- イベント一覧の見出し＋タブは内側 40 の塊。カード行は Figma どおり最終行も下罫線。
- SP は1カラム＋PC pill タブの折返し。`SP_archive` のニュース3列は流用しない。
- 募集チップ・日付 `～`・「開催日：」プレフィックスは出さない。

**一般化候補**

共有部品を流用しても、親の rhythm / SP グリッドは面の Figma owner を先に取る。

---

## 今後の実装前チェック

新セクション開始前に最低限これを確認する。

- Figma SP nodeを先に取得したか
- 同じcomponent familyが他ページ/TOP/archiveにないか検索したか
- 親frame内でSP/PC variantが変わる子componentを洗い出したか
- 既存Themeに再利用できるPHP/CSS/moduleがないか確認したか
- データのマスターはどこか決めたか
- SP base → SP Runtime QA → PC extension → PC Runtime QAの順になっているか
- 固定width/height/absoluteを使う前にflow/flex/gridで成立しない理由を説明できるか
- Visual差がcomponent由来かglobal/browser/font由来か切り分けたか
- QA selectorがDOM位置依存になっていないか
- 重要な子componentを存在確認だけでPASSにしていないか
- variantがgeneric CSSを本当に継承すべきか確認したか
- archive分岐で別post typeを巻き込んでいないか
- 一時fixture/workflowを最終diffに残していないか
- 開いた Figma の暗幕は全面か、パネル外形に合わせて欠けるデザインか
- overlay 開で sticky header を relative にしていないか、閉じで open layout を崩していないか
- hover 当たりが文字幅か、disabled に enabled 箱が出ていないか
- 八角 invert を clip+inset にして枠を消していないか（SVG chip か）
- 行親の固定 height が次行 gap を食っていないか、nowrap で1行固定していないか
- Local Nav なら ACF `page_local_nav` / `ローカル：` 接頭辞 / 2階層 / SP 非表示を守っているか

## 昇格ルール

このファイルの学びをすぐ全案件の絶対ルールにはしない。

- 1案件固有: このファイルに保持
- 複数セクションで再現: `THEME_RULES.md` 候補
- 複数案件で再現: Frontend Standard / Figma-to-Web Learningへ昇格

これにより、反省を増やすだけのgovernanceではなく、**再発したものほど上位の知識へ昇格する**運用にする。


## 2026-09-26 TOP差分改修は既存ベースを再実装せず、変わったvisual propertyだけ直す

**起きたこと**

TOP Main Visual は既存実装がほぼ成立していたが、新Figmaとの比較で SP の画像cropとgradient、PCのoverlay表現だけが旧値のまま残っていた。全面監査やDOM再設計を続けると、差分改修なのに新規実装相当の時間が掛かる。

**今回の確認結果**

- visual authority: Figma file `d1pD6gL2Sqal8Cf6h9WLp6`
- SP MV `1455:5811`: image は `object-bottom`、gradient は `36.443deg / 23.906% → 48.72%`
- PC FV `1603:7662`: hero crop は center、旧全面gradientではなく lead 背後に `#333 / blur(20px) / 612×44` の局所shadow layer
- title / lead の既存WordPress/ACF ownershipは維持し、画像自体の差替えは不要だった

**次回ルール**

- TOPは新規構築ではなく差分改修として扱う。既存で一致しているDOM・ACF/CPT・Swiper・画像・responsiveは掘り直さない。
- 画像が同じなら asset replacement をしない。crop差なら `object-position`、gradient差ならgradient、copy差ならcopy ownerだけ直す。
- 1セクションで最初に visual diff を property 単位（image / crop / gradient / copy / spacing / typography / responsive）に分け、差分が無い項目は即PASSする。
- Figmaの短命asset URLはvisual確認専用。本番Themeへ残さない。

**再発防止**

同一セクションで「owner確認だけ」を繰り返さない。2run続けて閉じられなければ、3run目は別routeへ切り替え、最低でも実diff・QA evidence・blocker root cause・次回即write可能差分のいずれかを残す。


## 2026-09-26 TOP大会・イベントは旧Calendar ownerを延命せず既存event CPTを新レイアウトへ投影する

**起きたこと**

既存TOPには FullCalendar 用markup/CSSが残っていたが、新Figma PC `1603:7488` / SP `2674:12919` ではカレンダーUI自体が廃止され、「注目の主催事業」4件と「近日開催の行事予定」リストへ変更されていた。

**今回の判断**

- データモデルは作り直さず、既存 `event` CPT / `event_cat` / `event_status` / `event_date` / `event_time` / `event_host` を継続利用する。
- 注目枠は既存TOPの4件取得を維持し、見た目とstatus/category投影だけ新Figmaへ合わせる。
- 近日開催は既存 `event_date` を使い、当日以降を日付昇順で最大5件取得する。空値は表示しない。
- Figma上のダミー電話番号・URLはハードコードしない。外部URLは既存 `post_type=url` / `postType_url` ownerがある場合だけ表示する。
- TOP専用の旧Calendar markup/CSSとイベント内SNSは新Figma section外なので残さない。SNSは別sectionとして扱う。

**再発防止**

既存コードに大きな機能ownerが残っていても、「以前存在したから維持」では判断しない。新FigmaとHuman overrideで廃止が確認できたTOP専用UIは、共有データownerを守ったまま表示層だけ差し替える。


## 2026-09-26 TOP Eventsのgeometry異常はCSS値を動かす前に構文境界を確認する

**起きたこと**

SP Runtime/Visual QAでカードのcolumn gapが `-327px` になった。Figma正本は2列・17px gapであり、通常のspacing誤差では説明できない値だった。

**根本原因**

`top_events.css` の `.te_upcoming_icon` と `.te_cards` の境界が編集時に連結・重複し、`.te_cards` のgrid宣言が有効なselector blockから外れていた。そのためカードが2列gridにならず、座標差を測るQAが負値を返した。

**今回の修正**

- DOM / event CPT / ACF / asset / shared CSSは変更しない。
- 破損したselector境界だけを復元し、既定のSP `repeat(2, minmax(0, 1fr)) / 17px / 32px` を戻した。
- geometry assertion自体は弱めず、実座標による検知を維持した。

**次回ルール**

- gap / width / positionの実測値が負値、0、親幅相当など通常の微差を超える場合、magic numberを調整する前にCSSのselector境界・brace・重複挿入・computed displayを確認する。
- 大きな置換diffの後は対象selectorの前後を再読し、隣接blockが連結されていないことを確認する。
- Visual QAが異常値を出した場合、QAを緩めるより先に「layout modeが成立しているか」を確認する。


## 2026-09-26 Computed CSSのQAは値変更前に正規化helperを検証する

TOP Events SPの背景色QAが `rgb(242, 242, 242)` を表示しながら失敗した。実装値はFigma想定の `#f2f2f2` と一致しており、原因はQA側の空白除去regexが `/\\\\s+/g` となっていたことだった。

再発防止として、assertionのエラーメッセージに期待値と同等のcomputed valueが出ている場合は、CSSを変更する前にnormalizer・単位変換・文字列比較を確認する。Visual QAを通すために正しい実装値を歪めない。


## 2026-09-27 TOP Partner は旧SP装飾を現行Figmaへ持ち越さない

**起きたこと**

TOP Partner の既存SP CSSには薄灰色面と左上mask画像が残っていたが、現行Figma正本 `d1pD6gL2Sqal8Cf6h9WLp6` の SP `1363:9405` は白地＋`#e7e7e7` 下罫線で、mask/background asset は存在しない。PC `1603:7187` は従来どおり赤い下罫線。

**次回ルール**

- 旧Figma由来とコメントされた装飾でも、現行nodeに存在しなければ維持理由にしない。
- sectionのDOM、12件grid、logo、typography、CTAが一致している場合は再実装せず、surface/background/borderだけを最小差分で直す。
- PC/SPでsurface contractが異なる場合、SP baseを現行SPに合わせ、PC media queryでPC固有borderだけを上書きする。


## 2026-09-27 TOP差分QAは「期待値を実測へ寄せる」前にFigma座標を再確認する

**起きたこと**

TOP AboutのPC browser QAで、Figma由来のカード先頭Y=235に対してruntimeがY=305となり失敗した。直前にsection高やblurを更新していたため、QA期待値側をruntimeへ合わせる余地があった。

**原因**

カード群は既存DOM上で本文gridの外にあり、`.ta_cards_wrap` の負marginでFigma位置へ重ねる構造だった。section高の更新後も旧 `margin-top: -280px` が残り、70px下へずれた。

**次回ルール**

- geometry assertionが失敗したら、runtime値を新しい期待値にする前にFigmaの該当子nodeを再取得する。
- 既存DOMを維持する場合は、section height / flow height / negative margin の連動を確認する。
- 位置差だけならDOMやownershipを再設計せず、差分を所有する最小CSSだけ直す。
- SP/PCの片方を直した後、もう片方と隣接sectionのruntime/visual回帰を必ず確認する。

## 2026-09-27 Runtime fixtureは本番ACFコンテンツ文言を所有しない

**起きたこと**

TOP FVとBody Interaction workflowが、Theme本体ではなくruntime fixture内の固定された熊本地震お見舞い文言assertで入口failureになり、browser QAまで到達しなかった。

**原因**

ACFが所有する可変notice本文を、ACF Pro repeaterを持たないdisposable fixtureの必須markerとして固定していた。

**次回ルール**

- fixtureはDOM owner・fallback契約・必要assetを検証し、production ACFが所有する可変本文を固定値で要求しない。
- 共有fixture failureで複数workflowが落ちた場合、各componentを別々に修正せず共通入口を先に分類する。
- content更新をVisual regressionとして誤認しない。


## 2026-09-27 authored viewportとscrollbar gutterを二重補正しない

**起きたこと**

TOP Body InteractionでPC 1380pxが1365px、SP 375pxが360pxとして実測され、SNS・Instagram・Partnerが一律15px縮んだ。個別componentの幅はFigma値どおりに記述されていた。

**原因**

rootの `scrollbar-gutter: stable` が常時15pxを予約し、Figmaのauthored viewport幅そのものをcontent viewportとして扱うQAと衝突した。component側へ15pxずつ足すと全sectionにmagic numberが伝播する。

**次回ルール**

- 複数の独立sectionが同時に同じ15pxだけ縮む場合、component CSSより先にroot viewport / scrollbar contractを確認する。
- Figmaの375/1380をlayout viewport authorityとして検証する環境では、rootで恒常的なgutterを予約しない。
- scrollbar補正をQA viewportとproduction CSSの両方へ入れない。補正ownerは1箇所だけにする。
- 横幅修正後はsection widthだけでなく、grid child・aspect-ratio由来の高さ・隣接sectionも再検証する。


## 2026-09-27 TOP banner: object-fit と authored crop を同一視しない

- Figma SP `2688:14305` / PC `1603:7145` は同じ宝くじバナー素材を使うが、1枠目は 253×80 の窓に対して画像を約 202.11%×360% へ拡大し、left -54.32% / top -148.33% で切り抜く authored crop だった。
- 既存の `object-fit: cover` は素材owner自体は維持できても、このcropを再現しない。
- 画像差替えが証明されていない場合はACF画像ownerを維持し、wrapperのclip + Figmaで証明されたcrop値だけをCSSへ反映する。
- PC/SPで同一cropが証明された場合はresponsive別の重複ルールを作らない。


## 2026-09-27 TOP差分で固定columnがFigma authorityならcontent依存max-contentを残さない

**起きたこと**

TOP PartnerはSPの2列grid・12件・surface・borderが現行Figmaと一致していた。一方PCはFigmaで左intro 189px / 右list 860px / gap 111pxと固定されているのに、実装だけ左columnが `max-content` で文言幅依存だった。

**次回ルール**

- DOM・データ・子componentが一致している場合は再実装せず、Figmaが固定した親geometryだけを最小修正する。
- Figmaでcolumn幅が明示されている箇所を、たまたま現行文言で近似する `max-content` に委ねない。
- 固定column化後はSP variantを変えず、PCの隣接column・gap・全幅が維持されることを回帰確認する。


## 2026-09-27 TOP project CSSでも :root はサイト全体へ漏れる

**起きたこと**

TOPのFigma viewport 1380/375を守るため `top_mainVisual.css` に `:root { scrollbar-gutter: auto; }` を置いていたが、`css/style.css` はTOP project CSSを全ページimportするため、ファイル名がTOP専用でも `:root` selectorは他ページのroot scroll contractまで上書きし得る。

**再発防止**

- project CSSに書いたという理由だけでselector scopeまでproject限定だと判断しない。
- root/html/bodyへのoverrideは、stylesheetのload範囲を確認してからページ存在条件でscopeする。
- TOP viewport補正は `html:has(.top_mainVisual)` のようにTOP DOMの存在へ結び、共有 `normalize.css` の契約を他ページで維持する。
- geometry QAがPASSしていても、他ページへのselector leakageは別軸で最終監査する。


## 2026-09-28 fail-closed要素にhover affordanceを残さない

- 未確定URLを `href="#"` からfail-closedへ変更しても、CSSの `:hover` がclassだけを見ていると、無効要素がリンクのように反応して誤誘導になる。
- URL未確定のplaceholderは遷移を止めるだけでなく、hover/focus/keyboardのaffordanceも無効状態と一致させる。
- TOP Aboutではhover selectorを `[href]` を持つ実リンクだけへ限定する。正しいURLが供給された時は既存hoverが自動で復帰する。
- Visual geometry PASSとは別に、disabled/fail-closed stateのinteraction QAを確認する。

## 2026-09-28 検索シートはトグルを覆うので、閉じるQAは閉じるボタンを押す

FV overlay QA は検索を `#gh_search` の再クリックで閉じようとして、`#gh_search does not own its pointer hit target` で落ちていた。開いた `.gh_searchPanel` は header 全面を覆う fixed sheet で、閉じる操作の owner は `#ghs_close` である。header の z-index を上げてトグルをシートの上に出すと、Figma の「gray bar covers the header」と衝突する。

**再発防止**

- この失敗を TOP FV CSS や header の重ね順の不具合として直さない。
- 検索を閉じる pointer QA は `#ghs_close`、暗幕、Escape を使う。
- `#gh_search` の hit 確認は、シートが閉じている開く操作に限る。


## 2026-10-02 イベント再デザインは旧カードfamilyを延命しない

**起きたこと**

イベント一覧の最新Figma `D4c05PxMEw6oZxgRggfcks`（PC `1619:9554` / SP `2991:11982`）は、旧2カラムカードではなく、日付・カテゴリ・タイトル・時間・問合せ先を1行へまとめた交互背景のスケジュール一覧へ変わった。SPはPCの縮小ではなく、月ナビが3か月、カテゴリが3列×2行、日付・曜日・カテゴリが左列になる専用構成。

**原因になり得る旧前提**

既存CSSコメントやfamily資料に「PC 2カラム」「SP専用無し」「イベント完了」が残っており、FigmaをLIVE再取得せず既存部品を延命すると新デザインと逆方向へ戻る。

**次回ルール**

- イベント一覧は毎runで最新Figma PC/SP nodeを確認し、旧2カラムカード前提を使わない。
- taxonomy `event_cat` と event CPT / ACF はデータownerとして再利用し、見た目の変更を理由に重複カテゴリACFを作らない。
- SP固有の「前月 / 当月 / 翌月」「3列×2行タブ」「左=日付/曜日/カテゴリ」をPC CSSの圧縮で代用しない。
- 一覧の表示順・月フィルタ・10件ページングもVisualと同じ画面契約として確認する。
- Figmaのダミー文言（例: 開演）はHuman指定のACFラベル（開会）を上書きする根拠にしない。

**一般化候補**

デザイン変更で情報構造がカード→行へ変わった場合、古いcomponent familyのCSS調整を続けるより、データownerだけ残して表示componentを置き換える。SPが別構造なら「responsive縮小」ではなく明示variantとして扱う。

## 2026-11-20 テーマ閉じ。次テーマで繰り返さないこと

Human が武道館テーマを閉じ、次のテーマの前に再発防止を残すよう指示した。完成テーマは直さない。

### 見本の個数で実装を閉じた

タブの Figma 見本は6個、3列×2段だった。下線を1段目と2段目だけに書いたので、7個目以降で横罫が消えた。2個のときはスマホ用の「右罫を消す」が、詳細度の高さで PC の四辺指定に勝った。

次回は、見本の個数を CSS の上限にしない。0、1、見本、見本+1、折り返しの次の段を数える。幅を切り替える指定は、狭い画面の `:has` や `nth-child` が広い画面より強く残っていないかを、個数を変えて見る。

### ダミーと正本を同じ扱いにした

「仮表示を消す」で、Instagram のテーマ画像5枚まで隠した。これは CMS が無いときの正本で、Human が残すと言って戻した。刊行物のダミーとローカルナビの確認ページは凍結中なので残した。確認用の行事予定投稿は DB にあり、テーマを上げても本番からは消えない。

次回は消す前に4つへ分ける。正本の仮画像、固定文言、DB の確認投稿、凍結中の別一覧。言われた塊以外は消さない。

### 上げるファイルと管理画面を混ぜた

表示名「行事予定」は `inc/custom.php`。グローバルナビの項目名はメニューの DB。公式パートナーの切り替えはフィールドグループの同期後にエディタへ出る。投稿の削除はローカル DB だけ。

次回は、テーマファイルの一覧と、管理画面でやる作業を分けて答える。

### 同じ見た目を2つの CSS に写した

タブの罫は `module_tab.css` と `wp-block-tabs-style.css` に同じ条件があった。片方だけ直すと、もう片方のタブで再発する。

次回は、1つの見た目に owner を1つにする。どうしても2ファイルになるときは、同じ修正を両方へ入れてから完了と言う。

### 差分が読みにくくなった

`global_navigation.css` や `form.css` は、見た目の一点と無関係な整形が同じ差分に混ざった。ACF の JSON は `group_purpose.json` のような名前と、`group_6af3dcf4b26cb.json` のような書き出し名が混在する。`inc/custom.php` は投稿タイプ登録以外の問い合わせも抱えている。`css/style.css` の `?v=` は、CSS を直すたびに import 側も触る。確認用 HTML がテーマ直下に残った。

次テーマで守ること:

- 動作の修正と、ファイル全体の整形を同じ差分にしない
- ACF の JSON 名は用途が読めるキーにする
- 投稿タイプの登録と、そのタイプ専用の問い合わせを同じファイルに積み上げない
- CSS のキャッシュ避けは、ファイルごとの `?v=` を増やさず、読み込み1か所の版で行う
- 確認用 HTML はテーマに置かない

## 2026-12-01 本番トップの PageSpeed。テーマは閉じたまま、次で配り方を変える

証拠の表は `learning-notes/2026-12-01-homepage-pagespeed.md`。本番 `https://www.nipponbudokan.or.jp/` を 2026-12-01 12:08 JST に測った保存結果。このテーマのコードは直していない。

**起きたこと**

ラボのパフォーマンスはモバイル 63、デスクトップ 48。実ユーザーのこの URL はモバイルもデスクトップも Core Web Vitals 不合格。オリジン全体は両方とも合格。不合格の中身は、モバイルが LCP 2.8 秒と CLS 0.2、デスクトップが CLS 0.25（不良が 37%）。INP は両方とも良好。

ラボのモバイル LCP は 34.3 秒と出る。同じレポートの内訳は、TTFB 10ms、読み込み遅延 720ms、読み込み 120ms、描画遅延 580ms で、足すと約 1.4 秒。見出しは低速シミュレーション、内訳は観測トレース。実ユーザーの p75 は 2.8 秒で、4 秒を超えるのは 12%。34 秒をユーザーの待ち時間として扱わない。

ラボの CLS は 0.001。フィールドの不合格を打ち消さない。

**原因**

LCP 要素はヒーロー（`div.tm_mv picture img`、`fetchpriority="high"`）。検出自体は通っている。先に帯域を取っているのはフォントとアイコンである。

- `NotoSansJP-Regular.woff2` を preload している。ファイルは 2.2MB で、計測の転送も 2,241 KiB。
- 同じ head が Google Fonts の CSS（Noto Sans JP / Noto Serif JP / Roboto の全軸、Zen Old Mincho、Zen Kaku Gothic New）を `fetchpriority="high"` で preload している。第三者フォントの転送は 1,757 KiB。
- `all.min.css`（Font Awesome 一式）も `fetchpriority="high"`。light / regular / solid だけで約 1.2MB。
- `css/style.css` は `@import` が 65 本。本番のクリティカルパスには、その個別 CSS と Autoptimize の断片と、Instagram の CSS が並ぶ。レンダリングを止めるリクエストは約 74、推定 3,500ms。

ヒーロー画像の形式は別問題で残る。モバイルの LCP は WebP。デスクトップの LCP は 662 KiB の JPEG。投稿画像に PNG のままのカードがある。`bg-pattern.png` は 162 KiB。

**次回ルール**

- 先にこの URL のフィールド LCP / CLS を見る。ラボ点数を目標にしない。読み順は `docs/frontend-maintainability-qa.md` の「PageSpeed の読み順」。
- 最初の描画の優先権はヒーロー画像に残す。全文字の日本語フォント、全軸の外部 CSS、アイコンフォント一式を同じ `fetchpriority="high"` に置かない。family は1か所、使う weight だけ。
- CSS の作者ファイルは分かれてよい。配信は `@import` 65 本を最初の描画の前に並べない。トップに form、刊行物、言語設定、Instagram の CSS を載せてから描画しない。
- 投稿画像とヒーローは、表示サイズに合う WebP。デスクトップだけ大きな JPEG を LCP にしない。
- Instagram の画像は幅と高さが無い。遅れて入る枠は先に寸法を確保する。ラボ CLS が 0 でも、フィールド CLS が戻ったかを見る。
- ナビの開閉ボタンに名前、ニュースタブの `aria-selected` はタブの役割と揃える、地図 iframe に title、ページ上部へ戻るリンクに名前。コントラストはニューズラベル、直近イベントの日付、言語切替を見る。INP はこの計測では着手理由にしない。
