# Frontend Quick Contract

Status: ACTIVE entrypoint

Frontend実装時に最初に読む短い契約。

- Authority: `docs/frontend-authority-model.md`
- Detail: `docs/frontend-implementation-standard.md`
- Reuse before build: `docs/frontend-reuse-before-build.md`
- External integration / retirement: `docs/frontend-external-integration-matrix.md`
- Decorative patterns: `docs/frontend-decorative-pattern-cookbook.md`
- Visual repair / learning: `docs/frontend-visual-repair-learning-loop.md`
- Human FB を待たない AI 弱点: `docs/agent-human-fb-weak-spots.md`
- CSS / Reset foundation: `docs/css-foundation-reset-policy.md`
- Font loading: `docs/frontend-font-loading-policy.md`
- Production runtime: `docs/frontend-production-runtime-contract.md`
- Delivery / Security / Operations: `docs/frontend-delivery-security-contract.md`
- Repeater: `docs/frontend-repeatable-content.md`
- QA: `docs/frontend-maintainability-qa.md`
- Images / Figma delivery format: `docs/image-gradient-visual-tolerance.md`

## 1. Authorityの役割を混ぜない

```text
Company hard constraints
↓
Existing Codebase / Design System = baseline
↔ Explicit authorized Project/Owner override
↓
Effective Project Contract

Visual truth = Figma
Implementation evidence = actual Figma structure/annotation/interaction
Decision framework = Frontend Standard
Last inference = Agent
```

Existingを無視してgeneric best practiceへ飛ばない。一方、Company/security/protected scopeに反しない明示Current Authorityはstale Existing baselineを更新できる。

StandardはEffective Project ContractやFigma visual truthを上書きしない。Figma内部構造もWeb mechanismへ直写ししない。

## 2. Property-banしない

`absolute`、`width/height/min-*`、negative margin、transform、nowrap、`nth-child()`等は禁止ではない。

通常contentのFigma座標写経は避け、art direction・asset・UI等で理由がある場合は普通に使う。

## 3. Layoutはintentから選ぶ

Flow / Flex / Grid / relational overlap / intentional absolute・fixed・sticky / constrained sizingを候補にする。

順番や使用件数をKPIにしない。

`gap` は並びの**あいだ**だけに入る。先頭の上、末尾の下、すでに padding がある辺には入らない。`justify-content` / `align-content` の余りも、Figma がその側に空きを置いていないなら配らない。空きの所有者を Figma で見てから、間は `gap`、端や片側だけは `padding` / `margin`。入れたあと、意図しない辺に空きが増えていないか実測する。Human 2026-10-01。この取り違えは多い。`gap` を消すときも同じで、現行 Figma の行の高さと行間を先に見る。「枠いっぱい」は幅の指示であり、Figma にある行間まで消さない（Human 2026-12-10）。

### 3.1 デザイン実装の基本は指摘前に自分で確認する（Human 2026-11-25）

全Frontend案件の共通確認。詳細な原則・例・受入条件は `docs/frontend-implementation-standard.md` §3.1。既存案件のデザイン、Company/Project制約を上書きしない。

- **Optical alignment**: box中心ではなく実際のglyph/shapeの見た目、baseline、負の空間、文字との軸。円内矢印、三角形、ロゴ、開閉記号等で必ず見る。補正量の決め打ちはしない。
- **Hierarchy / Gestalt / rhythm**: 画面全体の優先順位、グリッド、近接・類似・まとまり、内外余白、反復間隔、隣接するsectionを読む。数値を揃えるだけでなく関係を再現する。
- **Typography / imagery / shape**: 実font/weight/字間/行間/改行、和欧混植、iconの線・重心・サイズ、画像crop・焦点・比率、border/radius/shadow/色とcontrastを実描画で確認。
- **Interaction / responsive / semantics**: 通常・hover・focus・open等の関連状態、クリック範囲、可変文字・件数、PC/SP/中間幅、読む順と操作順、関連するA11yを確認。既存§4・§8–18と組み合わせる。
- 実装前にFigma画像と詳細contextから対象の意図・比較対象・変えてはいけない関係を特定。実装後は原寸の部品と周囲を見て、必要な拡大・computed evidence・兄弟比較で原因を調べる。CSSの指定値、静的CI、pixel diff scoreだけで視覚合格にしない。
- 実装画像がない場合、SOURCE/STATICの合格とVISUAL未検証を区別。Humanが指摘した既知の見た目の欠陥は修正後の実描画を確認するまでOPEN。根拠のない調整値を入れず、安全な独立作業は既存phase/authorityの範囲で続ける。

