# ディレクトリーマップ（Human Authority 2026-12-18）

正本。ページ path・階層はここ。Human のマップ表記を写す。AI が slug を発明しない。

- **TOP（フロント）はこのマップに載せないでよい**（Human 2026-12-18 確認）。TOP は Figma / 仕様書側で扱う
- **本番 `seibi.ac.jp` の URL は参照しない・気にしない**（Human 2026-12-18）。新サイトの path はこの表のみ

## 一覧

| 名称 | 親 path | slug | フル path | 備考 |
|---|---|---|---|---|
| 学園について | | `about_us/` | `about_us/` | |
| 学園概要 | `about_us/` | `summary/` | `about_us/summary/` | |
| 建学の精神・教育理念 | `about_us/` | `policy/` | `about_us/policy/` | |
| 創立者「ドン・ボスコ」について | `about_us/` | `donbosco/` | `about_us/donbosco/` | |
| 学園の歩み | `about_us/` | `history/` | `about_us/history/` | |
| 学園の教育 | | `education/` | `education/` | |
| 学園の取り組み | | `action/` | `action/` | |
| 自然環境と保護樹林 | `action/` | `natural/` | `action/natural/` | |
| 教育施設・設備の整備 | `action/` | `facility/` | `action/facility/` | |
| 安全・安心への取り組み | `action/` | `disaster_prevention/` | `action/disaster_prevention/` | |
| サレジアン募金 | | `salesian_donation/` | `salesian_donation/` | |
| 募集要項 | `salesian_donation/` | `guideline/` | `salesian_donation/guideline/` | |
| 振込による寄付 | `salesian_donation/` | `transfer/` | `salesian_donation/transfer/` | |
| 税制上の優遇措置 | `salesian_donation/` | `tax_break/` | `salesian_donation/tax_break/` | |
| 情報公開 | | `fat/` | `fat/` | |
| アクセス | | `access/` | `access/` | |
| お問い合わせ | | `contact/` | `contact/` | |
| 個人情報保護方針 | | `privacy_policy/` | `privacy_policy/` | |
| カスタマーハラスメントについて | | `customer_harassment/` | `customer_harassment/` | |
| 短期大学について | | `college/` | `college/` | |
| お知らせ（各学校） | | `school_news/` | `school_news/` | **外部 RSS 一覧・ページャー付き**（`NEWS_AND_RSS.md`） |
| 記事詳細 | | | | RSS 項目の **外部リンク**（自サイト単体ページにしない） |
| お知らせ（法人） | | `news/` | `news/` | **WP 通常投稿**一覧（`NEWS_AND_RSS.md`） |
| お知らせ | `news/` | （カテゴリ） | `news/` | 通常投稿カテゴリ。slug 未記載 |
| 活動報告 | `news/` | （カテゴリ） | `news/` | 同上 |
| 採用情報 | `news/` | （カテゴリ） | `news/` | 同上 |

## ツリー

- 学園について `/about_us/`
  - 学園概要 `/about_us/summary/`
  - 建学の精神・教育理念 `/about_us/policy/`
  - 創立者「ドン・ボスコ」について `/about_us/donbosco/`
  - 学園の歩み `/about_us/history/`
- 学園の教育 `/education/`
- 学園の取り組み `/action/`
  - 自然環境と保護樹林 `/action/natural/`
  - 教育施設・設備の整備 `/action/facility/`
  - 安全・安心への取り組み `/action/disaster_prevention/`
- サレジアン募金 `/salesian_donation/`
  - 募集要項 `/salesian_donation/guideline/`
  - 振込による寄付 `/salesian_donation/transfer/`
  - 税制上の優遇措置 `/salesian_donation/tax_break/`
- 情報公開 `/fat/`
- アクセス `/access/`
- お問い合わせ `/contact/`
- 個人情報保護方針 `/privacy_policy/`
- カスタマーハラスメントについて `/customer_harassment/`
- 短期大学について `/college/`
- お知らせ（各学校） `/school_news/` → RSS 一覧（ページャー）→ 詳細は外部
- お知らせ（法人） `/news/` → WP 通常投稿
  - カテゴリ名: お知らせ / 活動報告 / 採用情報（slug は追記待ち。創作しない）

## まだ書いていないもの（マップ外・後で足す）

- TOP `/`（マップ対象外でよい。お知らせデータの契約は `NEWS_AND_RSS.md`）
- `news` カテゴリの正式 slug
- 小学校 RSS 2本の UI 上の扱い（同一ラベル）
- ヘッダー／フッター／SP メニューへの載せ方（Figma と照合）

## WordPress

固定ページ・記事一覧の実体は管理画面／DB。Theme にメニュー項目をハードコードしない。path がここに無いページを勝手に作らない。
