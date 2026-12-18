# seibi — Design Foundation

正本 Figma: `ZlCNAyx5CAjZYlRX4xZjvJ`（PC `0:1` / SP `71:460`）
仕様書: `DIT9FW7ZPVrlI3GIf2LAHZ`
ベース Theme commit: `5396074`

Status: **IN PROGRESS** — parts PC `25271:1012` / SP `368:1516` から色・フォントを採取し、本文・見出し・標準ボタンへ反映した。リスト以降は未着手。

## 判定

| 対象 | 状態 | メモ |
|---|---|---|
| 色・CSS変数 | RUNTIME_VISUAL_VERIFIED | primary `#003b9a`、gradient 開始 `#3167bd`、text `#00173f`、link `#3b64a1`、黄 `#e0cc0c`、赤 `#d55176`。`/parts/` で本文色・h3 黄バー・ボタン勾配を確認（viewport 424） |
| Font | RUNTIME_VISUAL_VERIFIED | 本文 Zen Kaku Gothic New 400、見出し Zen Old Mincho 500、欧文 Libre Baskerville。`/parts/` の computed font で確認 |
| 画像・SVG | UNKNOWN | ページ調査・ディレクトリマップ後 |
| Layout / breakpoint | UNKNOWN | ベース幅 1160 / SP padding 20 等。Figma と再判定 |
| 共通UI | UNKNOWN | wpress 内のベース部品を観測してから改修 |

## ベース Theme 現状（置換候補・Figma で上書きする）

| 役割 | 既存（`theme/css/global/variables.css`） | Figma | 方針 |
|---|---|---|---|
| primary | `#00b7f1` | `#003b9a`（薄端 `#3167bd`） | 置換済み |
| accent | `#dd7c23` | `#e0cc0c`（h3 の黄バー） | 置換済み。赤は `--color-red: #d55176` |
| text | `#333` | `#00173f` | 置換済み |
| link | `#008ddc` | `#3b64a1` | 置換済み |
| sans JA | `local Noto Sans JP` 400–700 | Zen Kaku Gothic New 400 / 500 | 本文。letter-spacing は Figma 5% = `0.05em` |
| serif JA | `local Noto Serif JP` 400–700 | Zen Old Mincho 500 / 600 | 見出し・ボタン |
| sans EN | `local Roboto` 400–700 | Libre Baskerville 400 / 700 | 欧文。本文には未適用 |
| content width | `--width-base: 1160` | 下層本文 860、横ナビ 260、ページ枠 PC 1380 / SP 375、SP 本文 343 | `--width-base` は 1160 のまま。SP 左右余白は 16 |

## 次の一手

1. Figma Variables / Text Styles / 主要フレームの色・フォントを採取
2. 上表の「Figma」列を埋め、差分だけ `variables.css` を更新
3. フロント http://127.0.0.1:28010 で実描画確認（静的 PASS ≠ visual PASS）
