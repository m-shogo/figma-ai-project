# 学習・失敗記録

## 2026-11-24 — 自動タスクと手動Chatの環境差

- 観測（自動実行の保存済みレポート）: 12:35 JST、Figma必須skill取得が Resource not found、skill一覧は空。GitHub so HEAD取得成功。Figmaの実ファイル読み取りはそのrunでは未実行。
- 観測（手動Chatのツール結果）: 12:42 JST、新規Figma session、Footer 221:335の高精細context、1380×551のスクリーンショット、so HEAD取得が成功。必須skillの読み取りも成功。
- 原因: 自動実行環境のskill提供差が有力だが、正式な根本原因は未確定。認証・ファイル権限・skill露出を区別する。手動起動成功を通常の定期実行成功に読み替えない。
- 過去の武道館: 9/24の保存済み報告にも必須ガイダンス取得不能の記載あり。9/28にはmetadataとスクリーンショット取得の報告あり。生ツールログの全件検証は未実施。
- 対策: 既存タスクは別に診断中。ブラウザ操作は独立研究として扱う。公式の利用条件が許す経路のみ採用。

## 2026-11-24 — ゴール取り違え

- Humanのゴール: Figmaを選択し、既存チャットへ「慎重に進めて」を毎時自動送信する。実装そのものは高性能ChatGPTを使う。
- 過去の補助ツールv0.1/v0.2はチャット起動・通知・手動送信補助を中心としており、ゴールの無人送信は未実装と説明されていた。ZIPの内容・テスト結果はこのGit作業で独立確認していない。
- 修正: 手動補助を完成扱いしない。自動送信、真正なFigma選択、実行中のスキップ、再起動後の重複防止の証拠を必須にする。
- 共通化は目的でない。Intel MontereyとM5で最適な方式を別々に評価する。片方のPASSを他方のPASSに転用しない。
- 次回: ACCEPTANCE.mdに従い、公式許容条件・実機確認・安全なテストから進める。同じ失敗を無変更で繰り返さない。

## 記録フォーマット

日付(JST) / 端末・OS・ブラウザ・バージョン / 起動種別 / 実際の操作 / 観測された結果・エラー / 原因の確度 / 変更点 / 再現試験 / 証拠の所在 / 次のREADY・BLOCKED。ログには認証情報・Cookie・短期素材URL・顧客デザインや会話全文を残さない。

## 2026-11-24 — 方式の一次資料再読と模擬判定

- MCP ExtensionsはApp内向けであり、外部から任意のChatGPT会話へ送信するAPIと確認できない。Webの対応範囲はWorkで、classic ChatGPTを除外。前回の候補評価を修正。
- APM作者は最新版の実ChatGPT確認を未実施と明記。公開CIのみで採用しない。詳細は RESEARCH.md。
- 13:35の既存自動タスクの保存レポートでは操作の存在確認のみ、skill・Figma・GitHubの実呼出は未実行。原因の進展なし。この研究からタスク変更しない。
- 模擬ゲート初版17件成功後、offline/authRequired/limit欠落が許可されうることをレビューで発見。全入力フラグの欠落・不正値を拒否して74件成功、Git readback一致。Nodeランナーと実機は未検証。自動送信成功ではない。

## 2026-11-24 14:03 — 定期送信の再現性（第2段階）

Humanの明示受入条件: 既存JWSNJチャットへ真正なFigma選択付き「慎重に進んで」を、手動介入なく定期送信し、実際に案件実装が進むこと。以前の「慎重に進めて」も意味は同じだが送信本文はローカル設定の最新Human指定を優先。案件名はニュージャージー/JWSNJ。
- 13:35の既存タスク結果は実操作未実行でBLOCKED、次回14:35。今回はタスクを変更していない。
- 今回の手動Figma陽性対照: skill読込、create_session、whoamiは成功。Footer 221:335のget_design_contextは INVALID_ARGUMENT / An unexpected error occurred. / Figma Debug UUID dae14f1e-a317-4557-ab0d-08033b350cc5、get_screenshotも同エラー（UUID b3f1f1a2-5a3c-44b2-a1fe-5b0bef78b3dd）。GitHub so HEADは08516fa26e518c022444098f540cbd40ef525aeb。認証成功とデザイン取得成功を分ける。原因未確定。以前の手動成功を今回の成功としない。
- common/mock-recurring.mjs / tests/mock-recurring.test.mjs を追加。仮想24時間（24回の時刻入力、確認済みreceipt、各回のJSON再読込、同一slot再入力）およびBUSY、スリープ相当の時刻ジャンプ、clock rollback、結果不明、権限/制限/通信等の停止をJS内で評価し121 assertions PASS。実時間24時間の試験ではない。Gitの保存と再取得一致を確認。
- 保存した状態を入力に使う純粋な模擬ロジックのみ。OSタイマー、実ディスクへのatomic保存、端末間排他、実ブラウザadapter、真正なFigma選択、実際の自動送信は未実装。Node runner/実機未検証。現在のChat環境に別会話へ送信する正式操作がないため、実サービス送信0回。モック成功を送信成功として扱わない。
- 次の実証条件: 実行可能な正式経路・Mac実機での送信を1回確認→複数の定期起動で実送信/skip/停止を確認→GitHub成果とFigma実測を別々に照合する。既存タスクとの二重writer禁止。

## 2026-11-24 — ローカル実行基盤（送信は未実装）

