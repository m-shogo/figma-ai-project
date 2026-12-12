import test from 'node:test';
import assert from 'node:assert/strict';
import {describe,report,todo} from '../modern/chrome/presentation.mjs';
test('existing OWNER_UNCONFIRMED state explains that no message was sent',()=>{
 const data={config:{exclusiveOwnerConfirmed:false,prompt:'慎重に進んで'},state:{enabled:false,reason:'OWNER_UNCONFIRMED',sent:0,pending:null}};
 assert.equal(describe(data).title,'送信していません');
 assert.match(describe(data).help,/未保存/);
 assert.match(report(data),/送信確認済み: 0件/);assert.match(report(data),/定期送信オフ/);
});
test('pending state overrides a prior success and never suggests retry',()=>{
 const view=describe({state:{pending:'attempt',reason:'RESULT_UNKNOWN'},lastResult:{event:'CONFIRMED'}});
 assert.equal(view.code,'RECONCILE_REQUIRED');assert.equal(view.tone,'warning');assert.match(view.help,/停止/);
});
test('copy report keeps actual sent payload distinct from current settings',()=>{
 const text=report({config:{url:'new-target',prompt:'new-prompt'},state:{sent:1},lastSent:{url:'old-target',prompt:'actual-payload',confirmedAt:0}});
 assert.match(text,/送信先（保存済み）: new-target/);assert.match(text,/送信先: old-target/);assert.match(text,/本文: 14文字「actual-payload」/);
 assert.doesNotMatch(text,/&#x20;|\\\n/);
});
test('state checks and configuration are never presented as a successful send',()=>{
 for(const event of ['IDLE_EMPTY','CONFIGURED','SCHEDULED'])assert.notEqual(describe({lastResult:{event}}).title,'送信を確認しました');
 const data={lastResult:{event:'UI_ERROR',message:'入力を確認してください'}};
 assert.match(report(data),/入力を確認してください/);
});
test('legacy pending records report missing details as unknown rather than no attempt',()=>{
 const text=report({state:{pending:'old',reason:'RECONCILE_REQUIRED',lastAttempt:0}});
 assert.match(text,/詳細未記録（投稿の有無は不明）/);
 assert.match(text,/送信ボタン操作: 不明/);
 assert.doesNotMatch(text,/結果未確定の試行: なし/);
});
test('original failure and pre-click stage survive a reconciliation message',()=>{
 const text=report({state:{pending:'x',reason:'RECONCILE_REQUIRED'},lastResult:{reason:'RECONCILE_REQUIRED'},lastFailure:{reason:'UI_TIMEOUT'},attemptDetails:{outcome:{phase:'SELECT_FIGMA',clickAttempted:false}}});
 assert.match(text,/元の停止原因: UI_TIMEOUT/);assert.match(text,/処理段階: SELECT_FIGMA/);assert.match(text,/押す前に停止/);
});
test('old worker paired with new settings is explicitly blocked',()=>{
 const data={versionMismatch:true,uiBuild:'0.2.1',state:{pending:'old',reason:'UI_TIMEOUT'}};
 assert.equal(describe(data).code,'VERSION_MISMATCH');
 assert.match(report(data),/内部処理の版: 未記録/);
 assert.match(describe(data).help,/未確定の送信は解除されません/);
});
test('posted reconciliation explains that the time is the re-check time and failures keep the hold',()=>{
 const done=describe({state:{sent:1,pending:null},lastResult:{event:'HUMAN_CONFIRMED_POSTED'}});
 assert.match(done.help,/再確認した時刻/);assert.match(done.help,/定期送信はオフ/);
 const text=report({state:{sent:1},lastSent:{url:'u',prompt:'p',confirmedAt:0,receipt:'HUMAN_CONFIRMED_POSTED'}});
 assert.match(text,/再確認した時刻/);
 const miss=describe({state:{pending:'x',reason:'POSTED_NOT_FOUND'},lastResult:{event:'STOPPED',reason:'POSTED_NOT_FOUND'}});
 assert.equal(miss.code,'POSTED_NOT_FOUND');assert.equal(miss.tone,'warning');assert.match(miss.help,/再送せず/);
});
test('いま必要なこと lists only what a person must do, with the fix, and stays empty during automatic checks',async()=>{

 assert.deepEqual(todo({state:{enabled:true,pending:'p',reason:'RESULT_UNKNOWN_AUTO'},config:{url:'u'}}),[],'no human action while the extension re-checks');
 const auth=todo({state:{enabled:false,reason:'AUTH_REQUIRED'},lastResult:{event:'STOPPED',reason:'AUTH_REQUIRED'},config:{url:'u'}});
 assert.equal(auth[0].level,'required');assert.match(auth[0].how,/ログイン/);
 const dup=todo({state:{enabled:true,reason:'MULTIPLE_TARGET_TABS'},lastResult:{event:'SKIPPED',reason:'MULTIPLE_TARGET_TABS'},lastDuplicateTabs:{count:2,windows:1,locations:[{windowId:4,index:0,active:true},{windowId:4,index:2,active:false}]},config:{url:'u'}});
 assert.equal(dup[0].action,'close-dups');assert.match(dup[0].how,/3番目/);
 const streak=todo({state:{enabled:true,reason:'TRANSIENT_PAGE_ERROR'},recovery:{streak:{cause:'TRANSIENT_PAGE_ERROR',count:5,since:0}},lastSent:{confirmedAt:0},config:{url:'u'}});
 assert.equal(streak[0].level,'advice');assert.match(streak[0].title,/5回/);
 const four=todo({state:{enabled:true},recovery:{streak:{cause:'BUSY',count:4,since:0}},config:{url:'u'}});
 assert.deepEqual(four,[]);
 const slack=todo({state:{enabled:true},config:{url:'u',slack:{enabled:true}},lastSlack:{status:'PERMISSION_MISSING',stage:'SETTINGS',at:0}});
 assert.equal(slack[0].title,'Slack通知が届いていません');assert.match(slack[0].how,/サイト権限/);
 const updated=todo({state:{enabled:false,reason:'INSTALLED_OR_UPDATED'},config:{url:'u'}});
 assert.equal(updated[0].level,'advice');assert.equal(updated[0].action,'tab:send');
});
test('the shared diagnosis starts with what to do and says which permission, tab or field is the problem',async()=>{

 const base={config:{url:'https://chatgpt.com/c/x',prompt:'p',intervalMinutes:10},state:{enabled:true},uiBuild:'1',workerBuild:'1'};
 const noPerm={...base,extra:{perms:{chatgpt:false,slack:false,github:false},draft:{ok:true}}};
 assert.match(todo(noPerm)[0].title,/chatgpt\.com の権限/);assert.match(report(noPerm),/chatgpt\.com 未許可/);
 const noTab={...base,extra:{perms:{chatgpt:true},targetTabs:0}};
 assert.equal(todo(noTab)[0].level,'required');assert.match(report(noTab),/送信先のタブ: 0枚（開いていないので送れません）/);
 const twoTabs={...base,extra:{perms:{chatgpt:true},targetTabs:2}};
 assert.equal(todo(twoTabs)[0].action,'close-dups');
 const badDraft={...base,state:{enabled:false},extra:{draft:{ok:false,code:'TARGET_INVALID'},draftUrl:'送信先：abc'}};
 const r=report(badDraft);
 assert.match(r,/入力欄のチェック: NG（TARGET_INVALID）/);assert.match(r,/送信先（入力欄・未保存）: 送信先：abc/);
 assert.ok(r.indexOf('■ いま必要なこと')<r.indexOf('■ 状態'),'what to do comes first');
 const fail={...base,lastFailure:{reason:'TRANSIENT_PAGE_ERROR',phase:'PREFLIGHT',alertText:'Message delivery timed out',tabHidden:true,at:0}};
 assert.match(report(fail),/画面に出ていた表示: 「Message delivery timed out」/);assert.match(report(fail),/そのときタブは: 裏側/);
 assert.doesNotMatch(report({...base,hasSlackToken:true}),/xox/);
});
test('a running project chat without auto-rollover gets a warning before it fills up',()=>{
 const url='https://chatgpt.com/g/g-p-0123456789abcdef0123456789abcdef-x/c/11111111-1111-4111-8111-111111111111';
 const off=todo({state:{enabled:true},config:{url,rollover:{auto:false}}});
 assert.ok(off.some(i=>i.title.includes('自動引継ぎがオフ')));
 const on=todo({state:{enabled:true},config:{url,rollover:{auto:true}}});
 assert.ok(!on.some(i=>i.title.includes('自動引継ぎがオフ')));
});
test('the handover heading uses the project slug instead of "案件名なし"',async()=>{
 const {buildInitialText,label}=await import('../modern/chrome/policy.mjs');
 const url='https://chatgpt.com/g/g-p-0123456789abcdef0123456789abcdef-figma-ai-project/c/11111111-1111-4111-8111-111111111111';
 const t=buildInitialText({number:2,config:{url,prompt:'本文'},evidence:null,fromUrl:url});
 assert.match(t,/^#2 figma-ai-project\n/);assert.doesNotMatch(t,/案件名なし/);
 assert.equal(label({url}),'figma-ai-project');assert.equal(label({url,projectName:'JWSNJ'}),'JWSNJ');
 assert.match(buildInitialText({number:3,config:{url:'https://chatgpt.com/c/x',prompt:'本文'},fromUrl:'u'}),/^#3\n/);
});
test('idle chats read as waiting, resolved stops say so, and an unwatched GitHub repo in the message is suggested',async()=>{
 const {observedLabel}=await import('../modern/chrome/presentation.mjs');
 assert.equal(observedLabel({event:'IDLE_EMPTY',state:null})[0],'待機中（次の回に送ります）');
 const r=report({state:{enabled:true,sent:1,skipped:0},config:{url:'u',prompt:'x'},lastFailure:{reason:'CONVERSATION_FULL',at:1},lastSent:{confirmedAt:2,url:'u',prompt:'x'}});
 assert.match(r,/解決済み/);
 const items=todo({state:{enabled:true},config:{url:'u',prompt:'対象：GitHub m-shogo/figma-ai-project / so / x'}});
 assert.ok(items.some(i=>i.title==='GitHubの監視が未設定です'&&i.action==='watch-github'));
 assert.ok(!todo({state:{enabled:true},config:{url:'u',prompt:'GitHub o/r / so',github:{repo:'o/r',branch:'so'}}}).some(i=>i.title==='GitHubの監視が未設定です'));
});
test('the report names why each handover happened',()=>{
 const r=report({state:{enabled:true,sent:2,skipped:0},config:{url:'u',prompt:'x'},rolloverHistory:[{number:2,at:1,trigger:'NEW_CHAT_TAB'},{number:3,at:2,trigger:'CONVERSATION_FULL'}],lastRollover:{number:3,trigger:'CONVERSATION_FULL',how:'RECEIPT_CONFIRMED'}});
 assert.match(r,/#3（会話上限）/);assert.match(r,/#2 .*新しいチャットを開いた/);
});
