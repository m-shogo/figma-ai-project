# 2026-12-01 本番トップ PageSpeed

対象: `https://www.nipponbudokan.or.jp/`  
保存レポート: PageSpeed Insights、取得 2026-12-01 12:08 JST、Lighthouse 13.6.0、HeadlessChromium 157.0.8103.38。  
収集期間（実ユーザー）: 2026-11-02〜2026-11-29。Chrome UX Report。  
このノートは観測。テーマのコードは変えていない。次回の判断は `IMPLEMENTATION_LEARNINGS.md` の同日節。

## 実ユーザー（この URL / オリジン）

Core Web Vitals は LCP・INP・CLS の p75 がすべて良好で合格。

| | モバイル この URL | モバイル オリジン | デスクトップ この URL | デスクトップ オリジン |
| --- | --- | --- | --- | --- |
| 評価 | 不合格 | 合格 | 不合格 | 合格 |
| LCP p75 | 2.8 秒（69% / 20% / 12%） | 2.4 秒 | 2.4 秒 | 1.8 秒 |
| INP p75 | 90 ミリ秒 | 92 ミリ秒 | 25 ミリ秒 | 40 ミリ秒 |
| CLS p75 | 0.2（38% / 61% / 1%） | 0.02 | 0.25（21% / 42% / 37%） | 0.07 |
| FCP p75 | 1.6 秒 | 1.5 秒 | 1.4 秒 | 1.3 秒 |
| TTFB p75 | 0.5 秒 | 0.5 秒 | 0.4 秒 | — |

割合は良好 / 改善が必要 / 不良。デスクトップのこの URL は CLS の不良が 37%。

## ラボ

モバイルは Moto G Power (2022) 相当。デスクトップはエミュレーション。

| | モバイル | デスクトップ |
| --- | --- | --- |
| パフォーマンス | 63 | 48 |
| ユーザー補助 | 82 | 85 |
| おすすめの方法 | 100 | 100 |
| SEO | 100 | 100 |
| FCP | 2.1 秒 | 0.5 秒 |
| LCP | 34.3 秒 | 7.1 秒 |
| TBT | 130 ミリ秒 | 420 ミリ秒 |
| CLS | 0.001 | 0 |
| Speed Index | 9.6 秒 | 3.9 秒 |
| 転送量 | 7,019 KiB | 8,834 KiB |

モバイル LCP の内訳は TTFB 10ms、リソース読み込み遅延 720ms、読み込み 120ms、描画遅延 580ms。合計は約 1.4 秒で、見出しの 34.3 秒と一致しない。見出しは低速シミュレーション、内訳は観測。デスクトップ内訳は TTFB 0、遅延 610ms、読み込み 430ms、描画遅延 1,300ms。

LCP 要素はどちらも `div.tm_mv > div.tm_background > picture > img`。`fetchpriority="high"`。検出インサイトは合格。

- モバイル: `/wp/wp-content/uploads/2026/10/mv-morning-sp.webp`（転送 112 KiB）
- デスクトップ: `.../2026/11/8ce2c996caba6f1e53b4d6b9c6e26a1c-scaled-e1793953808448.jpg`（662 KiB、削減見積 544 KiB。表示 985×736 に対してファイルが過大、かつ JPEG）

ラボ CLS の原因は `span.tm_copy_sp` の 0.001 だけ。フィールドの 0.2 / 0.25 は再現していない。

## 帯域を先に取っているもの

`template-parts/_head_contents.php` と計測が一致する。

- preload `fonts/NotoSansJP-Regular.woff2`。リポジトリ上 2,294,028 バイト。計測の転送 2,241 KiB。`@font-face` に `font-display` は無い。
- Google Fonts CSS を `fetchpriority="high"` で preload。指定は Noto Sans JP 100..900、Noto Serif JP 200..900、Roboto 100..900、Zen Old Mincho 400/500/600/700、Zen Kaku Gothic New 400/500/700、`display=swap`。第三者としての転送 1,757 KiB。未使用 CSS の見積は、この CSS だけで 259 KiB。
- `css/all.min.css?ver=6.7.2` も `fetchpriority="high"`。計測で落ちたのは fa-light 450 KiB、fa-regular 412 KiB、fa-solid 343 KiB、fa-brands 116 KiB。

キャッシュ TTL はこれらの静的ファイルが 7 日。再訪問の話で、初回の 2.2MB は残る。

## CSS の並び

`css/style.css` の `@import` は 65 本。`inc/front.php` はそれに加えて Swiper、Modaal、scroll-hint、ブロックライブラリを全ページへ出す。計測のレンダリング停止は約 74 リクエスト、推定 3,500ms。クリティカルパスの最大待ちはモバイル 1,432ms。パスには `module_publicationBudo.css`、`form.css`、`language_setting.css`、Instagram の `sbi-styles.min.css` がトップの初回描画に含まれている。本番は Autoptimize の単体 CSS も同じ列にある。

## 画像

モバイルの画像削減見積 461 KiB。大きいものは投稿の PNG（席書大会 143 KiB、古武道 95 KiB）、`bg-pattern.png` 162 KiB、`guide-calligraphy.webp` / `guide-budo.webp` の表示より大きいファイル。

デスクトップの画像削減見積 2,058 KiB。ヒーロー JPEG に加え `about-bg-pc--scaled.webp` 493 KiB、`about-card-03.webp` 210 KiB。

幅と高さが無い画像は Instagram フィード（`sb-instagram-feed-images/*_nlow.webp`、`img` は `aria-hidden="true"`）。

## その他のラボ指摘（着手順は下げる）

- 未使用 JS 見積 181 KiB。`fullcalendar.min.js` 96 KiB、`swiper-bundle.min.js` 51 KiB、gtag 161 KiB。
- 強制リフローは jQuery、GTranslate `base.js`、`home.js`、`common.js`。
- DOM 要素 1,937、深さ 23。
- 第三者のメインスレッドは GTM が 151ms で最大。TBT 自体はモバイル 130ms で合格。

## ユーザー補助で落ちた要素

- `button.gnl_button-02` / `button.gnl_button-03` に名前が無い。
- `button.news_tabs_link` に `aria-selected` があり、タブの役割と一致していない。
- コントラスト: 言語切替、`time`（直近イベント）、`span.news_item_label`。
- `p#js_gf_pageTop > a` に名前が無い。
- フッターの Google マップ `iframe` に title が無い。