- v0.2 ZIP実ファイルを確認。common/runner.shは毎時通知とコピー、modern/prepare.mjsは校正済みselectorを用いるFigma選択・入力補助（送信は本人操作）、legacy/check.commandはFirefox確認・起動補助。どれも自動送信の実装ではない。
- 現在のChatからブラウザ接続確認を実際に試みた結果、UNKNOWN: Browser access requires the originating browser context. Open ChatGPT in the browser with the connected extension and try again. 既存チャットへの実送信は今回も0回。Work移行はHumanが以前拒否済み。無断で移行しない。
- OpenAI公式利用規約 https://openai.com/policies/terms-of-use/ および https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt を確認。出力等の自動抽出・利用制限回避は禁止。一般Chatへの無人反復入力と真正なFigma選択の正式な経路はまだ確定していない。
- common/local-runner.mjs は実ディスクへの一時ファイルfsync/rename、同一ディレクトリのmkdirロック、初期化・時間帯の重複防止、結果不明時の停止を実装。永続化はローカル模擬実行に限る。電源断耐性・端末間排他・実送信receiptは未検証。残留ロックは自動解除しない。
- mac/launchagent.mjs は毎時指定分のmock-only LaunchAgent plistを生成。インストールや起動はしない。対象の旧Mac/新Macの実機、Nodeの対応バージョン、launchctlによる起動は未検証。
- Linux / Node v22.16.0 で tests/local-runner.test.mjs と tests/launchagent.test.mjs を実行、9テスト成功・0失敗。実プロセス・ディスク、仮想24時間のslot、壊れた状態、ロック、停止を検証。Python plistlibで生成plistの引数・時刻・RunAtLoadを解析しPASS。保存した4ファイルのGit blob SHAは実際にテストしたファイルと一致。
- 次の最優先は真正なFigma選択・既存チャットへの送信ができる許容経路の実機検証。ローカル基盤の追加テストだけを増やして無人運用の成功と主張しない。既存タスク・案件Themeは変更しない。

## 2026-11-24 — M5実機でFigma選択を観測、送信ゲートは未解除

- 基準: GitHubから明示fetchしたso `08516fa26e518c022444098f540cbd40ef525aeb`、既存PR #592はopen/未merge、head `e068b413bac490c11bde3811a058693e0c8f7953`。PRコメント一覧は空。研究ブランチを引き継ぎ、変更は本フォルダのみ。
- 実測環境: Apple M5 Pro、メモリ25769803776 bytes、macOS 26.4.1 build 25E253、arm64、Chrome 158.0.8127.37、Node v24.15.0。旧Macは今回アクセスしていない。
- 実操作: Codexのcua_replで接続済みChromeからHuman指定URLを開いた。タイトル「ニュージャージー毎時実装」とURL一致。入力欄は空。Add files and moreにFigmaが初期表示されなかったため、入力欄へ `@Figma` と入力して候補を表示し、`Figma Create designs, ship to code` をクリック。通常文字列からFigmaアイコン付き非編集メンションへ変化した。
- 選択根拠: 入力欄のDOMに `app-mention-name="figma"`、`app-mention-path` と `data-prompt-link-href` がHuman指定connectorと一致するspan、`contenteditable="false"` を観測。これは選択成立の単発観測であり、Figmaツール呼出・取得成功の証拠ではない。DOM全文・画像の署名URL・会話全文はrepoへ保存しない。以後のprobeでは必要な属性のみのallowlistで取得する。
- 安全な終了: Sendは押さず、本文「慎重に進んで」も送信せず、自分が作った検証入力を空へ戻したことをAX stateで確認。ユーザーの既存下書きの上書きなし。既存スケジュール変更なし、launchd未導入、ソフト追加インストールなし。
- 以前の `Browser access requires the originating browser context` は今回発生しなかった。接続不可を現在のブロッカーとして持ち越さない。ただしCodexの接続済みUI操作が可能なことと、独立した毎時サービスとして使えることは別。
- Git取得の注意: このcheckoutのremote.origin.fetchは別の単一branchに限定されていた。通常fetchだけではsoを更新できず、明示refspecでsoと研究branchを取得した。`git switch --track origin/...` は追跡対象判定で失敗しindex/worktreeのみ切り替わったため、同じrefへ `git switch --no-track -c` でbranch/HEADを整合させた。最終的に既存の未追跡 .DS_Store / cku.zip以外はclean。Git/SSH設定・元ファイルを変更していない。
- GitHub CLI: `gh pr view` はHTTP 401 / AUTH_PERMISSION。認証設定を変えずGitHubコネクタのget_pr_infoでPR状態取得に成功。fetch_pr_commentsは引数名をrepo_full_nameへ訂正して成功。
- 実行検証: `node --test experiments/chatgpt-browser-automation/tests/*.test.mjs` がMacで11 tests / 11 pass / 0 fail。内訳は既存9テストと74ケース・121 assertionsのスクリプト。模擬基盤の再検証であり新しいモックは追加していない。証拠は本Codex実行のコマンド出力（2026-11-24 14:13 JST）。
- BLOCKED / UNDETERMINED: RESEARCH.md記載の一次資料を再確認したが、外部UIからの無人反復入力の正式許容条件は確認できない。入力が全面禁止という結論ではない。Humanが指定したGate 0により実送信アダプター・定期起動へは進めない。解除条件は公式根拠またはOpenAI回答。問い合わせは送信していない。
- 今回の実サービス送信成功0回、実定期起動0回、Figma取得・JWSNJ実装成果は未検証。選択UIの到達点と安全な停止を記録し、完成宣言しない。