**実務手順の参照:** browser差は `docs/device-environment-policy.md` のCross-engine practical verification、文字仕上げは `docs/frontend-font-loading-policy.md` §7.1、UIの作り込みは `docs/frontend-maintainability-qa.md` §3.1、AIの視覚self-reviewは `docs/frontend-visual-repair-learning-loop.md` §8を関連scopeで着手・受入時に使う。対応環境を確定し、見た目・操作・コード品質を別々に検証する。Figma/案件の具体値を勝手に上書きしない。

**実務上の基礎知識（2026-11-25 coverage audit）:** CSSの典型的な崩れは `docs/css-strategy.md` のPractical diagnosisで原因を先に確認。native semantics・alt・contrast・target・状態通知はstandard §15とQA §11.1、操作ミス/復帰/非同期競合はruntime contract §2.1/§3.1、日本語組版はfont policy §7.2、CMS編集から公開までの検証はWordPress policyのEditorial acceptanceを該当scopeで使う。テストはQA §3.2のユーザー操作・失敗条件を確認する。業界で確立した基礎原則として最初から使い、案件固有の数値・技法や未確定仕様を発明しない。

## 4. 状態変化で箱をずらさない

Figmaに「hoverで枠が付く」と書いてあっても、Webでは rest から同じ太さの枠を確保する。Company / Existing / 明示Projectが別契約ならそちらが勝つ。**Human が言わなくても** 適用する。詳細な欠落種類は `docs/agent-human-fb-weak-spots.md`。

- hover / focus / active / open で初めて `border-width`・`padding`・寸法を変えて箱をずらさない。見える枠が rest に無いなら同じ太さの `transparent` か同色 border を先に置く
- 位置は `transform`。状態変化に transition が無ければ Existing token、無ければ `0.3s`（`::before` / `::after` 含む）
- **Human 2026-11-27:** hover・開閉UIは初回実装から開く/閉じる両方向に自然なtransitionを付ける。原則既存tokenまたは0.3s、変化するpropertyだけを指定。reduced-motion、連打、フォーカス、閉状態の操作抑止を含める。カテゴリ選択等のoverlay disclosureはabsolute等で通常flowから分離し、背後のコンテンツの位置/高さを変えない。本文を展開するaccordionはin-flowで自然な高さに追従する。Figma/Company/機能上の例外を優先。
- 外寸・font・gap が近くても、子の線と hover を見てから閉じる
- ネガポジ反転は塗りと文字を反転する。rest の枠は残し、枠だけ反転したり hover で新設したりしない
- テキストリンクの hover 当たりは Figma が全幅ヒットを示さない限り **文字幅**。親 `width: 100%` で色帯を出さない
- disabled / inert に enabled と同じ hover 箱を出さない
- **Human 2026-12-15（全案件）:** メニュー等でリンクのないタイトル（URL 空・非 `a`）に下線や色変化を付けない。`.gnl_link-03:hover` のような class-only 指定は、リンク無し要素にも当たる。`a.gnl_link-03:hover` または既存の `:where([href]):hover` にする。未公開固定ページのメニュー階層契約は `docs/wordpress-menu-unpublished-items.md`
- `clip-path` / 八角は hover で stroke を消さない。見えていた線が消えたら clip 差し替えを疑う。ネガ反転は **SVG chip**（白塗り + 色 stroke）を優先し、`clip-path` + `inset box-shadow` で invert しない

Figma の open-state が **暗幕 + オーバーレイパネル**（ハンバーガー / 検索 / modal drawer）なら、数値は案件の Figma に合わせ、次を自動判断する。Figma が明らかに違う配置なら Figma が勝つ。

- 暗幕は `width: 100%` / `inset: 0` の viewport 全体。パネル外形に合わせて `clip-path` や mask で穴を開けない。パネルは暗幕の上
- 閉じヘッダーの GNavi / 言語 / 検索 / MENU は `visibility: hidden` や `display: none` で消さない。覆う
- 開いた frame がヘッダーの上に暗幕とパネルを置いているなら、パネルを `--header-height` 分下げない
- 閉じるコントロールの位置は Figma に従う。パネル内の × のためにヘッダークロームを消さない
- open のために sticky/fixed ヘッダーを `relative` にしない。scroll-lock の `padding-top: header-height` と二重になり背景が落ちる
- sticky/fixed ヘッダーは stacking context を作る。パネルがその子孫なら、兄弟 overlay を上げるとパネルまで暗幕の下に入る。暗幕をクリップして逃げるな。同じ stacking context 内で全面暗幕を描き、パネルをその上にする
- 暗幕フェードとパネル移動は同じ duration（Existing、無ければ `0.3s`）。header と overlay の時差を作らない
- 閉じるときは開いた layout のまま `transform` で退避する。close 開始で open class を外して閉じ/SP グリッドに戻さない。transition 後に class を外す

