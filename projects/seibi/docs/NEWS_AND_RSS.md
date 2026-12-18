# お知らせ・RSS 契約（Human Authority 2026-12-18）

AI が勝手に CPT や取得先を増やさない。変更はこのファイルと `CURRENT_AUTHORITY.md` を先に直す。

## 参照 Figma（参考デザイン）

デザイン正本は `ZlCNAyx5CAjZYlRX4xZjvJ`（seibi）。下記は **お知らせ UI の指示用**（別ファイル `Bs2bxmwQy1shV6PnbFgdVI`）。

| 対象 | fileKey | node | URL |
|---|---|---|---|
| TOP 各学校お知らせタブ | `Bs2bxmwQy1shV6PnbFgdVI` | `25481:807` | https://www.figma.com/design/Bs2bxmwQy1shV6PnbFgdVI/S_%E6%98%9F%E7%BE%8E%E5%AD%A6%E5%9C%92?node-id=25481-807 |
| 学園からのお知らせ | `Bs2bxmwQy1shV6PnbFgdVI` | `25481:796` | https://www.figma.com/design/Bs2bxmwQy1shV6PnbFgdVI/S_%E6%98%9F%E7%BE%8E%E5%AD%A6%E5%9C%92?node-id=25481-796 |

正本 Figma（`ZlCNAyx5CAjZYlRX4xZjvJ`）側の対応 node は後で照合して追記する。

## 学園からのお知らせ（法人）

- **データ源:** WordPress **通常投稿**（`post`）
- **一覧 path:** `/news/`（`DIRECTORY_MAP.md`）
- **カテゴリ（名称）:** お知らせ / 活動報告 / 採用情報（**カテゴリ slug は未確定。創作しない**）
- TOP の「学園からのお知らせ」も同じ通常投稿 `news` を出す

## 各学校のお知らせ（RSS）

- **データ源:** 外部 RSS。WP に学校別投稿を複製して正本にしない
- **TOP:** タブ UI（Figma `25481:807`）で学校別に RSS を表示
- **一覧ページ:** `/school_news/` も **RSS の一覧**。**ページャー付き**
- **記事詳細:** 自サイトの単体ページではなく、RSS 項目の **外部リンク**（マップどおり）

### 取得先（Human 確定）

| タブラベル（表示名） | feed URL | 備考 |
|---|---|---|
| サレジアン国際学園中学校高等学校 | https://www.salesian.international.seibi.ac.jp/feed/ | |
| サレジアン国際学園世田谷中学高等学校 | https://salesian-setagaya.ed.jp/feed/ | |
| サレジアン国際学園小学校 | https://www.el.seibi.ac.jp/seibi/feed/ | **ラベル名は共通**。feed は2本 |
| サレジアン国際学園小学校 | https://www.el.seibi.ac.jp/international/feed/ | 同上（2本目） |
| サレジアン国際学園目黒星美小学校 | https://www.meguroseibisho.ed.jp/feed/ | |
| サレジアン国際学園幼稚園 | https://salesian-intlkinder-seibi.ed.jp/feed/ | |

小学校は feed が2つあるが **UI ラベルは同じ「サレジアン国際学園小学校」**。マージ／タブ内の出し方は実装時に Figma と照合（未確定なら Human に確認してから決める）。

## 実装メモ（まだコードに落とさない判断）

- キャッシュ・失敗時の空表示・タイムアウトは既存 Theme / Company に合わせ、無ければ保守しやすい最小実装
- feed URL・ラベルは Theme ハードコードより ACF／設定に寄せるかは既存ベース観測後に決める。**ここに無いフィードを足さない**