## 2026-11-24 — Human指示を受け単発送信を実測、拡張を実装

- 最新Human authority: 問い合わせ不要、禁止と確認されていない範囲で進める。以前の明示的許容待ちを恒久的blockにしない。過去の問い合わせは追加しない。公開規約の禁止事項を回避する許可ではない。
- 既存タスクをUIでread-only確認。毎時35分、フェーズAの読み取り診断を維持。変更・停止・新規タスク作成なし。対象チャットはidle。GitHub open PR検索では#515（news archive）と研究#592が返った。実装ownerを自分が引き取らず、指定チャットの既存診断を継続する単発テストに限定した。
- CUA実機操作: 空の入力欄→@Figma→候補選択→本文「慎重に進んで」。送信直前にメンションのname/path/contenteditableのみをallowlistで確認し、Human指定connector一致。Sendクリック後、Figmaプラグインへのリンク付きユーザーメッセージ、空のcomposer、Working/Thinking/Stopを確認。送信成功1回。送信結果不明ではなかったため再送なし。
- 生成完了後、応答は14:23の接続診断としてskill・認証・session・context・screenshot成功を報告。Worked詳細にもFigma診断の実行記録が表示された。ただし生のツール返却payload・画像はこのCodex側で独立照合していない。ChatGPTは診断フェーズAを維持し、案件実装は進まなかった。単発送信の成功を実装進行や定期実行成功へ読み替えない。
- 実装: modern/chrome/。サイト権限は任意許可のchatgpt.comのみ、外部通信なし。送信前にpendingをstorage.localへ保存し、ユーザーメッセージ内のFigmaリンクと本文が増えたことをreceiptにする。回答本文・DOM全文・Cookie・認証情報は保存しない。1枚の対象タブ、英語UI、空のcomposerと既知のcontrolsのみを扱い、未知UIは停止。実ChatGPTでexecCommandの入力が通るかは未検証。
- 停止設計: service workerの単一queue、別経路の緊急停止signal、送信直前の永続pending/cancelledAttempt照合、結果不明の自動再送禁止、起動時のalarm回復。端末間ロックは未実装で、exclusive ownerのHuman確認が必要。既存タスクの自動停止は行わない。
- 検証: Nodeの実workerをChrome APIスタブで実行し、receipt後の連投拒否、結果不明状態のworker再起動・設定保存での保全、送信待ち中の緊急停止、BUSY/owner未確認を検証。初回はテストのstartup alarm回復により送信が延期され待機したため中断。実装エラーとは断定せず、テストの既存alarm前提を修正後に全15 tests PASS。構文check・diff check成功。adapterの実機・alarm起動・Chrome再起動は未検証。
- Chrome拡張の読み込み・chatgpt.comの画面読み書き権限は実行直前のHuman確認を依頼中。未許可のままインストールしない。定期送信の開始や既存タスクとの切替は別承認。実定期起動0回、旧Mac未検証。次は承認後にprobeから実機で確認する。

## 2026-11-24 — Codexを実行経路から除外、Chrome拡張の実機導入

- Human修正: 送信の本運用にはCodexを使わない（コンテキスト消費を避ける）。既存のChrome拡張はCodex/APIを呼ばない実装なので、定期alarm・DOM操作はChromeだけで行う。Codexのheartbeat/automationを作らない。開発・修正用途とは区別する。
- Humanの「進めて」を受け、Chromeのデベロッパーモードをオンにして本repoのmodern/chromeを読み込み。設定画面からchatgpt.comの「自分のデータの読み取りと変更」任意権限を付与し、対象チャットURLをローカル保存。対象タスクの停止・設定変更はしていない。
- 初回の実機不具合: 設定画面をタブで開くとstatus応答がundefined、popup.mjsのdata.configでUncaught TypeError。Chromeのエラー画面で実エラーを確認。sender.tabを一律拒否したため自拡張の設定タブも拒否していた。sender.idとsender.url（自拡張popup.htmlの完全一致）へ変更し、無応答時の明示エラーも追加。拡張を再読込して設定画面が{}を表示し、イベント処理と設定保存が成立したことを確認。
- 設定保存後の実機状態: enabled=false、exclusiveOwnerConfirmed=false、pending=null、sent=0、skipped=0、intervalMinutes=60。拡張の単発送信・定期開始は未実行。CUAによる以前の送信1回を拡張の送信成功へ転記しない。
- 送信なしprobeをクリック後、ネイティブAXではstatusの末尾が省略された。詳細を読もうとcua.getTabで観測済みchrome-extension://の設定ページを指定したところ、URL policyがhttp/https以外を拒否し、alternate browser surfaces等の回避も禁止する旨を返した。この拒否後は別経路で詳細を取得せず、Humanにevent/reasonの文字列を依頼。probe成功と報告しない。
- 指紋: CUA/getTab/chrome-extension-settings/URL_PROTOCOL_BLOCKED。解除には本人による結果の確認、または正式な対応操作面が必要。認証エラーや拡張自体の実行失敗と混同しない。
- 現在のコード検証: 設定タブからのworker受付とcontent script/別拡張/別ページからの拒否を既存workerテストへ追加。送信の実機試験は未実施。旧Mac・実alarm・再起動・長期運用も未検証。