## 5. Owner/searchabilityを守る

Existing namingを最優先する。

Global CSSでは `l-/c-/p-/is-` + BEMをdefault候補にする。

CSS Modules/Vue scoped/SFC等でcomponent/file scopeがownerを明確にする場合、local class名を無理にBEM化しない。

流用しうる塊はページ身元（`body.home` 等）で出さず、呼び出し側の明示パラメーターにする。ページ専用で変動しないものだけ `is_front_page()` / `is_home()` でよい。詳細は `docs/wordpress-acf-policy.md`。

## 6. Canonical ownerを直す

1 Block/Elementにauthoritative base ownerを持たせる。

Visual修正を末尾`final-fix`へ積まず、ownerへ戻して直す。合法なmedia/container/supports ruleはduplicate扱いしない。

## 7. Mobile First + contextual at-ruleをownerへ同居させる

CSS品質の共通追加契約（owner・semantic token・fallback・cascade・自動警告・Stylelint導入手順）は `docs/css-strategy.md` の CSS quality gate を参照。Project Guardの新規CSS警告をレビューし、案件のCompany/Theme例外を尊重する。

新規/明示的に再設計するCSS authoringは**Mobile Firstをdefault**にする。

- smallest supported mobile layoutを素のbase declarationとして書く
- PC / tablet / wide layoutはshared breakpoint contractの `min-width` overrideを使う
- **Human確定 2026-11-26（全案件）:** 同じowner selectorの `@media` / `@container` / `@supports`、hover/focus/state、疑似要素はauthoring環境が対応する限り該当する最小のselector block内へco-locationする（原則必須）。
- PC/TB用media queryをstylesheet末尾や親コンポーネント末尾へまとめ、子classを再列挙する「breakpoint bucket」方式を採用しない。例: `.parent { .title { base; @media (...) { PC; } } }`。既存案件の対象CSSも順次整理する。
- 既存CSSの移動はセレクタ・詳細度・条件・宣言・カスケード順序を維持する。複数ownerに本質的にまたがる条件や移動すると優先順位が変わる箇所は安全な同等構造を確認するまで例外として理由を記録する。vendor/generated CSSは変更しない。
- breakpoint値自体はCompany / Existing / Effective Environment Contractから解決し、AIが`768px`等を勝手に標準化しない
- Required EnvironmentがCSS nesting非対応でtranspileも無い場合だけ、Project contractに明示した例外方式を使う

Preferred authoring:

```css
.sample {
  display: block;
  padding: 24px 16px;

  @media (min-width: 768px) {
    display: flex;
    padding: 64px 40px;
  }
}
```

ここで`768px`は説明用の例。実装では案件のapproved breakpointを使う。

BEM selector自体をDOM構造どおり深くnestすることとは別問題。`.p-block__item`はflat ownerとして保ち、そのownerのresponsive/state/contextだけを近くへ置く。

### Mobile Firstは実装順・QA順まで含む

Mobile FirstはCSS authoring styleだけではない。Company / Project contractが別順序を明示しない限り、Figma-to-Web production executionのdefaultを次で統一する。

```text
Per section:
SP evidence
→ SP implementation
→ SP visual/runtime stabilization
→ PC adaptation
→ PC visual/runtime verification

Final integration:
SP full-page / relevant interaction verification
→ PC full-page / relevant interaction verification
```

PC側の修正がshared CSS、shared component、DOM、JS、asset、token、container等の**SPにも影響し得るowner**を変更した場合、そのsectionまたはfinal integrationの確認順は無効になる。PCだけ再確認して完了せず、影響scopeを**SPから再確認し、その後PC**を確認する。

PC/SPを同時に観測・比較することは禁止しない。重要なのは、実装・stabilization・FINAL acceptanceの基準順を `SP → PC` に固定し、PC修正によるSP regressionを未確認のままFINALにしないこと。

## 8. Production viewportはEnvironment Contractから解決する

通常mobile visual/regression targetの下限は、**Company PolicyのRequired Environment Profiles / Existing product support / 明示Project contract**から解決する。

未確定時に360 CSS pxをexploratory starting pointとして使うことはできるが、共通hard minimumにはしない。数値thresholdはevidenceなしでCORE化しない。

WCAG 2.2 AA Reflowの**320 CSS px equivalent**はProduct support floorとは別のaccessibility probeとして必要時に残す。

