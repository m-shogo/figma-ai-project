# 画像生成と部分修正の実験

共通の実行記録として、素材ID、比較用の現行画像、参照、候補、レビュー、修正元を保存する。各画像はSHA-256で保存し、候補やレビューは試行IDが重複した場合に上書きしない。承認の運用と素材の制作可否は案件の正本で判断する。ここでの `accept` は実験内のレビュー結果を表す。

## ローカルの試行

```sh
python3 experiments/image-generation-loop/loop.py "$RUN" start \
  --asset pickup-exp --kind item --baseline "$BASELINE" \
  --instruction '実ゲームサイズで紙片を識別できるようにする' \
  --keep '紙片の形とセル寸法' --catalog "$CATALOG"
python3 experiments/image-generation-loop/loop.py "$RUN" initial
python3 experiments/image-generation-loop/loop.py "$RUN" record v1 \
  --candidate "$FIRST" --method 'Aseprite Lua' --decision revise \
  --finding '発光が輪郭より強く見える' --change '半透明の発光部分を弱める'
python3 experiments/image-generation-loop/loop.py "$RUN" retry v1
python3 experiments/image-generation-loop/loop.py "$RUN" record v2 --parent v1 \
  --candidate "$SECOND" --method 'Aseprite Lua' --decision accept \
  --finding '比較レビューで採用した理由を記録する'
```

`RUN` は出力先、画像の変数は既存ファイルを指す。初回の参照画像は `start --reference` を繰り返して追加できる。再試行は親候補の画像、現行画像、参照、固定範囲、今回の変更指示をJSONで返す。画像の記録パスは `RUN` からの相対パス。

`CATALOG` には素材台帳のJSONを指定できる。`assets` 内の `id` と `type` が一致する行から、視点・向き・レイアウト・納品物・生成指示・仕上げ・比較条件を初回と再試行の両方に引き継ぐ。省略すると手入力の指示で実行する。親候補とバイト単位で同じ再試行は `identical_to_parent` を記録し、修正成功としての `accept` を拒否する。別エンコードの画像のピクセル比較は制作側の検査で行う。

この実験の入力は外部で生成・加工済みの候補。画像生成サービスの呼び出し、Asepriteの起動、画像品質の評価、Git・Driveへの公開は独立した作業として扱う。