### Human転記によるprobe結果確認

Humanが設定画面を転記: event=IDLE_EMPTY、enabled=false、owner未確認、pending=null、sent=0。拡張自身のprobeが実ChatGPTの対象チャットと空のcomposerを認識したことを確認。CUAの拡張URL制限は回避していない。続いて公式read_threadで対象チャットの14:35レポートとidleを確認。既存タスクは読み取り診断フェーズAを維持し、実装・commit・PRは発生していない。次はHumanが設定画面から単発送信を起動する初回試験が必要。AIによる毎時操作にはせず、以後は拡張のalarmで動く設計を維持する。

## 2026-11-24 — 送信結果が分からないUIと保存忘れの改善

- Humanの提示結果: exclusiveOwnerConfirmed=false、enabled=false、reason=OWNER_UNCONFIRMED、sent=0。これは送信前の停止であり、送信成功ではない。HumanはUI/UXとコピーの難しさ、何を送ったか・成功したか不明と指摘。
- 原因: 主要画面を生JSONにし、確認checkboxの保存を別操作にしていた。画面でチェックしても未保存ならworkerはfalseを見るため、送信操作時の期待と保存状態がずれる。前回結果もpopup内の一時的な追記だけで、再表示すると詳細が消えた。
- 改善: 日本語の結果カード、送信内容preview、実送信確認履歴、予定、未保存表示、確認前の送信無効化、「保存して送信」、日本語結果の一括コピー、折りたたみJSONへ変更。lastResultを保存し、receipt確認後のlastSentに実際の送信内容snapshotを保存。後の設定変更から履歴を独立させる。
- 検証: Nodeで20 tests PASS。HumanのOWNER_UNCONFIRMED状態、pending優先、成功とprobe/configureの区別、送信記録の設定変更耐性、結果不明時に成功履歴を作らないことを検証。全mjs構文チェック成功。実Chromeでは127.0.0.1上の架空データだけのUIを用い、未確認時disabled、確認後enabled、保存してprobe、コピー完了表示、未知コードでの停止表示を観測。実送信機能のない表示検証であり、拡張のDOM adapter成功ではない。検証タブとローカルserverは終了。
- 実拡張ページのポリシー拒否は回避していない。0.2.0はローカルソース更新済みで、Chrome側の拡張と設定画面の再読み込みはHuman対応が必要。実チャットへの追加送信・既存タスク変更・定期開始は行っていない。

## 2026-11-24 — UI_TIMEOUTとpending記録の不足

- Humanの実機結果: owner=true、enabled=false、pendingあり、state.reason=UI_TIMEOUT、sent=0。共有用テキストではpendingにより診断コードがRECONCILE_REQUIREDとなり、原因を隠した。attemptDetailsが欠けているのに「結果未確定の試行: なし / 記録なし」と表示し、未試行と誤認しうる。
- 観測と推測を分ける: UI要素待機のタイムアウトはstateから確認。Figma候補待ちか送信後receipt待ちかは旧記録では確定不能。新workerはpending保存前にattemptDetailsを保存しstatusでlastResult等も返すが、提示データにないため旧worker残存の可能性がある。部分的な転記の可能性もあり、版不整合と断定しない。
- 0.2.1修正: adapterの各段階・clickAttemptedを結果へ付加、workerでoutcomeと元のlastFailureを保存。再読込/reconcileでUI_TIMEOUT等を消さない。pendingの保護表示を維持しつつ共有結果には元の理由を追加。詳細が欠ける旧記録はlastAttemptを参照し「詳細未記録（投稿の有無は不明）」と表示する。画面/workerのbuildを照合し、不一致では送信を無効化して明示する。
- Nodeの全24 tests成功。旧pendingの原因保全・版不一致表示・詳細欠落を未試行にしないことを追加検証。構文とdiff確認も実施。実拡張0.2.1の再読み込みと実送信は未検証。adapterの操作方法は変更しておらず、タイムアウト修正済みとは主張しない。
- Humanに対象チャットの新規投稿と下書き状態を依頼中。未確定pendingを自動解除・削除せず、再送しない。初回からの拡張送信確認数は提示記録では0のまま。認証・利用上限回避、既存タスク変更、Codex代替送信は行わない。

### 今回の追加観測と復旧操作

Humanの転記には14:23の以前の投稿と14:35の定期診断があり、今回の試行の新規投稿は示されていない。Codex側から通常のChatGPTページの入力欄だけをread-only確認し、空文字・メンションなしを観測。公式read_threadの最新previewも14:35のままでidle。これは拡張ページの拒否を回避する操作ではなく、別の許可された情報源からの確認。新規の送信や下書き変更は行っていない。

Human明示確認によるnot-posted保留解除を追加。expectedAttemptとconfirmedを照合し、read-only probeがIDLE_EMPTYの場合にだけpendingを解除。元の原因・試行の監査記録とnextDue、停止状態を保持し、解除自体は一切送信しない。Node全25 tests成功。実機0.2.1の更新と解除操作は未検証。送信タイムアウトの根本原因は引き続き未確定。

## 2026-11-24 — 未投稿確認済みでも待たせた設計を修正