### 8.1 CSS / JS responsive contract（Human 2026-11-26）

- CSSとJSが同じlayout boundaryを扱う場合、単位・比較方向・境界の包含条件を一致させる。CSSのrem/em条件を固定pxのinnerWidth比較で置き換えない。
- JSは既存CSSに等価な `matchMedia()` と共有された意味別query ownerを優先する。viewportの実測寸法が必要な処理（要素幅や位置の計算）は別。独立したslider設定やinput capabilityを無理に同じ閾値へ統合しない。
- 初期表示・境界直前/直上・往復resize・ブラウザ初期font sizeが標準以外の条件を、影響する状態とともにQA。rootのCSS font-size変更だけではmedia queryの初期font size検証にならない。
- buildなしのCSS custom propertyをmedia queryへ直接使わない。既存のbuild/設定方式がなければ意味別queryと照合テストで同期し、新規buildを強制しない。
- 実装前にCSS/JS/PHP・CMS/プラグイン・asset/cache・テストの責務を点検。保守性と操作安定性を優先し、重大な懸念はHumanからの指摘を待たず共有する。確実な小修正は既存scopeで進め、仕様/依存変更は根拠・影響・承認を区別する。

## 9. Content riskは複数持てる

`STATIC_AUTHORED / EDITOR_OWNED / LOCALIZED / EXTERNAL_DATA / USER_GENERATED`

例: CMS編集 + 多言語なら `[EDITOR_OWNED, LOCALIZED]`。

Riskに応じてtext/overflow/fallback QAを選ぶ。

## 10. 改行方法もcontractとして選ぶ

- `NATURAL_WRAP`
- `PHRASE_WRAP`
- `AUTHORED_BREAK`
- `TRUNCATION`

Figma screenshotの改行位置だけを理由に`<br>`/nowrapを固定しない。

Phrase単位spanは有力だが、CMS/翻訳文言へ機械適用しない。

## 11. 同一contentのPC/SP DOM二重化をdefaultにしない

同じsource/markupをCSS/layout/art directionで使えるか先に見る。

本当に構造・interaction・sourceが違う場合は分けてよい。その場合はfocus/ID/JS/analytics/CMS重複を確認する。

## 12. Repeatable contentは現在件数へ依存させない

Parentがcollection layout、itemが内部layoutを所有する。

通常件数変更・reorder・optional field・incomplete last rowを必要なsupported rangeで考える。CMS化そのものは強制しない。

Repeater / CMS の項目（カード、名前、本文）へ、Figma の描画結果を `height` / `width` として固定しない。中身が増えたら箱が伸びる。logo / icon など素材側の寸法は固定してよい。Human 2026-10-02。

## 13. Runtime state / Form / Font / Third-partyを該当時に見る

Figmaの完成stateだけでProduction完成扱いしない。

Relevant scopeでは:

- loading / empty / partial / error / success
- form semantics / autocomplete / IME / autofill / submit state
- fallback font / loading / metric drift
- third-party privacy/security/loading/failure
- localization / language / directionality

を必要な分だけ選ぶ。

全Sectionへ全stateを強制しない。

## 14. Delivery / Security責務を曖昧にしない

Relevant scopeでは:

- private secretをclientへ配送しない
- output/HTML injectionのownerを明確にする
- CSP/security headersはserver/deployment ownerと整合する
- JS failure/error routeにrecovery pathを持つ
- analytics二重発火を避ける
- consent/cache/versioningをProject contractへ従わせる

Section workerがserver policyを勝手に再設計しない。

## 15. JSはvisual classとbehavior/stateを混同しない

Existing hook conventionを使う。`data-js-*`固定ではない。

複数状態表現がある場合、primary state sourceを決める。

## 16. Accessibility / PerformanceもRelevant scopeでFINAL条件

必要に応じて:

- semantic/keyboard/focus/Focus Not Obscured
- Resize Text / Reflow / Text Spacing
- LCP / CLS / INP
- responsive image/loading priority

を確認する。

## 17. QAはrisk-based + blast-radius-based

```text
FAST PR GATE → TARGETED MUTATION → DEEP / PERIODIC
```

全Fuzzを毎PR強制しない。

Breakpoint変更では必要に応じて境界直前/境界/直上も見る。

```text
Section local → section + relevant boundary
Shared component → known dependents + integration
Shared token/font/foundation → broader/global regression
```

既存dependency mapを再利用する。

## 18. Graceful degradationは情報/操作を先に守る

極端条件で全部のgeometryを維持できない場合、文字を極小化・全体scale・情報clipでFigmaへ押し込まない。

Default priority:

