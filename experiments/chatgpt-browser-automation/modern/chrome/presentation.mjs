import {label,chatNumberOf,detectGithub} from './policy.mjs';
const messages={
 PRE_SEND_STOP:['送信前に停止しました（投稿なし）','送信ボタンを操作する前に停止しました。下書きが残っている場合は削除し、修正版で再試験してください。定期送信はオフです。'],
 HUMAN_CONFIRMED_POSTED:['投稿済みとして記録しました（再送なし）','対象チャットの最新の投稿が今回の内容と一致したため、送信確認済みに1件加えました。記録した時刻は再確認した時刻で、投稿した時刻ではありません。定期送信はオフです。'],
 POSTED_NOT_FOUND:['投稿を確認できませんでした','最新の投稿が今回の内容（Figma付き）と一致しないか、入力欄に文字が残っています。保留はそのままです。再送せず、対象チャットを確認してください。'],
 INPUT_CHANGED:['送信していません','入力欄の文字が送信予定と一致しませんでした。下書きを確認し、削除してから再試験してください。'],
 INPUT_UNSUPPORTED:['送信していません','入力欄へ本文を入れられませんでした。ChatGPTの画面が変わった可能性があります。'],
 INTERVAL_INVALID:['設定を保存していません','送信間隔は10〜60分で指定してください。'],
 PROMPT_INVALID:['設定を保存していません','本文が空か、2万字を超えています。'],
 HUMAN_CONFIRMED_NOT_POSTED:['保留を解除しました（送信なし）','投稿がないことの確認を記録し、この失敗した試行の待機も解除しました。単発送信を再試験できます。定期送信はオフです。'],
 OWNER_UNCONFIRMED:['送信していません','並行実装がないことの確認が未保存です。下の確認にチェックし「保存して送信」を押してください。'],
 RECONCILE_OR_OWNER_REQUIRED:['開始していません','並行実装の確認、または前回の送信結果の確認が必要です。'],
 IDLE_EMPTY:['送信できる画面です','対象チャットの入力欄は空です。状態確認だけなので、まだ送信していません。'],
 CONFIRMED:['送信を確認しました','対象チャットへの投稿を確認しました。Figma取得や案件実装の成功とは別です。'],
 RESULT_UNKNOWN:['送信結果を確認できません','送信された可能性があります。チャットを確認するまで再送しないでください。'],
 RECONCILE_REQUIRED:['前回の結果確認が必要です','自動再送を停止しています。対象チャットと下書きを確認してください。'],
 BUSY:['今回は送信を見送りました','ChatGPTが生成中です。定期実行中なら次の間隔で再確認します。'],
 NOT_DUE:['まだ送信しません','連投を防ぐため待機しています。「次に送信できる時刻」を確認してください。'],
 DRAFT_EXISTS:['入力欄の下書きで見送りました','入力中かもしれないので、この回は送っていません。同じ下書きが20分変わらなければ（エラー表示があればすぐ）、拡張が消して送ります。消した文字は設定画面からコピーで戻せます。'],
 DRAFT_HAS_ATTACHMENT:['入力欄に添付があり見送りました','添付は拡張が消しません。対象チャットの入力欄から添付を外してください。定期送信は続けています。'],
 TARGET_TAB_MISSING:['送信していません','指定したチャットをChromeで開いてください。'],
 MULTIPLE_TARGET_TABS:['送信していません','同じ対象チャットが複数開いています。対象タブを1枚にしてください。'],
 OFFLINE:['通信が切れています','ネットワークを確認してください。自動再送はしていません。'],
 AUTH_REQUIRED:['ログインが必要です','ChatGPTの正規画面でログインしてください。認証は自動操作しません。定期送信は止めずに毎回確認し、ログインし直せば自動で再開します。'],
 LIMIT:['利用上限のため見送っています','利用枠が回復するまで送りません。定期送信は止めずに毎回確認し、回復すれば自動で再開します。'],
 USER_STOP:['停止しました','定期送信はオフです。送信済みの投稿は取り消されません。'],
 CONFIGURED:['設定を保存しました','設定を保存しただけです。メッセージは送信していません。'],
 SCHEDULED:['定期送信を予約しました','今すぐの送信はありません。次回予定からChromeだけで実行します。'],
 IMAGE_QUEUE_WAIT:['画像制作キューの更新を待っています','承認済みの未送信候補がありません。定期確認を続け、対象が追加されたら送信します。'],
 IMAGE_GENERATING:['画像の生成と保存を待っています','画像制作の投稿は確認済みです。同じチャットで画像が出るまで約2分ごとに確認し、出たら原本をダウンロードフォルダ（vamp-pon-originals）へ保存します。その間は次の投稿をしません。'],
 IMAGE_SAVE_REQUESTED:['Driveへの保存だけを依頼しました','画像は出ましたがDriveリンクが見つからなかったため、同じチャットに保存だけを一度依頼しました。画像の再生成は頼んでいません。'],
 IMAGE_RETRY_REQUESTED:['画像生成をもう一度だけ依頼しました','返答に画像が無かったため、同じチャットで Create image を選んで一度だけ依頼し直しました。'],
 IMAGE_REFERENCE_UNAVAILABLE:['参照画像を読めませんでした（投稿なし）','作業表で指定した参照画像を GitHub から取れないか、承認された SHA-256 と一致しませんでした。投稿していません。次の回にもう一度試します。'],
 ATTACHMENT_UNAVAILABLE:['参照画像を添付できませんでした（投稿なし）','入力欄に貼り付けた参照画像のアップロードが30秒で終わりませんでした。添付は外し、投稿していません。次の回にもう一度試します。'],
 IMAGE_TOOL_UNAVAILABLE:['Create image を選べませんでした（投稿なし）','入力欄のメニューに Create image が見つからないか、選んでも入力欄に入りませんでした。投稿していません。次の回にもう一度試します。'],
 IMAGE_QUEUE_UNAVAILABLE:['画像制作キューを取得できませんでした','今回は送信せず、定期確認を続けます。読み取りが回復したら作業表を再確認します。'],
 NOT_STARTED:['まだ送信していません','対象と送信内容を確認して、初回の送信を試してください。'],
 ROLLOVER_COMPLETE:['新チャットへの引継ぎを確認しました','新しいチャットに初回投稿を確認し、送信先を切り替えました。自動の引継ぎなら定期送信は続きます（手動の引継ぎではオフのまま）。'],
 ROLLOVER_RESULT_UNKNOWN:['引継ぎの投稿を確認中です','送信ボタンは押しましたが、新チャットへの投稿をまだ確認できていません。1分ごとに最大5回、拡張が自分で読み直します。再送はしません。'],
 ROLLOVER_RECONCILE_REQUIRED:['引継ぎの確認が必要です','拡張だけでは新チャットへの投稿を確認できませんでした。「新チャットへの引継ぎ」で、投稿があればそのチャットのURLで確認し、無ければ未投稿を確認して中止してください。再送はしません。'],
 ROLLOVER_ORPHAN_RESUMED:['止まっていた引継ぎを片付けて再開しました','新チャットへの切り替えが10分以上途中のままで、プロジェクトのページにチャットが作られていなかったため（未投稿）、入れかけの下書きを消してタブを閉じました。定期送信は続き、同じ候補をもう一度投稿します。'],
 ROLLOVER_ABANDONED:['引継ぎを中止しました（投稿なし）','新チャットへの投稿が無いことの確認を記録しました。送信先は元のチャットのままで、定期送信はオフです。'],
 ROLLOVER_IN_PROGRESS:['引継ぎの確認中は送信しません','未確定の引継ぎがあるため、通常の送信を見送りました。'],
 PROJECT_NEW_CHAT_UNAVAILABLE:['新チャットを作れません','送信先がプロジェクト内のチャット（/g/…/c/…）ではないため、同じプロジェクトに新チャットを作れません。通常チャットへの代替はしません。'],
 ROLLOVER_NEW_CHAT_TIMEOUT:['新チャットの画面が開きませんでした（投稿なし）','30秒以内にプロジェクトの画面を読み込めませんでした。開いたタブは閉じました。'],
 ROLLOVER_TAB_UNAVAILABLE:['引継ぎ用のタブが閉じられました','引継ぎ用に開いたタブが見つかりません。'],
 INITIAL_PROMPT_TOO_LONG:['引継ぎ文が長すぎます','初回専用文と通常本文を合わせて2万字以内にしてください。'],
 CONVERSATION_FULL:['会話の長さの上限に達しています','自動引継ぎがオフのため停止しました。「保存して新チャットへ引継ぐ」で引き継げます。'],
 ROLLOVER_URL_INVALID:['そのURLでは確認できません','同じプロジェクト内で、元とは別のチャットのURLを貼ってください。'],
 SKIPPED:['今回は見送りました','送信前の問題のため、この回は送っていません。定期送信は続けています。'],
 TRANSIENT_PAGE_ERROR:['ChatGPT側のエラー表示で見送りました','再読み込みしても消えなかったため、この回は送っていません。3回目からは表示を無視して送り、1時間続けば新しいチャットへ引き継ぎます（自動引継ぎがオンのとき）。'],
 ALERT_OR_DIALOG:['見慣れない表示があり見送りました','未知の表示のため送っていません。定期送信は続けています。表示の文言は診断に残しています。'],
 UI_UNRECOGNIZED:['画面を認識できず見送りました','入力欄を見つけられませんでした。定期送信は続けています。'],
 PRE_SEND_FAILED:['送信ボタンを押す前に失敗しました（投稿なし）','押す前の失敗なので投稿はありません。約2分後にもう一度試します。3回続いたらタブを再読み込みして同じ回で送ります。'],
 ATTACHMENT_OR_UNKNOWN:['入力欄に見慣れない部品があり見送りました','添付などが残っている可能性があります。対象チャットの入力欄を確認してください。'],
 RESULT_UNKNOWN_AUTO:['送信結果を拡張が確認しています','送信ボタンは押しましたが、投稿をまだ確認できていません。約2分ごとに最大3回、拡張が自分で読み直します。再送はしません。あなたの操作は今は不要です。'],
 RESUMED_AFTER_UPDATE:['拡張の更新後も定期送信を続けています','更新前に動いていて、結果が未確定の送信も無かったので、止めずに続けています。1分以内に状態を確かめます。'],
 ROLLOVER_LOOP:['新しいチャットでもすぐ上限になるため停止しました','引き継いだばかりの新しいチャットで、普通の送信が一度も通らないまま、また引継ぎが必要になりました。チャットを作り続けないよう止めています。プロジェクトの資料や画像が大きすぎる、または1回の返答が長すぎる可能性があります。プロジェクトの資料を減らすか、指示を短くしてから「定期送信を開始」を押してください。'],
 DELIVERY_FAILED:['このチャットに送信が届きません','送った直後に「Message delivery timed out」が出ました。届いていないので、自動引継ぎがオンなら新しいチャットへ引き継ぎます。オフなら次の回にもう一度試します。'],
 CHAT_UNLOADABLE:['チャットを読み込めず見送りました','再読み込みしても履歴を読み込めませんでした。3回続いたら、同じプロジェクトの新しいチャットへ自動で引き継ぎます（自動引継ぎがオンのとき）。'],
 CONFIRMED_BY_EXTENSION:['投稿を拡張が確認しました','結果不明だった送信が実際に届いていたことを、拡張が読み直して確認しました。再送はしていません。'],
 DRAFT_NOT_OWN:['人の下書きで見送りました','入力欄に拡張以外の文字があります。20分変わらなければ（エラー表示があればすぐ）拡張が消して送ります。消した文字は設定画面からコピーで戻せます。'],
 DRAFT_NOT_CLEARED:['自分の下書きを消せませんでした','拡張が入力しかけた文字を消せなかったため、この回は送っていません。'],
 CANCELLED:['中断しました','停止の操作などで処理を中断しました。送信ボタンは押していません。'],
 PR_MERGED:['指定PRのmergeで終了しました','終了条件に指定したPRがmergeされたため、定期送信をオフにしました。続ける場合は終了条件を外してから開始してください。'],
 SLACK_TOKEN_INVALID:['保存していません','Slack Bot Tokenの形式が違います（xoxb- で始まる値）。'],
 GITHUB_INVALID:['設定を保存していません','GitHubのリポジトリは owner/name、ブランチ名、PR番号（任意）を確認してください。'],
 SLACK_INVALID:['設定を保存していません','SlackのユーザーID（Uで始まる）と、まとめの時刻（HH:MM）を確認してください。'],
 INSTALLED_OR_UPDATED:['定期送信は停止中です','拡張の更新後は安全のため停止します。設定と結果を確認してください。']
};
const slackStatus={ACCEPTED:'Slack受付済み（端末へのプッシュは未確認）',PERMISSION_MISSING:'slack.comのサイト権限がありません',NETWORK_OR_RESPONSE_ERROR:'通信結果を確認できません。自動再送はしません。',SLACK_ERROR:'Slackが受け付けませんでした',NOT_CONFIGURED:'Bot TokenかユーザーIDが未設定です',DISABLED:'通知はオフです'};
const slackAction={PERMISSION_MISSING:'右上の「保存して定期送信を開始」を押し、表示される確認で slack.com のサイト権限を「許可」してください。',NETWORK_OR_RESPONSE_ERROR:'通信の一時的な失敗の可能性があります。「Slackテスト」を押して確かめてください。',SLACK_ERROR:'Bot Tokenが無効か、ユーザーIDが違う可能性があります。理由の英字コードを確認してください。',NOT_CONFIGURED:'Bot TokenとユーザーIDを設定してください。'};
export const slackLine=l=>l?`${slackStatus[l.status]??l.status} [${l.stage??'-'} / ${l.status}${l.error?' / '+l.error:''}] / ${time(l.at)}`:'記録なし';
export const shortSha=sha=>typeof sha==='string'?sha.slice(0,7):'未取得';
export const time=ms=>Number.isSafeInteger(ms)?new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',dateStyle:'short',timeStyle:'medium'}).format(ms)+' JST':'なし';
export function describe(data={}){
 const s=data.state??{},r=data.lastResult;
 let code=r?.reason||r?.event||s.reason||'NOT_STARTED';
 if(s.pending&&data.rollover)code=data.rollover.phase==='RECONCILE'?'ROLLOVER_RECONCILE_REQUIRED':data.rollover.phase==='VERIFY'?'ROLLOVER_RESULT_UNKNOWN':'ROLLOVER_IN_PROGRESS';
 else if(s.pending&&s.reason==='RESULT_UNKNOWN_AUTO')code='RESULT_UNKNOWN_AUTO';
 else if(s.pending)code=s.reason==='ATTEMPTING'?'RESULT_UNKNOWN':r?.reason==='POSTED_NOT_FOUND'?'POSTED_NOT_FOUND':'RECONCILE_REQUIRED';
 const [title,help]=code==='UI_ERROR'?['実行できませんでした',r.message]:messages[code]??['安全のため停止しました','画面や選択状態を確認できません。「結果をコピー」で診断結果を共有してください。'];
 if(data.versionMismatch)return {code:'VERSION_MISMATCH',title:'拡張の再読み込みが必要です',help:'設定画面と内部処理の版が一致していません。Chromeの拡張機能管理で本拡張を再読み込みし、その後に設定画面を再読み込みしてください。未確定の送信は解除されません。',tone:'warning',schedule:s.enabled?'定期送信オン':'定期送信オフ',sent:s.sent??0,skipped:s.skipped??0,next:'確認できません',cooldown:time(s.nextDue),lastSent:data.lastSent??null,unknown:!!s.pending};
 const slack=data.lastSlack&&!['ACCEPTED','DISABLED'].includes(data.lastSlack.status)&&data.config?.slack?.enabled?{title:'Slack通知が届いていません',help:slackAction[data.lastSlack.status]??'理由を確認してください。',line:slackLine(data.lastSlack)}:null;
 return {slack,code,title,help,tone:s.pending?'warning':code==='CONFIRMED'?'success':code==='IDLE_EMPTY'?'ready':'neutral',schedule:s.enabled?'定期送信オン':'定期送信オフ',sent:s.sent??0,skipped:s.skipped??0,next:s.enabled?time(data.alarm?.scheduledTime??s.nextDue):data.rollover?.phase==='VERIFY'&&data.rolloverAlarm?`引継ぎの確認 ${time(data.rolloverAlarm.scheduledTime)}（${(data.rollover.verifyTries??0)+1}/5回目）`:'予定なし',cooldown:time(s.nextDue),lastSent:data.lastSent??null,unknown:!!s.pending};
}
export function report(data={}){
 const v=describe(data),c=data.config??{},s=data.state??{},last=v.lastSent,x=data.extra??{};
 const attempt=data.attemptDetails,failed=data.lastFailure??data.lastResult,out=attempt?.outcome;
 const head=(p,n=40)=>{const t=String(p??'');return t?`${t.length}文字「${t.replace(/\s+/g,' ').slice(0,n)}${t.length>n?'…':''}」`:'未設定';};
 const yes=b=>b===true?'許可':b===false?'未許可':'未確認';
 const ev=data.evidence,z=data.zeroOutput,g=c.github,pr=data.prStop;
 const number=chatNumberOf(data.chatCounter,data.rolloverHistory),ro=data.rollover,lr=data.lastRollover,rec=data.recovery??{};
 const items=todo(data);
 const L=[];
 L.push(`Figma継続送信の診断（${time(Date.now())}）`);
 L.push('■ いま必要なこと');
 if(items.length)items.forEach((it,i)=>L.push(`${i+1}. [${it.level==='advice'?'助言':'必須'}] ${it.title} — ${it.how}`));
 else L.push('なし（拡張の操作は不要です）');
 L.push('■ 状態');
 L.push(`案件: ${label(c)} / いまのチャット #${number}`,`状態: ${v.title}`,`理由: ${v.help}`,`診断コード: ${v.code}`,
  `定期実行: ${v.schedule} / 次回予定: ${v.next} / 次に送信できる時刻: ${v.cooldown}`,`送信確認済み: ${v.sent}件 / 見送り: ${v.skipped}件`,
  s.pending?`結果未確定の試行: ${(attempt?.at??s.lastAttempt)!=null?time(attempt?.at??s.lastAttempt):'時刻不明'} / ${attempt?.prompt?head(attempt.prompt,30):'詳細未記録（投稿の有無は不明）'}`:'結果未確定の送信: なし');
 const ob=data.lastObserved;
 L.push(`チャットの様子: ${ob?`${observedLabel(ob)[0]}（${time(ob.at)}に確認）`:'未確認'}`);
 if(data.imageQueueCheck){const q=data.imageQueueCheck;L.push(`画像制作キュー: ${q.status==='READY'?`${q.id} ${q.version}`:q.status==='WAITING'?'承認済みの未送信候補なし':'取得できませんでした'}（${time(q.at)}）`);}
 const delivery=data.imageDelivery;
 const originalVerified=!!delivery?.key&&data.imageQueueCheck?.verifiedOriginal?.key===delivery.key;
 if(delivery){const d=delivery;L.push(`画像制作の進み具合: ${d.id} ${d.version} / ${{POSTED:'投稿済み・生成待ち',SAVE_SENDING:'保存依頼を送信中',SAVE_REQUESTED:'保存だけを依頼済み',RETRY_SENDING:'再依頼を送信中',RETRY_REQUESTED:'生成を一度だけ再依頼済み',DOWNLOADED:originalVerified?'原本を保存し作業表で照合済み':'原本をダウンロードフォルダへ保存済み（取り込み待ち）',LINKED:originalVerified?'Drive原本の照合済み（作業表）':'Driveリンクあり（実ファイル未照合）',SAVE_UNCONFIRMED:'保存依頼後もDriveリンクなし',NO_IMAGE:'再依頼後も画像なし',REPLY_ERROR:'返答がエラーで終了',STALLED:'45分たっても終わらず打ち切り'}[d.phase]??d.phase}（${time(d.closedAt??d.lastCheckAt??d.postedAt)}）`);}
 if(delivery?.original){const o=delivery.original;L.push(`保存した原本: ダウンロード/${o.file} / ${o.width}×${o.height} / ${o.size}バイト / SHA-256 ${String(o.sha256).slice(0,12)}…`);}
 if(ob?.imageDelivery){const {image,driveLink}=ob.imageDelivery;L.push(`画像保存の観測: 画像${image?'あり':'未検出'} / Driveリンク${driveLink?'あり（実ファイル未照合）':'未検出'}`);}
 if(data.lastRollover?.keepOldTab)L.push('前チャット: 画像がありDriveリンク未検出のためタブを保持しました。');
 const cd=data.lastClearedDraft;
 if(cd)L.push(`直近の下書き消去: ${time(cd.at)} / ${{ERROR:'エラー表示があったため',STALE:'20分変わらなかったため',STALLED:'生成が止まって再読み込みするため'}[cd.why]??'拡張自身の入れかけ'} / ${cd.event}${cd.length?` / ${cd.length}文字を退避（設定画面でコピー可）`:''}`);
 L.push('■ 設定のチェック');
 L.push(`送信先（保存済み）: ${c.url??'未設定'}`);
 if(x.draftUrl!==undefined&&x.draftUrl!==(c.url??''))L.push(`送信先（入力欄・未保存）: ${x.draftUrl||'（空）'}`);
 if(x.draft)L.push(`入力欄のチェック: ${x.draft.ok?'OK':`NG（${x.draft.code}）`}`);
 L.push(`毎回つける文: ${head(c.alwaysText)}`,`本文（保存済み）: ${head(c.prompt)}`,`送信間隔: ${c.intervalMinutes?`${c.intervalMinutes}分`:'未設定'}${c.asap?'（空いたらすぐ送る）':''} / 並行実装なしの確認: ${c.exclusiveOwnerConfirmed?'済み':'未'}`,
  `新チャット自動引継ぎ: ${c.rollover?.auto?'オン':'オフ'} / 新しいチャットへ切り替え: ${c.followNewChat===false?'オフ':'オン'} / 前チャットのタブを閉じる: ${c.rollover?.closeOldTab===false?'オフ':'オン'} / 固まった返答を止める: ${c.recovery?.stopDeadStream===false?'オフ':'オン'}`);
 L.push('■ 権限・タブ');
 L.push(`サイト権限: chatgpt.com ${yes(x.perms?.chatgpt)} / slack.com ${yes(x.perms?.slack)} / api.github.com ${yes(x.perms?.github)}`);
 L.push(`送信先のタブ: ${x.targetTabs===undefined?'未確認':`${x.targetTabs}枚${x.targetTabs===0?'（開いていないので送れません）':x.targetTabs>1?'（重複しているので送れません）':''}`}`);
 if(data.lastDuplicateTabs)L.push(`直近の重複タブ: ${data.lastDuplicateTabs.count}枚 / ${data.lastDuplicateTabs.windows}ウィンドウ（${time(data.lastDuplicateTabs.at)}）`);
 L.push('■ 直近の失敗・停止');
 const resolved=failed?.at&&data.lastSent?.confirmedAt>failed.at;
 L.push(`元の停止原因: ${failed?.reason??failed?.event??s.reason??'記録なし'}${failed?.at?`（${time(failed.at)}）`:''}${resolved?' → その後の送信は確認済み（解決済み）':''}`,
  `処理段階: ${out?.phase??failed?.phase??'未記録'} / 送信ボタン操作: ${out?.clickAttempted===true?'押した（投稿確認とは別）':out?.clickAttempted===false?'押す前に停止':'不明'}`);
 const alertText=out?.alertText??failed?.alertText;
 if(alertText)L.push(`画面に出ていた表示: 「${alertText}」`);
 if(out?.cause||failed?.cause)L.push(`中断の内訳: ${out?.cause??failed?.cause}`);
 if(typeof (out?.tabHidden??failed?.tabHidden)==='boolean')L.push(`そのときタブは: ${(out?.tabHidden??failed?.tabHidden)?'裏側':'前面'}`);
 L.push(`見送りの内訳（新しい順・最大8件）: ${(rec.skipLog??[]).slice(0,8).map(k=>`${time(k.at)} ${k.cause}${k.alertText?`「${k.alertText.slice(0,40)}」`:''}`).join(' / ')||'なし'}`);
 if(rec.streak)L.push(`同じ原因の見送り: ${rec.streak.cause} が${rec.streak.count}回（${time(rec.streak.since)}から）`);
 if(data.lastRejectedPost)L.push(`会話上限で受け付けられなかった投稿: ${time(data.lastRejectedPost.at)}`);
 L.push('■ 送信・引継ぎ');
 L.push(last?`最後に確認できた送信: ${time(last.confirmedAt)}${last.receipt==='HUMAN_CONFIRMED_POSTED'?'（再確認した時刻）':''}${last.receipt?` / ${last.receipt}`:''}\n送信先: ${last.url}\n本文: ${head(last.prompt)}`:'最後に確認できた送信: 記録なし（更新前の投稿は復元しません）');
 L.push(`引継ぎ履歴: ${data.rolloverHistory?.length??0}件${data.rolloverHistory?.length?`（新しい順: ${[...data.rolloverHistory].reverse().slice(0,5).map(h=>`#${h.number} ${time(h.at)} ${triggerLabel(h.trigger)}`).join(' / ')}）`:''}`,ro?`移行記録: 進行中 #${ro.number} [${ro.phase}${ro.cause?' / '+ro.cause:''}] 確認${ro.verifyTries}回${ro.phase==='VERIFY'&&data.rolloverAlarm?`（次の確認 ${time(data.rolloverAlarm.scheduledTime)}）`:''} / 移行先: ${ro.newUrl??'未確定'}${ro.lastVerify?.look?`\n最後の読み直し: ${JSON.stringify(ro.lastVerify.look)}`:''}`:lr?`移行記録: 最後 #${lr.number}（${triggerLabel(lr.trigger)}） ${lr.how??''}${lr.closedOldTabs?` / 前チャットのタブ${lr.closedOldTabs}枚を閉じました（CLOSED_OLD_CHAT_TAB）`:''}`:'移行記録: なし');
 if(c.maxEffort){const e=data.attemptDetails?.outcome?.effort;L.push(`思考の強さ: 毎回最大 / 最後の送信: ${!e?'未記録':e.ok?`最大にした（${e.before??'?'} → ${e.after??'?'}）`:`最大にできなかった（${e.before??'?'}）`}`);}
 L.push('■ Git・Slack');
 L.push(!g?'Git成果: 監視の設定なし':ev?.sha?`Git成果: ${g.repo} / ${g.branch} ${ev.changed?'前回の観測から変更あり':'前回の観測から変更なし'} / 確認したcommit: ${shortSha(ev.sha)} ${ev.url} / 変化なしのまま投稿: ${z?.count??0}件（PRの更新も成果に数える）${data.backoff?` / 空回りのため送る間隔を${data.backoff.minutes}分に延長中`:''}${ev.lastCheck?.status&&ev.lastCheck.status!=='OK'?` / 直近の取得失敗 [${ev.lastCheck.status}]`:''}\n※他者の変更も含みます。案件の完成・品質の証明ではありません。`:`Git成果: ${g.repo} / ${g.branch} 未取得${ev?.lastCheck?` [${ev.lastCheck.status}]`:''}`);
 L.push(g?.stopOnPr?`指定PR: #${g.stopOnPr} ${pr?.merged?'merge済み':pr?.status==='OK'?`未merge（${pr.state}）`:'未確認'}`:'指定PR: 終了条件の指定なし');
 L.push(`Slack停止通知: ${c.slack?.enabled?'有効':'無効'} / Bot Token: ${data.hasSlackToken?'保存済み':'未保存'} / 最終結果: ${slackLine(data.lastSlack)} / 朝のまとめ: ${c.slack?.summaryTime??'なし'}`);
 L.push('■ 環境');
 if(data.lastSelfReload)L.push(`自動の読み込み直し: ${time(data.lastSelfReload.at)} ${data.lastSelfReload.from} → ${data.lastSelfReload.to}`);
 if(data.localSetup)L.push(`手元の設定ファイル: ${data.localSetup.shownId??data.localSetup.id}${data.localSetup.id?'':'（あとで再試行）'} ${time(data.localSetup.at)} / ${(data.localSetup.results??[]).map(r=>`${r.profile??JSON.stringify(r.match)} ${r.event}${r.error?`(${r.error})`:''}`).join('、')||'対象なし'}`);
 L.push(`設定画面の版: ${data.uiBuild??'未記録'} / 内部処理の版: ${data.workerBuild??'未記録'}${x.chrome?` / Chrome ${x.chrome}`:''}`);
 L.push('※投稿の確認と、Figma取得・案件実装の成功は別です。Tokenやパスワードは含みません。');
 return L.join('\n');
}
export const triggerLabel=t=>({CONVERSATION_FULL:'会話上限',CHAT_UNLOADABLE:'チャットが開けない',STUCK_ERROR:'エラー表示が消えない',FRESH_CHAT:'毎回新しいチャット',DELIVERY_FAILED:'送信が届かない',NEW_CHAT_TAB:'新しいチャットを開いた'}[t]??'手動');
const prefix=c=>`【Figma継続送信】${label(c)}`;
export function stopNotice(data,reason){
 const c=data.config??{},m=messages[reason];
 return [prefix(c),`定期送信が止まりました: ${m?m[0]:'安全のため停止しました'}`,`原因: ${reason}`,m?m[1]:'画面や選択状態を確認できません。設定画面の「結果をコピー」で診断を確認してください。',`送信先: ${c.url??'未設定'}`,`停止時刻: ${time(Date.now())}`].join('\n');
}
export function zeroOutputNotice(c,count,head){
 return [prefix(c),`${count}回送っても成果が出ていません（${c.github.repo} / ${c.github.branch} とそのPRに動きなし）。`,'ChatGPTが人の判断を待っている可能性があります。対象チャットの最新の返答を確認してください。','空回り中は送る間隔を30〜60分に延ばします（定期送信は止めません）。',`最新commit: ${shortSha(head.sha)} ${head.url}`].join('\n');
}
export function prMergedNotice(c,pr){
 return [prefix(c),`指定PR #${c.github.stopOnPr} がmergeされたため、定期送信を終了しました。`,pr.url??''].filter(Boolean).join('\n');
}
export function summaryText(data){
 const v=describe(data),s=data.state??{},c=data.config??{},ev=data.evidence;
 return [`${prefix(c)}（まとめ）`,`状態: ${v.title}`,`定期実行: ${v.schedule} / 次回予定: ${v.next}`,`送信確認済み: ${v.sent}件 / 見送り: ${v.skipped}件`,`最後に確認できた送信: ${time(data.lastSent?.confirmedAt)}`,s.pending?'⚠ 結果未確定の送信があります':'結果未確定の送信: なし',c.github?`Git: ${shortSha(ev?.sha)} / 変化なしのまま投稿 ${data.zeroOutput?.count??0}件`:'Git: 監視の設定なし'].join('\n');
}
export function rolloverNotice(c,txn,newUrl,closed){
 return [prefix(c),`新チャットへ引き継ぎました: #${txn.number}（${triggerLabel(txn.trigger)}）`,`前: ${txn.fromUrl}`,`新: ${newUrl}`,closed?`前のチャットのタブを${closed}枚閉じました。`:'',txn.continueAfter?'定期送信は続けています。':'定期送信はオフです。'].filter(Boolean).join('\n');
}
export function rolloverHumanNotice(c,txn,cause){
 return [prefix(c),`引継ぎ #${txn.number} の投稿を確認できませんでした（${cause??'不明'}）。`,'再送はしていません。設定画面の「新チャットへの引継ぎ」で確認してください。',`前: ${txn.fromUrl}`,txn.newUrl?`移行先候補: ${txn.newUrl}`:''].filter(Boolean).join('\n');
}
export function skipNotice(c,cause,entry,streak,episode){
 const m=messages[cause];
 return [prefix(c),`送信を見送っています: ${m?m[0]:cause}`,`原因: ${cause}${entry.alertText?`「${entry.alertText}」`:''}`,`同じ原因が${streak.count}回 / ${time(episode.since)}から投稿できていません`,'定期送信は止めていません。直らない場合は対象チャットを確認してください。'].join('\n');
}
// The last look at the chat: [label, tone]. Idle after a finished reply,
// idle after an error, a live stream, or a stream that stopped growing.
export function observedLabel(o){
 if(!o)return ['未確認','muted'];
 const mins=o.since?Math.round((Date.now()-o.since)/60000):null;
 return {DONE:['完了して待機中','ok'],NONE:['返答なしで待機中','ok'],ERROR:['エラーで止まっています（次の回で送り直します）','bad'],
  GENERATING:['生成中（送らずに待ちます）','accent'],STALLED:[`生成が止まっています${mins!=null?`（${mins}分伸びていません）`:''}。20分で再読み込み、40分で停止して送ります`,'warn']}[o.state]??(o.event==='IDLE_EMPTY'?['待機中（次の回に送ります）','ok']:[messages[o.event]?.[0]??o.event??'不明','muted']);
}
export function stallNotice(c,since){
 return [prefix(c),`ChatGPTの生成が ${time(since)} から1時間以上続いています。`,'拡張は送らずに見送り続けています（定期送信は止めていません）。返答が止まっている場合は対象チャットを確認してください。'].join('\n');
}
// "いま必要なこと": what a person must do now (required) or may want to do
// (advice), each with the fix. Empty when the extension needs nothing.
export function todo(data={}){
 const s=data.state??{},c=data.config??{},r=data.lastResult??{},rec=data.recovery??{},items=[];
 const code=r.reason||r.event||s.reason;
 const add=(level,title,how,action=null)=>items.push({level,title,how,action});
 if(data.versionMismatch)add('required','拡張の再読み込みが必要です','Chromeの拡張機能管理で本拡張の🔄を押し、この画面を開き直してください。未確定の送信は解除されません。');
 const v=describe(data);
 if(v.slack)add('required',v.slack.title,v.slack.help,'slack-test');
 if(data.rollover?.phase==='RECONCILE')add('required','引継ぎの投稿を確認してください','「引継ぎ」タブで、投稿があればそのチャットのURLで確認し、無ければ未投稿を確認して中止してください。再送はしません。','tab:rollover');
 else if(s.pending&&!data.rollover&&s.reason!=='RESULT_UNKNOWN_AUTO')add('required','送信結果を確認してください','対象チャットで今回の投稿の有無を確かめ、下の「未確定の送信を確認する」で投稿済みか未投稿かを選んでください。再送はしません。','recovery');
 const streak=rec.streak?.last && rec.streak.last < (data.lastSent?.confirmedAt??0) ? null : rec.streak;
 const dup=code==='MULTIPLE_TARGET_TABS'||streak?.cause==='MULTIPLE_TARGET_TABS';
 if(dup){const d=data.lastDuplicateTabs;add('required','同じチャットのタブが複数あります',`${d?`${d.count}枚（${d.windows}ウィンドウ）。位置: ${d.locations.map(l=>`ウィンドウ${l.windowId} の${l.index+1}番目${l.active?'（前面）':''}`).join(' / ')}。`:''}ボタンで1枚に片付けられます。`,'close-dups');}
 const x=data.extra??{};
 if(x.perms&&x.perms.chatgpt===false)add('required','chatgpt.com の権限がありません','「保存して定期送信を開始」を押し、表示される確認で「許可」を選んでください。権限が無いとチャットを読めず、送れません。');
 if(x.draft&&!x.draft.ok)add('required','入力欄に直すところがあります',`「送信」の入力欄を確認してください（${x.draft.code}）。開始を押すと、直す欄に移動して赤く示します。`,'tab:send');
 if(c.url&&x.targetTabs===0&&!data.rollover)add(s.enabled?'required':'advice','送信先のチャットが開いていません','送信先のチャットをChromeで1枚開いておいてください。開いていないと送れません（定期実行中は1回だけ自動で開き直します）。');
 if(x.targetTabs>1&&code!=='MULTIPLE_TARGET_TABS')add('advice','送信先のチャットが複数のタブで開いています','このままだと送れません。「重複タブを片付ける」で1枚にできます。','close-dups');
 const stopHelp={AUTH_REQUIRED:['ChatGPTにログインしてください','ChatGPTの画面でログインし直してから「定期送信を開始」を押してください（定期送信中に起きた場合は止めずに待つので、ログインすれば自動で再開します）。認証は自動操作しません。'],
  LIMIT:['利用上限で止まっています','上限が回復したら「定期送信を開始」を押してください（定期送信中に起きた場合は止めずに待つので、回復すれば自動で再開します）。'],
  DRAFT_EXISTS:['入力欄に人の下書きがあります','対象チャットの入力欄を片付けてから「定期送信を開始」を押してください。拡張は上書きしません。'],
  DRAFT_NOT_OWN:['入力欄に人の下書きがあります','対象チャットの入力欄を片付けてから「定期送信を開始」を押してください。拡張は上書きしません。'],
  CONVERSATION_FULL:['会話の長さの上限です','「引継ぎ」タブの「保存して新チャットへ引継ぐ」で引き継げます。自動引継ぎをオンにすると次からは自動です。','tab:rollover'],
  TARGET_TAB_MISSING:['対象チャットのタブがありません','送信先のチャットをChromeで1枚開いてください。'],
  PROJECT_NEW_CHAT_UNAVAILABLE:['新チャットを作れません','送信先がプロジェクト内のチャット（/g/…/c/…）か確認してください。'],
  RECONCILE_REQUIRED:['送信結果を確認してください','拡張だけでは投稿を確認できませんでした。対象チャットを見て、未確定の送信を確認してください。','recovery']};
 if(!s.enabled&&!s.pending&&stopHelp[code]){const [t,h,a]=stopHelp[code];add('required',t,h,a??null);}
 if(!s.enabled&&!s.pending&&['INSTALLED_OR_UPDATED','PRE_SEND_STOP','HUMAN_CONFIRMED_NOT_POSTED','HUMAN_CONFIRMED_POSTED','ROLLOVER_COMPLETE','ROLLOVER_ABANDONED'].includes(code)&&c.url)
  add('advice','定期送信は止まっています','続ける場合は「送信」タブで「保存して定期送信を開始」を押してください。','tab:send');
 if(data.draftBackup&&Date.now()-data.draftBackup.at<24*3600000)add('advice','拡張が消した下書きがあります',`${time(data.draftBackup.at)}に入力欄の文字（${data.draftBackup.text.length}文字）を消して送りました。必要ならコピーして戻せます。`,'copy-draft');
 // Human 2026-12-02: a full chat must not stop the run. Warn before it happens.
 if(s.enabled&&c.url&&/\/g\/g-p-[0-9a-f]{32}/.test(c.url)&&!c.rollover?.auto)add('advice','新チャット自動引継ぎがオフです','このままだと会話の長さの上限で定期送信が止まります。「引継ぎ」タブで「自動で引き継ぐ」をオンにして保存してください。','tab:rollover');
 // The message names the repository but nothing watches it: the handover
 // then carries no commit. One setting fixes it.
 {const g=!c.github&&detectGithub(`${c.alwaysText??''}\n${c.prompt??''}`);if(g)add('advice','GitHubの監視が未設定です',`本文に ${g.repo} / ${g.branch} があります。ボタン1回で監視を入れられます（定期送信は止まりません）。引継ぎ文に最新commitが入り、成果が出ないときにも気づけます。api.github.com の許可を求められたら「許可」を選んでください。`,'watch-github');}
 // A long streak of the same skip is not "nothing to do" (0.20.0).
 if(s.enabled&&streak&&streak.count>=5&&!dup)add('advice',`同じ原因の見送りが${rec.streak.count}回続いています`,`${messages[rec.streak.cause]?.[0]??rec.streak.cause}。最後に投稿できたのは ${time(data.lastSent?.confirmedAt)} です。対象チャットにエラー表示が残っていれば消してください。`);
 return items;
}