- Humanは「15:58:44以降」の意味を質問。これはサービスの利用制限ではなく、拡張が失敗試行の時点で1時間後をnextDueに設定し、未投稿確認後にも残していたため。Humanが未投稿を確認し保留解除した状況で、再試験を待たせる理由を説明せず案内したのは不適切だった。
- 0.2.2ではnot-posted保留解除時に当該待機を解除。すでに解除済みの0.2.1記録についてもlastResolution・lastAttempt・現在のattemptDetails・成功receiptを照合し、最新の未投稿確認に対応するときだけnextDueをnullへ更新。旧期限はlastResolutionへ保全する。pendingと新しい試行・成功receiptには適用しない。定期起動や送信は自動開始しない。
- Node全27 tests成功。すでに未投稿確認済みの試行は再試験でき、その後の新しい成功には元の確認が流用されず連投拒否になることを検証。未確認・古い確認・別の試行・成功receiptでは待機保持を検証。構文・diff確認も実行。実機0.2.2は未検証、元の送信タイムアウト自体を解決したとは扱わない。

## 2026-11-24 — SELECT_FIGMA停止の実DOM原因と修正

- Humanの実機0.2.2: UI_TIMEOUT / SELECT_FIGMA / clickAttempted=false。入力欄に文字列@Figmaのみ、真正メンションなし。送信確認0件。これまでの段階不明とは区別し、今回は送信前停止の実証が得られた。
- 通常のChatGPTページを読み取り、draft=@Figma、メンション0、候補未表示を観測。追加メニューを開きf入力で候補を表示して、候補DOMを取得: textContent='FigmaCreate designs, ship to code'、innerText='Figma\nCreate designs, ship to code'、aria-labelなし。旧adapterはtextContentを空白入り名前へ完全一致比較しており、表示されても候補を認識できない実装だった。候補を開くために加えたfは戻し、メニューを閉じた。元の@Figmaは保持し、送信は一切していない。
- 修正: 名前をaria-label/innerTextから取り、空白を正規化。唯一の候補のみ選択する。文字列リンクやサイドバーのfigma-ai-projectを選択成功にしない。真正な非編集spanのapp-mention-path一致は維持。
- 実adapterを実行するローカルHTML fixtureを追加。観測した候補の兄弟span構造を再現。初回は候補選択を通過したが、本文入力時に末尾空白がブラウザに消されFigma慎重に進んでとなりINPUT_CHANGED / ADD_PROMPTで停止。本文の先頭空白を明示して再実行し、pass=true、CONFIRMED、figmaSelected=true、VERIFY_RECEIPTを観測。これはローカルDOMであり実ChatGPT送信の証明ではない。fixtureタブとserverは終了。
- 同じattemptのoutcome.clickAttempted=falseがある場合だけpending/待機を解除して停止する処理を追加。記録不足や別attempt、操作後の不明結果は解除しない。自動再送や下書き削除は行わない。Node全29 tests成功、構文・diff確認成功。実拡張0.2.3の再読込・再送はHuman対応が必要で未検証。

## 2026-11-24 — Chrome拡張0.2.3からの初回送信を確認

- Human提示の実機結果: 画面/worker=0.2.3、CONFIRMED、VERIFY_RECEIPT、clickAttempted=true、sent=1、pendingなし、enabled=false。記録された送信確認時刻17:16:20 JST。元の停止原因欄DRAFT_EXISTSは履歴であり、現在の送信失敗ではない。
- 独立照合: 公式read_threadで同じ対象チャットの新規ユーザーメッセージが指定Figma connectorをメンションし、本文「慎重に進んで」を含むことを確認。固定のconnector文字列をplain textで送っただけではない。取得時のturnはcompleted、status idle。
- 対象チャットの応答は「17:16｜復旧」という見出しのみ。Figma取得・案件実装の進行を示すツール結果やGitHub成果はこの記録から確認できない。これをPhase B全体PASSや最終完成にはしない。実装担当をCodexへ移すこともしない。
- 拡張自身の実送信成功1件。以前のCUAによる投稿1件とは区別する。実定期起動0回、skipの実機検証・長期運用・旧Macは未検証。追加送信・既存タスク停止/変更・定期開始は実施せず、切替承認も未取得。
- 今回は成果の記録のみ。ランタイムコードを変更せず、テストの再実行は不要として省略。git diff --checkのみ確認する。

## 2026-12-01 — 0.4.6〜0.29.0 の消失と再構築開始

- 事実: 0.4.6〜0.29.0（2026-11-25〜11-30）は前の環境のローカルブランチ `feature/figma-slack-alerts` にだけあり、GitHubへ一度もpushされていなかった。環境の作り直しでコードが失われ、Chromeの「パッケージ化されていない拡張機能」も読み込み元フォルダの消失で外れた。GitHub全branch・PR、現環境のディスクに該当commitは無いことを確認。
- 残った証拠: 当時のClaude Codeセッション記録（Humanがrepo外に保存）。冒頭が0.4.6時点の引継ぎ指示、以降に0.29.0までの各版の変更と実機結果がある。0.2.3〜0.4.6の詳細経緯は引継ぎ指示の要約のみ。
- 対策: 記録から振る舞いを `REBUILD-SPEC.md` へ抜き出し、0.2.3から段階的に作り直す。短命ブランチでcommitごとにpushし、版ごとにPRで `so` へ取り込む。
- 未確認: 再構築後の実機挙動はすべて未検証。記録上の実機確認は旧実装の証拠であり、再構築版の証拠にしない。