```text
情報/機能/A11y
→ brand/hierarchy
→ decorative geometry
→ non-essential motion
```

明示Project contractがあればそちらを優先する。

## 19. Reuse-Before-Build

新しいcomponent/helper/validator/visual engine/asset transportを作る前に:

```text
Effective Project / Existing
→ native Web
→ official Figma / Playwright / WordPress capability
→ Existing Design System/library/Storybook
→ mature OSS / established service
→ project Good Pattern
→ smallest missing custom adapter
```

を確認する。

`docs/frontend-external-integration-matrix.md`でupstreamの採用statusと既存custom pathの退役条件を確認する。

特に、upstreamが重いmechanismを既に解決している場合は**そのmechanismを自作しない**。Project固有のprovenance、authority interpretation、root-cause、repair、learning等の薄いglueだけ残す。

「全部自作」も「外部toolを入れること」もKPIにしない。Human correction/reworkと重複責務を本当に減らす最小構成を選ぶ。

**Human 2026-11-27:** 同じデザインの共通パーツを先に完成させてからページを組み立てる。ページ専用実装では既存パーツのHTML/CSS/JSを再利用し、Figmaで根拠のある差分だけを局所overrideする。CMS adapter/データ取得と表示を分離し、検証fixtureを本番データ源にしない。名前が似ているだけで異なるUIを無理に共通化しない。

## 20. DecorativeはCSS-onlyを成功条件にしない

吹き出し・不規則線・texture等は最初から:

```text
CSS / CSS + SVG / SVG / raster / Figma exact export
```

を比較する。

Figma/Existingに正しいassetがあるなら描き直さない。pseudo-element/clip/transform/breakpoint patchがshape再現のために増殖するならmechanismを再評価する。納品形式（写真・ラスター fill → WebP、ベクター logo/icon → アウトライン SVG）は `docs/image-gradient-visual-tolerance.md`。

### 20.1 長いページはsection単位で視覚監査する

- 全体の縮小画像や生成コードだけでは細部の欠落・ズレを検出できない。PC/SP個別sectionと子layerの高精細情報、実renderを照合する。背景fill/crop/effect/全幅/境界、装飾のlayer/z-order/clip、アイコンのexact asset・style・向き・寸法を明示的に点検する。
- 公式assetが存在するなら類似品/AI生成/描き直しに置換しない。各可視素材をdesign node → asset → callsite → renderで確認し、存在するだけでPASSにしない。文字は自然wrap、装飾だけの位置指定を区別。隣接sectionや共通ownerへの回帰、状態変化も確認する。
- 実render不可・未取得/権利未確定は未検証/保留。時間や処理件数ではなく根拠のあるsection別合否を優先する。案件固有node/数値は案件文書に置く。

## 21. Visual repairはroot cause + learningへ戻す

Visual差分は原則:

```text
Layout → Typography → Asset → Color → Decoration → subpixel
```

の順で原因を絞る。

Runtime/interaction failureはblind rerunよりTrace等の既存evidenceを先に使う。修正はcanonical ownerへ戻す。

「前にも言った」「また同じ」等のfeedbackは単発bugで閉じず、failure category → root cause → detection → Observation → replay → promotion/demotionへ戻す。繰り返す種類は `docs/agent-human-fb-weak-spots.md` へ割り当て、次の実装では Human 待ちしない。

Human correction count/timeはdiagnosticとして記録し、現時点で全案件共通の固定分数gateにはしない。

## 22. FINAL

Visual Fidelityに加えてRelevant scopeで:

- owner/searchability
- content/repeater/responsive resilience
- runtime/form/font/third-party resilience
- delivery/security responsibility clarity
- interaction/A11y
- performance/loading responsiveness
- reuse-before-build / external integration decision quality
- duplicated responsibility avoidance
- decorative mechanism/source appropriateness
- dependency-appropriate regression
- human repairability / correction cost awareness
- no unexplained override accumulation

を満たす。

目標はCSS propertyを減らすことでもAIだけで100%一致させることでもなく、**Figmaを高精度に再現し、既存の優れた仕組みを積極的に使い、同じやり直しを減らしながら、未来の人間が安全かつ短時間で変更できるProduction Webを最初から作ること**。

## 23. インデント（Human 2026-11-26・全案件）

自作frontend codeは1階層につき半角スペース2個、ハードタブなし。`.editorconfig` / target formatterを整合させる。既存sourceの整形は機能変更から分離し、文字列・pre/textarea・テンプレート出力・vendor/generatedは保護する。Python等の言語固有規約は別。既存案件は今回対象のscopeで段階的に移行し、終了時に検証する。