## 2026-12-01 — 再構築 R1（0.3.0）

- 実装: 本文の複数行編集（2万字まで）、間隔10〜60分と10/30/60分プリセット、入力欄はinnerTextの空白正規化で照合、投稿確認は「新しいdata-turn-key・直前のユーザー投稿より後・本文一致・真正Figmaリンク・入力欄が空」、missing-alarm回復で保存済み期限を維持、期限前に鳴ったalarmの再予約、「投稿済みとして再確認する（再送なし）」。
- 検証: Node 38件PASS。alarmの2修正は修正を外すとテストが落ちることを確認。ローカルfixture（実adapter、複数行本文、同一本文の旧投稿の再描画、投稿済み再確認、別本文の不一致）でpass=true。
- 未検証: 実ChatGPTでの複数行一括挿入（合成pasteで段落を作る方式）と実DOMのdata-turn-key構造。旧実装では実測済みだったが、今回のコードでは未確認。拡張の再読み込みと単発送信はHuman操作。

## 2026-12-01 — 再構築 R2（0.4.0）

- 実装: Slack通知（停止・成果ゼロ・PR merge終了・朝のまとめ・手動テスト/まとめ）。DMを開いて送る。失敗は PERMISSION_MISSING / NETWORK_OR_RESPONSE_ERROR / SLACK_ERROR / NOT_CONFIGURED を段階（SETTINGS / OPEN_DM / POST_MESSAGE）付きで記録し、自動再送しない。GitHub公開APIで監視ブランチの最新commitを投稿確認ごとに取得し、変化なしのまま3件投稿で1回通知（ブランチが動けば0へ）。指定PRがmergeされたら定期送信を終了。
- 秘密情報: Slack Bot Tokenは `storage.local` の別キーで書き込み専用。状態応答・コピー結果・技術情報に出さないことをテストで固定（テスト用storageが全キーを返していたため漏れを見逃しうる状態だった。実Chromeと同じくキー指定どおりに返すよう修正）。
- 権限: 任意サイト権限に slack.com / api.github.com を追加し、CSPのconnect-srcをこの2つに限定。
- 検証: Node 47件PASS。実Slack・実GitHubへの通信は未実施。

## 2026-12-01 — 再構築 R3（0.5.0）

- 実装: 新チャット引継ぎを1つの処理として作り直した。送信先URLから `/g/<プロジェクトID>/project` を導いて新しいタブで開き（サイドバー・幅に依存しない）、入力欄「New chat in …」へFigma付きで「#番号 案件名＋初回専用文＋拡張が確認したGit＋前のチャットURL（記録用・読めない旨）＋【今回の実装継続指示】＋通常本文」を投稿。受領待ちは30秒、仮URL `/c/local-chatgpt:` は離脱扱いしない、着地URLのクエリは同じチャットとして扱う。投稿確認後だけ送信先を切替、履歴・通し番号（単調増加）・Slack・前チャットのタブを閉じる（設定で切替）。
- 結果不明: 再送せず、1分ごとに最大5回、拡張が読み直して確定。だめなら人へ（URLを貼って確認／未投稿を確認して中止）。押す前の失敗は、自分が開いたタブだけ閉じて停止。
- 自動引継ぎ: 定期の状態確認で会話上限を検出し、自動引継ぎがオンなら引継ぎ後も定期送信を続ける。オフなら停止。上限の検出文言は記録に残っておらず、確実に上限を示す英日の文言だけに一致させた（UNDETERMINED、実機で要確認）。
- 権限: `tabs` 権限は追加しない（chatgpt.comのサイト権限でタブURLは読めるため。追加すると閲覧履歴の警告が出る）。
- 検証: Node 57件PASS。引継ぎ用adapterモードはURLが実chatgpt.com前提のため、ローカルfixtureでは未検証。

## 2026-12-01 — 再構築 R4（0.6.0）

- 方針: 定期実行（人がいない）では、送信ボタンを押す前の問題で運転を止めない。止めるのはログイン・利用上限・人の下書き・自動引継ぎオフの会話上限・設定不備だけ。手動の単発送信は従来どおり厳格に止める。
- 実装: 一時エラー（実測された文言）と未知の表示は、文言ごとに1回・1エピソード最大2回だけタブを再読み込みし、直ればその回で送信。再読み込みの前に下書きの状態を読み、人の下書きがあれば再読み込みしない。自分の入力しかけ（送る本文の先頭部分・崩れたFigma chip）だけを消して同じ回で送る。押す前の失敗は約2分後に再試行し、3回続いたら再読み込みして同じ回で送る。結果不明は定期を止めず、約2分ごとに最大3回、前回とは別の投稿IDで本文一致の最新投稿を拡張が確認（再送なし）、だめなら人へ。タブが無ければ設定URLを裏で1回だけ開き直し、重複タブは触らず通知。生成中は返答の長さだけを比べ、30分変化なしなら再読み込み→それでも直らなければ停止ボタン（設定で切替、既定オン）。
- 通知: 原因不明・タブの問題は初回すぐ、実測済みの原因（生成中・一時エラー・押す前の失敗・オフライン）は1時間続いたら、以降2時間ごと。生成が1時間超えたら停滞通知を1回。
- 「空いたら送る」（既定オフ）と、開始直後に最後の投稿から間隔が空いていれば観測する動作も入れた（保存済み期限より前には送らない）。
- 検証: Node 70件PASS。実機未検証。

## 2026-12-01 — 再構築 R5（0.7.0）

- 複数案件: 保存データとalarmを案件ごとの名前空間に分けた。最初の案件は従来のキー名のまま（移行不要）、追加案件は `p:<id>:` 付き。送信中の停止フラグも案件ごと。Slack Bot Tokenと案件一覧だけ全体共通。案件の削除は定期オフ・未確定なし・引継ぎなしのときだけ。旧0.6.1の「案件＞送信先」2階層ではなく、1案件=1送信先で並べる形にした。
- タブ: 「重複タブを片付ける」ボタン（送信先と同じチャットのタブだけ、前面の1枚か左端を残す。重複なしなら何もしない。運転中も可）。定期実行で重複が出たとき、拡張が自分で開き直したタブだけは自分で閉じて続行し、人のタブは閉じずに見送り＋通知。重複タブの位置（ウィンドウ・並び順）を記録。
- 競合の修正: 起動時の確認や設定画面からの操作が失敗したときの停止処理が順番待ちの外で走り、同時の状態確認が片付けた保留を古い状態で上書きして戻すことがあった（0.2.3から潜在）。停止処理も順番待ちの中へ移した。緊急停止は「取り消し・alarm解除・定期オフの記録」までをすぐ行って返事し、細かい記録は順番待ちで後から行う。
- 検証: Node 74件PASS。実機未検証。

## 2026-12-01 — 再構築 R6（0.8.0）

- 設定画面: 上部に状態と「いま必要なこと」（必須／助言を分け、日本語の原因・直し方・ボタン）。同じ原因の見送りが5回続いたら助言として出す（「必要な操作なし」と言わない）。自動確認中は人への要求を出さない。下に「状態／送信／引継ぎ／通知／使い方」のタブ（矢印キーで移動可）。macOSのシステム設定寄りの見た目、塗りのボタンは1画面に1つ、ライト／ダーク／自動の切替。使い方タブに「困ったらCodexに渡す」（既定で開く）と「フタを閉じたまま動かす」手順（コマンドのコピー付き）。
- バッジ: ON=緑、OFF=灰、!=赤（未確定の送信や人の対応が必要な停止）。
- 検証: Node 75件PASS。`tests/popup-preview.html` でダーク460px・ライト375px（横はみ出しなし）・タブ切替・重複タブ時の表示を確認。拡張としての実機表示は未確認。
- 未対応: 送信先の名前（案件内の2つ目の送信先）、案件ごとの朝のまとめの複数時刻。1案件=1送信先で並べる形にしたため。

## 2026-12-01 — 0.8.0 のadapterを実ChatGPT画面で検証（送信なし）

- 方法: Claude in Chromeで対象チャット（#10）を開き、adapterのコピーを画面へ入れて実行。送信直前の確認には必ず「中止」になる仮の保存領域を渡し、送信ボタンは押していない。投稿0件・新チャット0件。回答本文は読まず、要素の属性・件数・長さだけを見た。拡張ページ（chrome://extensions）はツールから開けず、回避はしていない。
- 確認できたこと:
  - 状態確認: 入力欄「Ask ChatGPT」1件、周辺ボタン4種が想定どおりで `IDLE_EMPTY`。下書き確認は空を正しく判定。
  - 投稿照合: `.rich-text-user-turn` と `data-turn-key` が対応。直近3件（各1,488文字・本物のFigmaリンク付き）の最新を `POSTED_VERIFIED` と判定。
  - 入力: 「@Figma」→候補「Figma Create designs, ship to code」→connector完全一致のmention→複数行本文（合成paste）→照合一致→Send有効、まで0.64秒。改行は18個の `<br>` として入り19行を保持。
  - 自分の下書き: 1,488文字を自分のものと判定して削除、入力欄は空に戻った。
  - 引継ぎ: プロジェクトページは `/g/g-p-<id>/project`（slugなし。拡張の導出と一致）、入力欄「New chat in figma-ai-project」。初回投稿文1,720文字が送信直前まで一致、文中URLは自動リンク化されない。ページを開き直しても下書きは残らない。
- 見つけて直したこと: 実画面に `data-message-author-role` が無く、返答は `data-conversation-role="assistant"`。固まった返答の検出（返答の長さ）がこの属性も見るよう修正。
- 未検証: 送信ボタンを押した後（受領確認・新チャットURLへの着地）、生成中のStopボタンの文言、会話上限の文言、拡張としての読み込み・定期運転・Slack/GitHub通信。

## 2026-12-01 14:55 JST — 実送信1回（Human許可）と会話上限の誤判定

- 実施: Humanの「1回送っていい」を受け、#10のチャットへ通常本文を1回だけ送信（adapterを画面へ入れ、送信を許可する仮の保存領域を渡した）。送信前の状態確認は `IDLE_EMPTY`。入力から送信ボタンまで0.56秒、新しい投稿ID `8ecceeda…`（Figmaリンク付き・1,488文字・20行）を0.13秒で検出し `CONFIRMED`。
- 実際: 直後に `role="alert"` で「You've reached the maximum length for this conversation, but you can keep talking by starting a new chat.」が出て、返答は始まらなかった（最後の要素がユーザー投稿のまま、停止ボタンなし）。#10は既に会話上限に達していた。送信前の状態確認では上限表示は出ていなかった（表示は送信を試みた後に出る）。
- 誤判定: 画面に先に描かれた投稿を受領として数えていた。修正: 受領検出後に約3秒待ち、上限表示が出たら `CONVERSATION_FULL`（送信後）として返す。一時エラー等の表示なら `RESULT_UNKNOWN`。worker は送信後の上限を「明示的に受け付けられなかった」として保留を解き、送信済みに数えず、自動引継ぎがオンなら新チャットへ引き継ぐ（オフなら停止）。
- 確定した事実: 会話上限の実際の文言（上記）。拡張の検出パターンに一致することを実画面で確認（UNDETERMINED → 確認済み）。
- 残り: #10は使えないため、次のチャット（#11）への引継ぎが必要。再送はしていない。

## 2026-12-01 14:58 JST — 実引継ぎ1回（#10 → #11、Human許可）

- 実施: プロジェクトページ `/g/g-p-<id>/project` で、拡張の `buildInitialText` で組み立てた初回投稿（#11・初回専用文・`so` 先頭commit 714b932・#10のURL・通常本文、2,594文字）をFigma付きで1回送信。
- 結果: 同じプロジェクトに新チャット（#11）が作成され、投稿は1件（Figmaリンク付き・正規化2,600文字・投稿IDあり）。返答の生成が始まり、停止ボタンの文言は「Stop」と確認。エラー表示なし。ChatGPTが付けたタイトルは「実装継続指示」で、1行目の「#11」はタイトルに入らなかった（拡張側の番号は別に保持するため影響なし）。
- 誤判定と修正: 送信直後の仮URLが `/c/local-chatgpt%3A…`（コロンが符号化）で、拡張の判定（`:` のみ）に一致せず「新チャットから離れた」と判断し `RESULT_UNKNOWN / NEW_CHAT_URL_UNCONFIRMED` になった。拡張なら1分後の自動確認で確定する経路だが、仮URLを `%3A` でも認識するよう修正し、受領待ちの中で確定できるようにした。
- 以後の送信先: #11（ローカル設定で指定。repoには書かない）。#10には会話上限で受け付けられなかった投稿が1件残っている。

## 2026-12-01 — 0.9.0: タブで開くダッシュボードとON/OFFアイコン（Human要望）

- 要望: 小さいポップアップをやめてブラウザのタブで開く。アイコンと色で分かりやすく。ON/OFFでツールバーのアイコンを切り替える。
- 参考: 状態は色だけで示さず形・記号と組み合わせ、警告と重大だけを強調する（Dynatrace Status and health、Carbon Status indicator pattern、Oracleの色以外の手がかり）。全体は無彩色で意味のある所だけ色を使う。
- 実装: `default_popup` を外し、ツールバーのクリックでダッシュボードをタブで開く（開いていればそのタブへ移動）。ツールバーのアイコンは全案件の状態から「緑の紙飛行機＝定期送信中／灰の一時停止＝停止中／赤の！＝対応が必要」に切り替える（自動確認中は対応不要として扱う）。アイコンPNGは `icons/make_icons.py`（外部ライブラリなし）で生成。ダッシュボードは左ナビ（アイコン付き）＋上部の状態チップと開始/停止＋大きな状態表示＋いま必要なこと＋数字のタイル（送信確認済み・見送り・次回・いまのチャット・Git・Slack）＋最近の出来事。線画アイコンは自作SVG。760px未満はナビを上部の横スクロールに。
- 検証: Node 77件PASS（アイコン切替のテスト追加）。プレビューで1280px（ライト/ダーク）と375px（横はみ出しなし）を確認。class名の衝突（Figmaラベルの `.app` がレイアウトの `.app` と同名で全画面の高さになっていた）を見つけて修正。人の対応が必要な状態では大きな表示も警告色にそろえた。
- 未検証: 拡張としての読み込み・アイコン切替の実機表示。

## 2026-12-01 — 0.9.1: タブ化で生じた抜けの修正（自己点検）

- ダッシュボードをタブで開いたままにすると自動で更新されなかった（ポップアップは毎回開き直すので表面化しなかった）。保存データの変更（0.4秒まとめ）・タブが前面に戻ったとき・1分ごとに読み直す。入力欄は読み込み時と案件切替時しか埋めないので、入力中の文字は上書きしない。
- ブラウザ再起動直後、定期送信中でもアイコンが灰色のままだった。worker起動時に保存済みの状態からアイコンを設定する。
- 緊急停止の即時処理に古い「OFF」の文字バッジが残っていた。アイコン更新に置き換えた。
- 検証: Node 78件PASS（起動時アイコン・バッジ残りのテスト追加）。

## 2026-12-01 — 0.9.2: アイコンを「吹き出し＋くり返し矢印」に（Human要望）

- 要望: Chromeのアイコンが分かりにくい。ChatGPT（チャット）と繰り返しを混ぜたデザインで、定期送信ありはON緑、なしはOFF赤。
- 実装: 白い吹き出しの中にくり返し矢印。ON＝緑、OFF＝赤＋矢印の中に停止の■、対応が必要＝オレンジ＋「！」（停止の赤と区別）。ChatGPTの公式ロゴは使わず一般的な吹き出しで表した。ダッシュボードの状態チップと使い方の凡例も同じ色の意味にそろえた。
- 確認: 128px・32px・16pxを拡大して確認。32px（Retinaのツールバー）では形まで読める。16pxでは色と大まかな形で区別でき、OFFの■は潰れる。
