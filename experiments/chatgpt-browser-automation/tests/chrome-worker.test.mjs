// Exercises the actual service-worker message API with an in-memory Chrome API.
// No browser UI simulation or live-send claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CONNECTOR,initialState,validateConfig,normalizeText,normalizeChatUrl,cleanPrompt,composeMessage,recoveredDue,nextZeroOutput,nextSummaryAt,chatNumberOf,buildInitialText,DEFAULT_INITIAL_PROMPT} from '../modern/chrome/policy.mjs';
import {report,describe} from '../modern/chrome/presentation.mjs';
const config={version:1,url:'https://chatgpt.com/c/00000000-0000-0000-0000-000000000000',connector:CONNECTOR,prompt:'慎重に進んで',intervalMinutes:60,owner:'this-mac',exclusiveOwnerConfirmed:true};
async function harness({outcome='CONFIRMED',state=initialState(),probe='IDLE_EMPTY',verify={event:'POSTED_VERIFIED',turnKey:'k-new'},stored={},alarmPresent=state.enabled,configPatch={},granted=true,net=defaultNet(),initial=()=>({event:'CONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT',newUrl:NEW_URL,turnKey:'t-init'}),verifyInitial=()=>({event:'INITIAL_VERIFIED',newUrl:NEW_URL,turnKey:'t-init'}),extraTabs=[],draftState={event:'DRAFT_STATE',composer:true,empty:true,ownDraft:false},readImage=()=>({event:'IMAGE_NOT_FOUND'}),download=()=>'complete'}={}){
  const db={config:{...structuredClone(config),...structuredClone(configPatch)},state:structuredClone(state),...structuredClone(stored)};
  let listener,alarmListener,alarm=alarmPresent?{when:Date.now()+3600000}:null,calls=0,verifies=0,ready,release;
  const alarms={};let nextTab=100;const icons=[];let tabListener=null;
  const tabs=[{id:1,url:db.config.url,status:'complete'},...structuredClone(extraTabs)];
  const removed=[],created=[],initialCalls=[],verifyCalls=[],reloads=[],modes=[],downloads=[];let probes=0,verifyPostedArgs=[];
  const entered=new Promise(resolve=>ready=resolve);
  const hold=new Promise(resolve=>release=resolve);
  globalThis.chrome={
    // Like Chrome: only the requested keys come back.
    storage:{local:{get:async keys=>{const all=structuredClone(db);if(keys==null)return all;const list=typeof keys==='string'?[keys]:keys;return Object.fromEntries(list.filter(k=>k in all).map(k=>[k,all[k]]));},set:async values=>Object.assign(db,structuredClone(values)),remove:async k=>{for(const x of Array.isArray(k)?k:[k])delete db[x];}}},
    permissions:{contains:async()=>granted},
    downloads:{download:async o=>{downloads.push(o);return downloads.length;},search:async({id})=>{const st=download(id);return st?[{id,state:st,error:st==='interrupted'?'FILE_FAILED':undefined}]:[];}},
    notifications:{create:async(id,o)=>{(globalThis.__notes??=[]).push({id,...o});},clear:async()=>{},onClicked:{addListener(){}}},
    action:{setBadgeText:async()=>{},setIcon:async x=>{icons.push(x.path[16]);},setTitle:async()=>{},onClicked:{addListener(){}}},
    tabs:{query:async()=>structuredClone(tabs),
      create:async({url})=>{const t={id:nextTab++,url,status:'complete'};tabs.push(t);created.push(url);return structuredClone(t);},
      get:async id=>{const t=tabs.find(x=>x.id===id);if(!t)throw Error('No tab');return structuredClone(t);},
      update:async(id,{url})=>{const t=tabs.find(x=>x.id===id);t.url=url;return structuredClone(t);},
      onUpdated:{addListener(fn){tabListener=fn;}},
      reload:async id=>{reloads.push(id);},
      remove:async id=>{const i=tabs.findIndex(x=>x.id===id);if(i>=0)tabs.splice(i,1);removed.push(id);}},
    alarms:{get:async(n='figma-continuation')=>n==='figma-continuation'?alarm:alarms[n]??undefined,clear:async(n='figma-continuation')=>{if(n==='figma-continuation')alarm=null;else delete alarms[n];},create:async(n,a)=>{if(n==='figma-continuation')alarm=a;else alarms[n]=a;},onAlarm:{addListener(fn){alarmListener=fn;}}},
    scripting:{executeScript:async ({args})=>{
      modes.push(args[0].mode);
      if(args[0].mode==='probe'){probes++;const p=typeof probe==='function'?probe(probes):probe;return [{result:typeof p==='string'?{event:p}:p}];}
      if(args[0].mode==='draft-state')return [{result:draftState}];
      if(args[0].mode==='read-image')return [{result:readImage()}];
      if(args[0].mode==='clear-own-draft')return [{result:{event:'CLEARED_OWN_DRAFT'}}];
      if(args[0].mode==='clear-initial-draft')return [{result:globalThis.__clearInitial??{event:'CLEARED_DRAFT',ownDraft:false,backup:'前に打った文'}}];
      if(args[0].mode==='clear-draft')return [{result:{event:'CLEARED_DRAFT',ownDraft:false,backup:'人が書いた途中の文'}}];
      if(args[0].mode==='stop-generation')return [{result:{event:'STOP_CLICKED'}}];
      if(args[0].mode==='verify-posted'){verifies++;verifyPostedArgs.push(args[0]);return [{result:typeof verify==='function'?verify(verifies):verify}];}
      if(args[0].mode==='verify-initial'){verifyCalls.push(args[0]);return [{result:verifyInitial(verifyCalls.length)}];}
      if(args[0].mode==='send-initial'){initialCalls.push(args[0]);assert.equal(db.state.pending,args[0].attempt,'rollover intent persisted before UI');const r=initial(args[0]);if(r.clickAttempted&&r.newUrl){const t=tabs.find(x=>x.url.endsWith('/project'));if(t)t.url=r.newUrl;}return [{result:r}];}
      const own=db[(args[0].ns??'')+'state'];
      calls++;assert.ok(own.pending,'intent must be persisted before any UI send');
      if(outcome==='HOLD'){ready();await hold;return [{result:{event:db[(args[0].ns??'')+'state'].reason==='ATTEMPTING'?'CONFIRMED':'CANCELLED'}}];}
      return [{result:typeof outcome==='string'?{event:outcome}:outcome}];
    }},
    runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener(fn){listener=fn;}},onStartup:{addListener(){}},onInstalled:{addListener(fn){globalThis.__onInstalled=fn;}}}
  };
  globalThis.fetch=net.fetch;
  await import('../modern/chrome/worker.mjs?run='+crypto.randomUUID());
  const message=msg=>new Promise(resolve=>listener(msg,{id:'test',url:'chrome-extension://test/popup.html',tab:{id:2}},resolve));
  await message({action:'status'}); // Wait for startup recovery.
  const fireAlarm=async(name='figma-continuation')=>{alarmListener({name});await message({action:'status'});};
  // Let the listener queue its work before the status read that waits behind it.
  const tabLoaded=async tab=>{tabListener?.(tab.id,{status:'complete'},tab);await new Promise(r=>setTimeout(r,20));await message({action:'status'});};
  return {db,net,message,fireAlarm,tabLoaded,icons,reloads,modes,downloads,verifyPostedArgs,get probes(){return probes;},tabs,removed,created,initialCalls,verifyCalls,alarms,get alarm(){return alarm;},get calls(){return calls;},get verifies(){return verifies;},entered,release,rejects:sender=>listener({action:'once'},sender,()=>{throw Error('Unexpected reply');})===false};
}
// In-memory Slack / GitHub. Records every request; never touches the network.
// Like the GitHub contents API: base64 wrapped every 60 characters, with the byte size.
function queueBody(assets,extra={}){
 const bytes=Buffer.from(JSON.stringify({executionScope:'candidate-only',assets,...extra}));
 return {encoding:'base64',size:bytes.length,content:bytes.toString('base64').replace(/(.{60})/g,'$1\n')};
}
function defaultNet({sha=()=>'a'.repeat(40),merged=false,slack='ok'}={}){
  const net={requests:[],sha,merged,slack};
  net.fetch=async(url,init={})=>{
    net.requests.push({url,init});
    const json=body=>({status:200,json:async()=>body});
    if(url.includes('conversations.open'))return net.slack==='throw'?Promise.reject(Error('offline')):json(net.slack==='ok'?{ok:true,channel:{id:'D1'}}:{ok:false,error:net.slack});
    if(url.includes('chat.postMessage'))return json({ok:true});
    if(url.includes('/commits/')){const s=net.sha();return json({sha:s,html_url:'https://github.com/o/r/commit/'+s,commit:{committer:{date:'2026-12-01T00:00:00Z'}}});}
    if(url.includes('/pulls/'))return json({state:net.merged?'closed':'open',merged:net.merged,html_url:'https://github.com/o/r/pull/7'});
    return {status:404,json:async()=>({})};
  };
  net.posts=()=>net.requests.filter(r=>r.url.includes('chat.postMessage')).map(r=>JSON.parse(r.init.body).text);
  return net;
}
const TOKEN='xoxb-test-0000000000-secret';
const GP='g-p-0123456789abcdef0123456789abcdef';
const OLD_URL=`https://chatgpt.com/g/${GP}-example/c/11111111-1111-4111-8111-111111111111`;
const NEW_URL=`https://chatgpt.com/g/${GP}-example/c/22222222-2222-4222-8222-222222222222`;
const projectConfig={url:OLD_URL,projectName:'案件A',rollover:{auto:true,closeOldTab:true,initialPrompt:'【新しいチャットへの引継ぎ】\nテスト'}};
const notifyConfig={projectName:'案件A',slack:{enabled:true,userId:'U0123ABCD',summaryTime:null},github:{repo:'o/r',branch:'so',stopOnPr:null}};
test('confirmed receipt persists and immediate/manual duplicate cannot send',async()=>{
  const h=await harness();assert.equal((await h.message({action:'once'})).event,'CONFIRMED');
  assert.equal(h.db.state.sent,1);assert.equal(h.db.state.pending,null);
  assert.equal((await h.message({action:'once'})).event,'NOT_DUE');assert.equal(h.calls,1);
  assert.equal(h.db.lastSent.prompt,config.prompt);
  assert.equal(h.db.lastSent.url,config.url);
  assert.equal(h.db.lastSent.receipt,'USER_MESSAGE_CONFIRMED');
  await h.message({action:'configure',config:{...config,url:config.url.replace('00000000-','11111111-')}});
  assert.equal(h.db.lastSent.url,config.url,'changing settings must not rewrite the sent record');
});
test('uncertain receipt survives worker restart and config cannot erase it',async()=>{
  const h=await harness({outcome:'RESULT_UNKNOWN'});await h.message({action:'once'});
  assert.equal(h.db.lastSent,undefined,'uncertain send must never create a confirmed receipt');
  assert.equal(h.db.lastResult.reason,'RESULT_UNKNOWN');
  assert.equal(h.db.state.enabled,false);assert.ok(h.db.state.pending);
  const next=await harness({state:h.db.state});
  await next.message({action:'once'});await next.message({action:'configure',config});
  assert.ok(next.db.state.pending);assert.equal(next.calls,0);
});
test('emergency stop is handled while a send is pending',async()=>{
  const h=await harness({outcome:'HOLD',state:{...initialState(),enabled:true}});
  const running=h.message({action:'once'});await h.entered;
  assert.equal((await h.message({action:'stop'})).event,'STOPPED');
  assert.equal(h.db.state.enabled,false);h.release();await running;
  assert.equal(h.db.state.enabled,false);assert.equal(h.db.state.sent,0);assert.ok(h.db.state.pending);
});
test('busy skips and schedules future time; unconfirmed owner never reaches UI',async()=>{
  const h=await harness({probe:'BUSY',state:{...initialState(),enabled:true}});
  assert.equal((await h.message({action:'once'})).event,'BUSY');assert.equal(h.db.state.skipped,1);assert.equal(h.calls,0);
  const other=await harness();other.db.config.exclusiveOwnerConfirmed=false;
  assert.equal((await other.message({action:'once'})).reason,'OWNER_UNCONFIRMED');assert.equal(other.calls,0);
});
test('only the extension settings page may invoke worker actions',async()=>{
  const h=await harness();
  assert.ok(h.rejects({id:'test',url:config.url,tab:{id:1}}));
  assert.ok(h.rejects({id:'another-extension',url:'chrome-extension://test/popup.html'}));
  assert.ok(h.rejects({id:'test',url:'chrome-extension://test/unexpected.html'}));
  assert.equal(h.calls,0);
});
test('legacy pending failure is preserved when startup requires reconciliation',async()=>{
 const h=await harness({state:{...initialState(),pending:'old-attempt',reason:'UI_TIMEOUT',lastAttempt:0}});
 assert.equal(h.db.lastFailure.reason,'UI_TIMEOUT');
 assert.equal(h.db.state.reason,'RECONCILE_REQUIRED');
 const result=await h.message({action:'status'});
 assert.equal(result.workerBuild,'0.20.5');
 assert.equal(h.calls,0);
});
test('human reconciliation matches the attempt and releases only its unsent cooldown without sending',async()=>{
 const s={...initialState(),pending:'old',reason:'UI_TIMEOUT',lastAttempt:1,nextDue:999999};
 const h=await harness({state:s});
 const bad=await h.message({action:'reconcile-not-posted',expectedAttempt:'wrong',confirmed:true});
 assert.equal(bad.reason,'RECONCILE_REQUIRED');assert.equal(h.db.state.pending,'old');
 const ok=await h.message({action:'reconcile-not-posted',expectedAttempt:'old',confirmed:true});
 assert.equal(ok.event,'HUMAN_CONFIRMED_NOT_POSTED');assert.equal(h.db.state.pending,null);
 assert.equal(h.db.state.nextDue,null);assert.equal(h.db.lastResolution.clearedCooldown,s.nextDue);assert.equal(h.db.state.enabled,false);assert.equal(h.calls,0);
 assert.equal(h.db.lastResolution.attempt,'old');assert.equal(h.db.lastFailure.reason,'UI_TIMEOUT');
});
test('already resolved unposted attempt can be retried without waiting for a failed-send cooldown',async()=>{
 const at=Date.now()-1000;
 const h=await harness({state:{...initialState(),lastAttempt:at,nextDue:Date.now()+3600000},stored:{lastResolution:{at:at+100,attempt:'old',outcome:'HUMAN_CONFIRMED_NOT_POSTED'}}});
 assert.equal(h.db.state.nextDue,null);assert.equal(h.calls,0);
 assert.equal((await h.message({action:'once'})).event,'CONFIRMED');
 assert.equal((await h.message({action:'once'})).event,'NOT_DUE','old resolution cannot bypass a new successful send');
 assert.equal(h.calls,1);
});
test('unresolved, stale resolution and confirmed sends retain cooldown',async()=>{
 const at=Date.now()-1000,nextDue=Date.now()+3600000;
 for(const stored of [{},{lastResolution:{at:at-1,attempt:'old',outcome:'HUMAN_CONFIRMED_NOT_POSTED'}},{lastResolution:{at:at+100,attempt:'old',outcome:'HUMAN_CONFIRMED_NOT_POSTED'},attemptDetails:{attempt:'new'}},{lastResolution:{at:at+100,attempt:'old',outcome:'HUMAN_CONFIRMED_NOT_POSTED'},lastSent:{confirmedAt:at+10}}]){
  const h=await harness({state:{...initialState(),lastAttempt:at,nextDue},stored});
  assert.equal(h.db.state.nextDue,nextDue);assert.equal((await h.message({action:'once'})).event,'NOT_DUE');assert.equal(h.calls,0);
 }
});
test('adapter proof of a pre-click failure clears pending without retry or draft mutation',async()=>{
 const h=await harness({outcome:{event:'UI_TIMEOUT',phase:'SELECT_FIGMA',clickAttempted:false}});
 assert.equal((await h.message({action:'once'})).event,'PRE_SEND_STOP');
 assert.equal(h.db.state.pending,null);assert.equal(h.db.state.nextDue,null);assert.equal(h.db.state.enabled,false);
 assert.equal(h.db.state.sent,0);assert.equal(h.calls,1);assert.equal(h.db.lastFailure.phase,'SELECT_FIGMA');
 assert.equal(h.db.lastResolution.outcome,'ADAPTER_CONFIRMED_NOT_CLICKED');
});
test('old pre-click outcome is only reconciled when it matches the pending attempt',async()=>{
 const s={...initialState(),pending:'old',reason:'UI_TIMEOUT',lastAttempt:1,nextDue:99999};
 const d={attempt:'old',outcome:{event:'UI_TIMEOUT',phase:'SELECT_FIGMA',clickAttempted:false}};
 const h=await harness({state:s,stored:{attemptDetails:d}});
 assert.equal(h.db.state.pending,null);assert.equal(h.calls,0);
 const other=await harness({state:s,stored:{attemptDetails:{...d,attempt:'different'}}});
 assert.equal(other.db.state.pending,'old');assert.equal(other.calls,0);
});

test('multi-line prompts up to 20000 chars and 10-60 minute intervals are the only accepted settings',()=>{
 const ok=[{prompt:'【見出し】\n本文1行目\n\n本文2行目'},{prompt:'a'.repeat(20000)},{intervalMinutes:10},{intervalMinutes:30},{intervalMinutes:60}];
 for(const patch of ok)assert.doesNotThrow(()=>validateConfig({...config,...patch}));
 const bad=[[{prompt:''},'PROMPT_INVALID'],[{prompt:' \n\t '},'PROMPT_INVALID'],[{prompt:'a'.repeat(20001)},'PROMPT_INVALID'],[{prompt:1},'PROMPT_INVALID'],[{intervalMinutes:9},'INTERVAL_INVALID'],[{intervalMinutes:61},'INTERVAL_INVALID'],[{intervalMinutes:12.5},'INTERVAL_INVALID']];
 for(const [patch,code] of bad)assert.throws(()=>validateConfig({...config,...patch}),new RegExp(code));
});
test('project chat URLs are accepted while other paths and decorations are rejected',()=>{
 const id='12345678-90ab-cdef-1234-567890abcdef',gp='g-p-0123456789abcdef0123456789abcdef';
 for(const url of [`https://chatgpt.com/c/${id}`,`https://chatgpt.com/g/${gp}-example/c/${id}`,`https://chatgpt.com/g/${gp}/c/${id}`])
  assert.doesNotThrow(()=>validateConfig({...config,url}),url);
 for(const url of [`https://chatgpt.com/g/${gp}-example/project`,`https://chatgpt.com/g/${gp}-example/c/${id}?model=x`,`https://chatgpt.com/g/${gp}-x/c/${id}#a`,`https://chatgpt.com/g/g-abc/c/${id}`,`https://chatgpt.com/c/not-a-chat-id-000000000000000000000`,`https://example.com/c/${id}`])
  assert.throws(()=>validateConfig({...config,url}),/TARGET_INVALID/,url);
});
test('pasted chat URLs with a trailing slash, query, fragment or no scheme are reduced to the chat URL',()=>{
 const want='https://chatgpt.com/g/g-p-0123456789abcdef0123456789abcdef-example/c/12345678-90ab-cdef-1234-567890abcdef';
 for(const raw of [want,' '+want+' ',want+'/',want+'?model=gpt-5',want+'#x','chatgpt.com/g/g-p-0123456789abcdef0123456789abcdef-example/c/12345678-90ab-cdef-1234-567890abcdef','送信先：'+want,'これ見て '+want+' よろしく','「'+want+'」'])
  assert.equal(normalizeChatUrl(raw),want,raw);
 assert.doesNotThrow(()=>validateConfig({...config,url:normalizeChatUrl(want+'?model=gpt-5')}));
 for(const raw of ['https://example.com/c/12345678-90ab-cdef-1234-567890abcdef','https://chatgpt.com/g/g-p-0123456789abcdef0123456789abcdef/project'])
  assert.throws(()=>validateConfig({...config,url:normalizeChatUrl(raw)}),/TARGET_INVALID/);
});
test('rendered text comparison folds only whitespace, never real characters',()=>{
 assert.equal(normalizeText('Figma 【見出し】\n\n本文1行目\n本文2行目 '),normalizeText('Figma 【見出し】 本文1行目 本文2行目'));
 assert.notEqual(normalizeText('Figma 本文A'),normalizeText('Figma 本文B'));
});
test('a recreated missing alarm keeps the saved deadline instead of pushing it back',async()=>{
 const nextDue=Date.now()+5*60000;
 const h=await harness({state:{...initialState(),enabled:true,nextDue,reason:'SCHEDULED'},alarmPresent:false});
 assert.equal(h.db.state.nextDue,nextDue,'wake-up must not move nextDue to now + interval');
 assert.equal(h.db.state.reason,'ALARM_RECOVERED');assert.equal(h.alarm.when,nextDue);
 assert.equal(recoveredDue({nextDue:null},1000,10),1000+600000);
});
test('an alarm that fires before the deadline re-arms instead of ending the schedule',async()=>{
 const nextDue=Date.now()+5*60000;
 const h=await harness({state:{...initialState(),enabled:true,nextDue,reason:'SCHEDULED'}});
 await h.fireAlarm();
 assert.equal(h.calls,0);assert.equal(h.db.state.enabled,true);
 assert.ok(h.alarm,'alarm must exist after an early wake-up');assert.equal(h.alarm.when,nextDue);
});
test('a due alarm sends once and schedules the next interval',async()=>{
 const h=await harness({state:{...initialState(),enabled:true,nextDue:Date.now()-1000,reason:'SCHEDULED'}});
 await h.fireAlarm();
 assert.equal(h.calls,1);assert.equal(h.db.state.sent,1);assert.equal(h.db.state.enabled,true);
 assert.ok(h.alarm.when>=Date.now()+59*60000);assert.equal(h.db.lastSent.turnKey,null);
});
test('posted reconciliation re-checks the page once, counts the send and keeps the schedule off',async()=>{
 const s={...initialState(),pending:'p1',reason:'RESULT_UNKNOWN',lastAttempt:Date.now()-60000,nextDue:Date.now()+3000000};
 const h=await harness({state:s,stored:{attemptDetails:{at:s.lastAttempt,url:config.url,connector:CONNECTOR,prompt:'実際に送った本文',attempt:'p1',outcome:{event:'RESULT_UNKNOWN',clickAttempted:true}}}});
 assert.equal((await h.message({action:'reconcile-posted',expectedAttempt:'wrong',confirmed:true})).reason,'RECONCILE_REQUIRED');
 assert.equal((await h.message({action:'reconcile-posted',expectedAttempt:'p1',confirmed:false})).reason,'RECONCILE_REQUIRED');
 assert.equal(h.verifies,0);assert.equal(h.db.state.pending,'p1');
 const ok=await h.message({action:'reconcile-posted',expectedAttempt:'p1',confirmed:true});
 assert.equal(ok.event,'HUMAN_CONFIRMED_POSTED');assert.equal(h.verifies,1);assert.equal(h.calls,0,'never resend');
 assert.equal(h.db.state.pending,null);assert.equal(h.db.state.sent,1);assert.equal(h.db.state.enabled,false);
 assert.equal(h.db.state.nextDue,s.nextDue,'cooldown from the landed attempt stays');
 assert.equal(h.db.lastSent.receipt,'HUMAN_CONFIRMED_POSTED');assert.equal(h.db.lastSent.prompt,'実際に送った本文');
 assert.equal(h.db.lastSent.attemptedAt,s.lastAttempt);assert.equal(h.db.lastSent.turnKey,'k-new');
 assert.equal((await h.message({action:'reconcile-posted',expectedAttempt:'p1',confirmed:true})).reason,'RECONCILE_REQUIRED','only once');
 assert.equal(h.db.state.sent,1);
});
test('posted reconciliation that cannot find the post keeps the pending attempt',async()=>{
 const s={...initialState(),pending:'p2',reason:'RESULT_UNKNOWN',lastAttempt:Date.now()-60000,nextDue:Date.now()+3000000};
 const h=await harness({state:s,verify:{event:'POSTED_NOT_FOUND'}});
 const r=await h.message({action:'reconcile-posted',expectedAttempt:'p2',confirmed:true});
 assert.equal(r.reason,'POSTED_NOT_FOUND');assert.equal(h.db.state.pending,'p2');assert.equal(h.db.state.sent,0);
 assert.equal(h.db.lastSent,undefined);assert.equal(h.calls,0);
});
test('confirmed sends store the new turn key as receipt evidence',async()=>{
 const h=await harness({outcome:{event:'CONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT',turnKey:'turn-42'}});
 await h.message({action:'once'});assert.equal(h.db.lastSent.turnKey,'turn-42');
});

test('status, reports and stored config never carry the Slack token',async()=>{
 const h=await harness({configPatch:notifyConfig});
 assert.equal((await h.message({action:'set-slack-token',token:TOKEN})).event,'SLACK_TOKEN_SAVED');
 const status=await h.message({action:'status'});
 assert.equal(status.hasSlackToken,true);assert.doesNotMatch(JSON.stringify(status),/xoxb|secret/);
 assert.doesNotMatch(report(status),/xoxb|secret/);
 assert.throws(()=>validateConfig({...config,slack:{...notifyConfig.slack,token:TOKEN}}),/SLACK_INVALID/);
});
test('an invalid token is reported without stopping a running schedule',async()=>{
 const h=await harness({state:{...initialState(),enabled:true,nextDue:Date.now()+600000,reason:'SCHEDULED'}});
 assert.equal((await h.message({action:'set-slack-token',token:'not-a-token'})).event,'SLACK_TOKEN_INVALID');
 assert.equal(h.db.state.enabled,true);assert.equal(h.db.slackToken,undefined);
});
test('slack test separates missing permission, network, Slack errors and acceptance without resending',async()=>{
 const cases=[[{granted:false},'PERMISSION_MISSING','SETTINGS'],[{net:defaultNet({slack:'throw'})},'NETWORK_OR_RESPONSE_ERROR','OPEN_DM'],[{net:defaultNet({slack:'invalid_auth'})},'SLACK_ERROR','OPEN_DM'],[{},'ACCEPTED','POST_MESSAGE']];
 for(const [opts,status,stage] of cases){
  const h=await harness({configPatch:notifyConfig,stored:{slackToken:TOKEN},...opts});
  const r=await h.message({action:'slack-test'});
  assert.equal(r.status,status);assert.equal(r.stage,stage);assert.equal(h.db.lastSlack.status,status);
  assert.ok(h.net.requests.filter(q=>q.url.includes('conversations.open')).length<=1,'no automatic resend');
  for(const q of h.net.requests)if(q.init.headers?.Authorization)assert.equal(q.init.headers.Authorization,'Bearer '+TOKEN);
  for(const q of h.net.requests)assert.doesNotMatch(q.url,/xoxb/,'token never goes into a URL');
 }
 const off=await harness({configPatch:{slack:{...notifyConfig.slack}}});
 assert.equal((await off.message({action:'slack-test'})).status,'NOT_CONFIGURED');
});
test('three posts without a branch move send one zero-output notice; a move resets the streak',async()=>{
 let sha='a'.repeat(40);const net=defaultNet({sha:()=>sha});
 const h=await harness({configPatch:notifyConfig,stored:{slackToken:TOKEN},net});
 const send=async()=>{h.db.state.nextDue=null;assert.equal((await h.message({action:'once'})).event,'CONFIRMED');};
 await send();await send();assert.equal(h.net.posts().length,0);assert.equal(h.db.zeroOutput.count,2);
 await send();assert.equal(h.net.posts().length,1);assert.match(h.net.posts()[0],/3回送っても成果が出ていません/);assert.match(h.net.posts()[0],/案件A/);
 await send();assert.equal(h.net.posts().length,1,'notify once per streak');assert.equal(h.db.zeroOutput.count,4);
 sha='b'.repeat(40);await send();assert.equal(h.db.zeroOutput.count,1);assert.equal(h.db.evidence.changed,true);
 assert.equal(h.db.evidence.sha,sha);assert.equal(h.db.state.enabled,false);
});
test('a failed GitHub read is recorded but never blocks or fails the send',async()=>{
 const h=await harness({configPatch:notifyConfig,granted:false});
 assert.equal((await h.message({action:'once'})).event,'CONFIRMED');
 assert.equal(h.db.evidence.lastCheck.status,'PERMISSION_MISSING');assert.equal(h.db.state.sent,1);
});
test('a merged stop-condition PR ends the schedule after the post and notifies',async()=>{
 const net=defaultNet({merged:true});
 const h=await harness({configPatch:{...notifyConfig,github:{...notifyConfig.github,stopOnPr:7}},stored:{slackToken:TOKEN},net,state:{...initialState(),enabled:true,nextDue:Date.now()-1000,reason:'SCHEDULED'}});
 await h.fireAlarm();
 assert.equal(h.db.state.sent,1);assert.equal(h.db.state.enabled,false);assert.equal(h.db.state.reason,'PR_MERGED');
 assert.equal(h.alarm,null);assert.equal(h.db.lastResult.reason,'PR_MERGED');assert.match(h.net.posts().at(-1),/#7/);
});
test('an unattended login problem is reported to Slack at once and keeps the schedule; a user stop is not reported',async()=>{
 const h=await harness({configPatch:notifyConfig,stored:{slackToken:TOKEN},probe:'AUTH_REQUIRED',state:{...initialState(),enabled:true,nextDue:Date.now()-1000,reason:'SCHEDULED'}});
 await h.fireAlarm();
 assert.equal(h.db.state.enabled,true);assert.equal(h.net.posts().length,1);assert.match(h.net.posts()[0],/AUTH_REQUIRED/);
 const u=await harness({configPatch:notifyConfig,stored:{slackToken:TOKEN},state:{...initialState(),enabled:true,nextDue:Date.now()+600000,reason:'SCHEDULED'}});
 await u.message({action:'stop'});assert.equal(u.net.posts().length,0);
});
test('summary time schedules a daily JST alarm and the zero-output counter helper resets on change',()=>{
 const now=Date.UTC(2026,11,1,0,30); // 09:30 JST
 assert.equal(nextSummaryAt('07:00',now),Date.UTC(2026,11,1,22,0));
 assert.equal(nextSummaryAt('10:00',now),Date.UTC(2026,11,1,1,0));
 let z=nextZeroOutput(null,{sha:'x'});assert.deepEqual([z.count,z.changed,z.notify],[1,true,false]);
 z=nextZeroOutput({sha:'x',count:2,notifiedForSha:null},{sha:'x'});assert.equal(z.notify,true);
 z=nextZeroOutput({sha:'x',count:3,notifiedForSha:'x'},{sha:'x'});assert.equal(z.notify,false);
 z=nextZeroOutput({sha:'x',count:9,notifiedForSha:'x'},{sha:'y'});assert.deepEqual([z.count,z.notifiedForSha],[1,null]);
 for(const bad of [{github:{repo:'no-slash',branch:'so',stopOnPr:null}},{github:{repo:'o/r',branch:'a..b',stopOnPr:null}},{github:{repo:'o/r',branch:'so',stopOnPr:0}},{slack:{enabled:true,userId:'bob',summaryTime:null}},{slack:{enabled:true,userId:'U0123ABCD',summaryTime:'25:00'}}])
  assert.throws(()=>validateConfig({...config,...bad}),/INVALID/);
});

test('manual rollover posts once in the same project, switches the target only after receipt, and keeps the schedule off',async()=>{
 const h=await harness({configPatch:{...projectConfig,...notifyConfig,url:OLD_URL,rollover:projectConfig.rollover},stored:{slackToken:TOKEN,evidence:{sha:'c'.repeat(40),url:'https://github.com/o/r/commit/ccc',repo:'o/r',branch:'so'}}});
 const r=await h.message({action:'rollover'});
 assert.equal(r.event,'ROLLOVER_COMPLETE');assert.equal(h.initialCalls.length,1);
 assert.deepEqual(h.created,[`https://chatgpt.com/g/${GP}/project`]);
 const text=h.initialCalls[0].prompt;
 assert.match(text,/^#2 案件A\n【新しいチャットへの引継ぎ】/);assert.match(text,/ccccccc/);assert.ok(text.includes(OLD_URL));assert.match(text,/【今回の実装継続指示】\n慎重に進んで$/);
 assert.equal(h.db.config.url,NEW_URL);assert.equal(h.db.chatCounter,2);assert.equal(h.db.rolloverHistory.length,1);
 assert.equal(h.db.rolloverHistory[0].trigger,'MANUAL');assert.equal(h.db.state.enabled,false);assert.equal(h.db.state.pending,null);
 assert.equal(h.db.state.sent,1);assert.equal(h.db.lastSent.kind,'ROLLOVER');assert.equal(h.db.rollover,undefined);
 assert.deepEqual(h.removed,[1],'only the old chat tab is closed');assert.equal(h.db.lastRollover.closedOldTabs,1);
 assert.ok(h.tabs.some(t=>t.url===NEW_URL),'the new chat tab stays');assert.match(h.net.posts().at(-1),/#2/);
 assert.equal(h.calls,0,'no normal send happened');
});
test('rollover is refused outside a project and never falls back to a plain new chat',async()=>{
 const h=await harness({configPatch:{rollover:projectConfig.rollover}});
 const r=await h.message({action:'rollover'});
 assert.equal(r.reason,'PROJECT_NEW_CHAT_UNAVAILABLE');assert.equal(h.created.length,0);assert.equal(h.initialCalls.length,0);
});
test('a rollover that fails before the click closes its own tab and leaves the target unchanged',async()=>{
 const h=await harness({configPatch:projectConfig,initial:()=>({event:'UI_TIMEOUT',phase:'SELECT_FIGMA',clickAttempted:false})});
 const r=await h.message({action:'rollover'});
 assert.equal(r.reason,'UI_TIMEOUT');assert.equal(h.db.config.url,OLD_URL);assert.equal(h.db.rollover,undefined);
 assert.equal(h.db.state.pending,null);assert.deepEqual(h.removed,[100]);assert.equal(h.db.rolloverHistory,undefined);
});
test('an uncertain rollover blocks normal sends and is confirmed by re-reading, never by resending',async()=>{
 let verifyResult={event:'INITIAL_NOT_FOUND'};
 const h=await harness({configPatch:projectConfig,initial:()=>({event:'RESULT_UNKNOWN',cause:'UI_TIMEOUT',clickAttempted:true,phase:'VERIFY_RECEIPT',newUrl:NEW_URL}),verifyInitial:()=>verifyResult});
 assert.equal((await h.message({action:'rollover'})).event,'ROLLOVER_RESULT_UNKNOWN');
 assert.equal(h.db.rollover.phase,'VERIFY');assert.ok(h.alarms['figma-rollover-verify']);assert.equal(h.db.config.url,OLD_URL);
 assert.equal((await h.message({action:'once'})).event,'ROLLOVER_IN_PROGRESS');assert.equal(h.calls,0);
 assert.equal((await h.message({action:'reconcile-not-posted',expectedAttempt:h.db.state.pending,confirmed:true})).reason,'ROLLOVER_RECONCILE_REQUIRED');
 await h.fireAlarm('figma-rollover-verify');assert.equal(h.db.rollover.verifyTries,1);
 verifyResult={event:'INITIAL_VERIFIED',newUrl:NEW_URL,turnKey:'t9'};
 await h.fireAlarm('figma-rollover-verify');
 assert.equal(h.db.rollover,undefined);assert.equal(h.db.config.url,NEW_URL);assert.equal(h.db.lastSent.receipt,'EXTENSION_VERIFIED');
 assert.equal(h.initialCalls.length,1,'exactly one initial post attempt');
});
test('a full conversation triggers an automatic rollover that keeps the schedule running',async()=>{
 const h=await harness({configPatch:projectConfig,probe:'CONVERSATION_FULL',state:{...initialState(),enabled:true,nextDue:Date.now()-1000,reason:'SCHEDULED'}});
 await h.fireAlarm();
 assert.equal(h.db.rolloverHistory[0].trigger,'CONVERSATION_FULL');assert.equal(h.db.config.url,NEW_URL);
 assert.equal(h.db.state.enabled,true);assert.ok(h.alarm,'next normal send is scheduled');assert.equal(h.calls,0);
});
test('without auto rollover a full conversation stops instead of creating chats',async()=>{
 const h=await harness({configPatch:{...projectConfig,rollover:{...projectConfig.rollover,auto:false}},probe:'CONVERSATION_FULL',state:{...initialState(),enabled:true,nextDue:Date.now()-1000,reason:'SCHEDULED'}});
 await h.fireAlarm();
 assert.equal(h.db.state.enabled,false);assert.equal(h.db.state.reason,'CONVERSATION_FULL');assert.equal(h.created.length,0);
});
test('after five failed re-reads the rollover goes to a human, who can abandon it only with confirmation',async()=>{
 const h=await harness({configPatch:{...projectConfig,...notifyConfig,url:OLD_URL,rollover:projectConfig.rollover},stored:{slackToken:TOKEN},initial:()=>({event:'RESULT_UNKNOWN',cause:'NEW_CHAT_URL_UNCONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT'}),verifyInitial:()=>({event:'INITIAL_NOT_FOUND'})});
 await h.message({action:'rollover'});
 for(let i=0;i<5;i++)await h.fireAlarm('figma-rollover-verify');
 assert.equal(h.db.rollover.phase,'RECONCILE');assert.equal(h.db.state.reason,'ROLLOVER_RECONCILE_REQUIRED');
 assert.equal(h.alarms['figma-rollover-verify'],undefined);assert.match(h.net.posts().at(-1),/確認できませんでした/);
 const attempt=h.db.rollover.attempt;
 assert.equal((await h.message({action:'rollover-abandon',expectedAttempt:attempt,confirmed:false})).reason,'ROLLOVER_RECONCILE_REQUIRED');
 const h2=await harness({configPatch:projectConfig,state:h.db.state,stored:{rollover:{...h.db.rollover,tabId:100}},extraTabs:[{id:100,url:`https://chatgpt.com/g/${GP}/project`,status:'complete'}]});
 assert.equal((await h2.message({action:'rollover-abandon',expectedAttempt:attempt,confirmed:true})).event,'ROLLOVER_ABANDONED');
 assert.equal(h2.db.rollover,undefined);assert.equal(h2.db.state.pending,null);assert.equal(h2.db.config.url,OLD_URL);assert.deepEqual(h2.removed,[100]);
});
test('a human-supplied URL must be another chat in the same project before it is read',async()=>{
 const h=await harness({configPatch:projectConfig,initial:()=>({event:'RESULT_UNKNOWN',cause:'USER_OR_NAVIGATION',clickAttempted:true,phase:'VERIFY_RECEIPT'}),verifyInitial:()=>({event:'INITIAL_VERIFIED',newUrl:NEW_URL,turnKey:'t'})});
 await h.message({action:'rollover'});const attempt=h.db.rollover.attempt;
 for(const url of [OLD_URL,'https://chatgpt.com/g/g-p-ffffffffffffffffffffffffffffffff/c/22222222-2222-4222-8222-222222222222','not a url'])
  assert.equal((await h.message({action:'rollover-verify-url',expectedAttempt:attempt,url})).event,'ROLLOVER_URL_INVALID');
 assert.equal((await h.message({action:'rollover-verify-url',expectedAttempt:attempt,url:NEW_URL+'?model=x'})).event,'ROLLOVER_COMPLETE');
 assert.equal(h.db.config.url,NEW_URL);
});
test('chat numbers are monotonic and the Git block is omitted when nothing was observed',()=>{
 assert.equal(chatNumberOf(undefined,[]),1);assert.equal(chatNumberOf(undefined,new Array(9)),10);assert.equal(chatNumberOf(12,[]),12);
 const t=buildInitialText({number:3,config:{...config,projectName:'P',github:{repo:'o/r',branch:'so',stopOnPr:null}},evidence:null,fromUrl:OLD_URL});
 assert.doesNotMatch(t,/拡張が確認したGit/);assert.match(t,/^#3 P\n/);assert.ok(t.includes(DEFAULT_INITIAL_PROMPT));
});
test('a target tab with a landing query is the same chat',async()=>{
 const h=await harness({configPatch:{url:OLD_URL}});
 h.tabs[0].url=OLD_URL+'?model=gpt';
 assert.equal((await h.message({action:'once'})).event,'CONFIRMED');
});

const running=(extra={})=>({...initialState(),enabled:true,nextDue:Date.now()-1000,reason:'SCHEDULED',...extra});
test('scheduled runs skip transient page errors after one reload per stage and keep the schedule',async()=>{
 const h=await harness({state:running(),probe:{event:'TRANSIENT_PAGE_ERROR',alertText:'Message delivery timed out'}});
 await h.fireAlarm();
 assert.equal(h.reloads.length,1);assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.reason,'TRANSIENT_PAGE_ERROR');
 assert.equal(h.db.recovery.skipLog[0].alertText,'Message delivery timed out');assert.equal(h.calls,0);assert.ok(h.alarm);
 h.db.state.nextDue=Date.now()-1000;await h.fireAlarm();
 assert.equal(h.reloads.length,1,'same wording is not reloaded again');
 h.db.state.nextDue=Date.now()-1000;
});
test('a reload that clears the error sends in the same slot',async()=>{
 const h=await harness({state:running(),probe:n=>n===1?{event:'TRANSIENT_PAGE_ERROR',alertText:'Something went wrong'}:'IDLE_EMPTY'});
 await h.fireAlarm();
 assert.equal(h.reloads.length,1);assert.equal(h.calls,1);assert.equal(h.db.state.sent,1);assert.equal(h.db.state.enabled,true);
});
test('a person\'s draft keeps the schedule: waited on while it changes, cleared (and kept locally) once abandoned',async()=>{
 const p=await harness({state:running(),probe:n=>n===1?{event:'DRAFT_EXISTS',ownDraft:false,draftHash:'5:a',replyState:'DONE'}:n===2?{event:'DRAFT_EXISTS',ownDraft:false,draftHash:'9:b',replyState:'DONE'}:n===3?{event:'DRAFT_EXISTS',ownDraft:false,draftHash:'9:b',replyState:'DONE'}:'IDLE_EMPTY'});
 await p.fireAlarm();assert.equal(p.db.state.enabled,true);assert.equal(p.db.state.reason,'DRAFT_EXISTS');assert.ok(!p.modes.includes('clear-draft'));
 p.db.state.nextDue=Date.now()-1000;await p.fireAlarm();assert.ok(!p.modes.includes('clear-draft'),'a changing draft restarts the clock');
 p.db.recovery.foreignDraft.since=Date.now()-21*60000;p.db.state.nextDue=Date.now()-1000;await p.fireAlarm();
 assert.ok(p.modes.includes('clear-draft'));assert.equal(p.db.state.sent,1);assert.equal(p.db.lastClearedDraft.why,'STALE');assert.equal(p.db.draftBackup.text,'人が書いた途中の文');
 assert.equal(p.db.lastObserved.state,'DONE');
});
test('error + draft: the draft is cleared at once and the same slot sends',async()=>{
 const h=await harness({state:running(),probe:n=>n===1?{event:'DRAFT_EXISTS',ownDraft:false,draftHash:'5:a',replyState:'ERROR'}:'IDLE_EMPTY'});
 await h.fireAlarm();assert.ok(h.modes.includes('clear-draft'));assert.equal(h.db.lastClearedDraft.why,'ERROR');assert.equal(h.db.state.sent,1);assert.equal(h.db.lastObserved.state,'ERROR');
});
test('an error notice over a person\'s draft: draft cleared, then one reload, then send',async()=>{
 let drafted=true;
 const h=await harness({state:running(),probe:n=>n===1?{event:'TRANSIENT_PAGE_ERROR',alertText:'Something went wrong'}:'IDLE_EMPTY'});
 const exec=globalThis.chrome.scripting.executeScript;
 globalThis.chrome.scripting.executeScript=async a=>{const m=a.args[0].mode;if(m==='draft-state')return [{result:{event:'DRAFT_STATE',composer:true,empty:!drafted,ownDraft:false}}];if(m==='clear-draft'){drafted=false;}return exec(a);};
 await h.fireAlarm();
 assert.ok(h.modes.includes('clear-draft'));assert.equal(h.reloads.length,1);assert.equal(h.db.state.sent,1);
 const off=await harness({state:running(),configPatch:{recovery:{stopDeadStream:true,clearStaleDraft:false}},probe:{event:'DRAFT_EXISTS',ownDraft:false,draftHash:'5:a',replyState:'ERROR'}});
 await off.fireAlarm();assert.ok(off.modes.includes('probe'));assert.equal(off.db.state.sent,0);assert.equal(off.db.state.enabled,true);
});
test('the extension clears only its own leftover draft and sends in the same slot',async()=>{
 const h=await harness({state:running(),probe:n=>n===1?{event:'DRAFT_EXISTS',ownDraft:true}:'IDLE_EMPTY'});
 await h.fireAlarm();
 assert.ok(h.modes.includes('clear-own-draft'));assert.equal(h.calls,1);assert.equal(h.db.state.sent,1);assert.equal(h.db.lastClearedDraft.event,'CLEARED_OWN_DRAFT');
});
test('pre-click failures never stop a schedule; the third reloads and retries in the same slot',async()=>{
 let n=0;
 const h=await harness({state:running(),outcome:'HOLD_PLACEHOLDER'});
 // Replace send behaviour: first three sends fail before the click, then succeed.
 const exec=globalThis.chrome.scripting.executeScript;
 globalThis.chrome.scripting.executeScript=async a=>{if(a.args[0].mode==='send'){n++;return [{result:n<=3?{event:'UI_TIMEOUT',phase:'SELECT_FIGMA',clickAttempted:false}:{event:'CONFIRMED',clickAttempted:true,turnKey:'k'+n}}];}return exec(a);};
 await h.fireAlarm();
 assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.pending,null);assert.equal(h.db.state.reason,'PRE_SEND_FAILED');
 assert.ok(h.db.state.nextDue-Date.now()<=2*60000+1000,'retry soon, not a full interval');
 h.db.state.nextDue=Date.now()-1000;await h.fireAlarm();assert.equal(h.db.recovery.preSendFails,2);
 h.db.state.nextDue=Date.now()-1000;await h.fireAlarm();
 assert.equal(h.reloads.length,1);assert.equal(n,4);assert.equal(h.db.state.sent,1);assert.equal(h.db.state.reason,'CONFIRMED');
 assert.equal(h.db.recovery.preSendFails,undefined,'success resets the counter');
});
test('an uncertain click keeps the schedule and is confirmed by the extension without resending',async()=>{
 const h=await harness({state:running(),outcome:{event:'RESULT_UNKNOWN',cause:'UI_TIMEOUT',clickAttempted:true,phase:'VERIFY_RECEIPT'},stored:{lastSent:{turnKey:'old-key',confirmedAt:1}},verify:n=>n===1?{event:'POSTED_NOT_FOUND'}:{event:'POSTED_VERIFIED',turnKey:'new-key'}});
 await h.fireAlarm();
 assert.equal(h.db.state.enabled,true);assert.ok(h.db.state.pending);assert.equal(h.db.state.reason,'RESULT_UNKNOWN_AUTO');assert.ok(h.alarm);
 assert.equal(describe(h.db).code,'RESULT_UNKNOWN_AUTO');
 await h.fireAlarm();assert.equal(h.db.recovery.unknownVerify.tries,1);assert.equal(h.verifyPostedArgs[0].excludeKey,'old-key');
 await h.fireAlarm();
 assert.equal(h.db.state.pending,null);assert.equal(h.db.state.sent,1);assert.equal(h.db.lastSent.receipt,'EXTENSION_VERIFIED');assert.equal(h.db.state.enabled,true);
 assert.equal(h.calls,1,'never resent');
});
test('three failed automatic checks hand the uncertain send to a person',async()=>{
 const h=await harness({state:running(),outcome:{event:'RESULT_UNKNOWN',cause:'UI_TIMEOUT',clickAttempted:true,phase:'VERIFY_RECEIPT'},verify:{event:'POSTED_NOT_FOUND'}});
 await h.fireAlarm();for(let i=0;i<3;i++)await h.fireAlarm();
 assert.equal(h.db.state.enabled,false);assert.ok(h.db.state.pending);assert.equal(h.db.state.reason,'RECONCILE_REQUIRED');assert.equal(h.calls,1);
});
test('a worker restart during an automatic check keeps the schedule',async()=>{
 const h=await harness({state:{...running(),pending:'p',reason:'RESULT_UNKNOWN_AUTO'},alarmPresent:false});
 assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.reason,'RESULT_UNKNOWN_AUTO');assert.ok(h.alarm);
});
test('a missing tab is reopened in the background; duplicate tabs with typed text are skipped and reported at once',async()=>{
 const h=await harness({state:running(),configPatch:notifyConfig,stored:{slackToken:TOKEN}});
 h.tabs.splice(0,1);
 await h.fireAlarm();
 assert.deepEqual(h.created,[config.url]);assert.equal(h.db.state.sent,1);
 const d=await harness({state:running(),configPatch:notifyConfig,stored:{slackToken:TOKEN},extraTabs:[{id:2,url:config.url,status:'complete'}],draftState:{event:'DRAFT_STATE',composer:true,empty:false,ownDraft:false}});
 await d.fireAlarm();
 assert.equal(d.db.state.enabled,true);assert.equal(d.db.state.reason,'MULTIPLE_TARGET_TABS');assert.equal(d.net.posts().length,1,'unknown or tab causes are reported immediately');
 d.db.state.nextDue=Date.now()-1000;await d.fireAlarm();assert.equal(d.net.posts().length,1,'once per episode');
});
test('known causes are reported only after an hour and then every two hours; busy uses short polls in asap mode',async()=>{
 const h=await harness({state:running(),configPatch:{...notifyConfig,asap:true},stored:{slackToken:TOKEN},probe:{event:'BUSY',assistantLength:10}});
 await h.fireAlarm();
 assert.equal(h.net.posts().length,0);assert.ok(h.db.state.nextDue-Date.now()<=2*60000+1000);
 h.db.recovery.episode.since=Date.now()-2*3600000;h.db.recovery.busySince=Date.now()-2*3600000;h.db.state.nextDue=Date.now()-1000;
 await h.fireAlarm();
 assert.equal(h.net.posts().length,2,'stall notice and skip notice');assert.match(h.net.posts()[0],/1時間以上/);
});
test('a stream that stopped growing is shown as STALLED, reloaded at 20 min, stopped at 40 min, then sent',async()=>{
 const fresh=await harness({state:running(),stored:{recovery:{stream:{len:50,changedAt:Date.now()-12*60000},busySince:Date.now()-12*60000}},probe:{event:'BUSY',assistantLength:50}});
 await fresh.fireAlarm();assert.equal(fresh.db.lastObserved.state,'STALLED');assert.equal(fresh.reloads.length,0);
 const live=await harness({state:running(),probe:{event:'BUSY',assistantLength:10}});
 await live.fireAlarm();assert.equal(live.db.lastObserved.state,'GENERATING');
 const old=Date.now()-41*60000;
 const h=await harness({state:running(),stored:{recovery:{stream:{len:50,changedAt:old,reloaded:false,stopped:false},busySince:old}},probe:n=>n<=3?{event:'BUSY',assistantLength:50}:'IDLE_EMPTY'});
 await h.fireAlarm();assert.equal(h.reloads.length,1);assert.equal(h.db.state.sent,0);
 h.db.state.nextDue=Date.now()-1000;
 await h.fireAlarm();
 assert.ok(h.modes.includes('stop-generation'));assert.equal(h.db.state.sent,1);
 const off=await harness({state:running(),configPatch:{recovery:{stopDeadStream:false}},stored:{recovery:{stream:{len:50,changedAt:old},busySince:old}},probe:{event:'BUSY',assistantLength:50}});
 await off.fireAlarm();assert.equal(off.reloads.length,0);assert.ok(!off.modes.includes('stop-generation'));
});
test('login and usage limits keep the schedule and are retried every slot',async()=>{
 for(const p of ['AUTH_REQUIRED','LIMIT']){const h=await harness({state:running(),probe:p});await h.fireAlarm();assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.reason,p);assert.ok(h.alarm);}
});
test('starting or resuming sends right away (Human 2026-12-03), even with a later saved deadline',async()=>{
 const k=await harness({state:{...initialState(),nextDue:Date.now()+30*60000},stored:{lastSent:{confirmedAt:Date.now()-60000}}});
 await k.message({action:'start'});assert.ok(k.alarm.when<=Date.now()+2000,'within a couple of seconds');
 await k.fireAlarm();assert.equal(k.db.state.sent,1);
});
test('the profile list shows each 案件 with its state for one-click switching',async()=>{
 const h=await harness({state:running(),stored:{lastSent:{confirmedAt:Date.now()-60000},profiles:[{id:'b2',name:'画像'}],'p:b2:state':{...initialState(),enabled:false,reason:'AUTH_REQUIRED'},'p:b2:config':{...config}}});
 const r=await h.message({action:'profiles'});
 const a=r.profiles.find(p=>p.id==='default'),b=r.profiles.find(p=>p.id==='b2');
 assert.equal(a.status,'on');assert.equal(a.enabled,true);assert.ok(a.lastSentAt);
 assert.equal(b.status,'attention');assert.equal(b.name,'画像');assert.equal(b.configured,true);
});

test('profiles keep separate settings, schedules and stops while sharing one Slack token',async()=>{
 const h=await harness({state:running()});
 const added=await h.message({action:'add-profile',name:'案件B'});
 assert.equal(added.event,'PROFILE_ADDED');const pid=added.id;
 const urlB='https://chatgpt.com/c/33333333-3333-4333-8333-333333333333';
 h.tabs.push({id:7,url:urlB,status:'complete'});
 assert.equal((await h.message({action:'configure',profile:pid,config:{...config,url:urlB,prompt:'B本文'}})).event,'CONFIGURED');
 assert.equal(h.db[`p:${pid}:config`].prompt,'B本文');assert.equal(h.db.config.prompt,config.prompt,'first profile untouched');
 assert.equal((await h.message({action:'start',profile:pid})).event,'SCHEDULED');
 assert.ok(h.alarms[`figma-continuation:${pid}`],'own alarm name');
 h.db[`p:${pid}:state`].nextDue=Date.now()-1000;
 await h.fireAlarm(`figma-continuation:${pid}`);
 assert.equal(h.db[`p:${pid}:state`].sent,1);assert.equal(h.db.state.sent,0);assert.equal(h.db[`p:${pid}:lastSent`].prompt,'B本文');
 await h.fireAlarm();assert.equal(h.db.state.sent,1);
 await h.message({action:'stop',profile:pid});
 assert.equal(h.db[`p:${pid}:state`].enabled,false);assert.equal(h.db.state.enabled,true,'stopping B leaves A running');
 const st=await h.message({action:'status',profile:pid});assert.equal(st.config.url,urlB);
 assert.equal((await h.message({action:'status',profile:'nope'})).event,'PROFILE_INVALID');
 const list=(await h.message({action:'profiles'})).profiles;assert.deepEqual(list.map(p=>p.name),['案件1','案件B']);
});
test('a running or pending profile cannot be removed; an idle one is removed with all its keys',async()=>{
 const h=await harness();
 const {id}=await h.message({action:'add-profile',name:'消す案件'});
 await h.message({action:'configure',profile:id,config});
 h.db[`p:${id}:state`].enabled=true;
 assert.equal((await h.message({action:'remove-profile',profile:id})).event,'PROFILE_BUSY');
 h.db[`p:${id}:state`].enabled=false;
 assert.equal((await h.message({action:'remove-profile',profile:id})).event,'PROFILE_REMOVED');
 assert.equal(Object.keys(h.db).some(k=>k.startsWith(`p:${id}:`)),false);
 assert.equal((await h.message({action:'remove-profile',profile:'default'})).event,'PROFILE_INVALID');
});
test('duplicate target tabs close down to the focused one with one button, and nothing else is touched',async()=>{
 const other='https://chatgpt.com/c/44444444-4444-4444-8444-444444444444';
 const h=await harness({extraTabs:[{id:2,url:config.url+'?x=1',status:'complete',active:true,windowId:1,index:3},{id:3,url:other,status:'complete'}]});
 const r=await h.message({action:'close-duplicate-tabs'});
 assert.equal(r.event,'CLOSED_DUPLICATE_TABS');assert.deepEqual(h.removed,[1]);assert.equal(r.kept,2);
 assert.equal((await h.message({action:'close-duplicate-tabs'})).event,'NO_DUPLICATES');
});
test('duplicates caused by a tab the extension reopened are cleaned up by the extension itself',async()=>{
 const h=await harness({state:running(),stored:{recovery:{ownTabs:[9]}},extraTabs:[{id:9,url:config.url,status:'complete'}]});
 await h.fireAlarm();
 assert.deepEqual(h.removed,[9]);assert.equal(h.db.state.sent,1);assert.equal(h.db.lastOwnTabsClosed.count,1);
 // Human 2026-12-02: a person's duplicate is closed only when its input box is empty.
 const p=await harness({state:running(),extraTabs:[{id:2,url:config.url,status:'complete',windowId:5,index:0}],draftState:{event:'DRAFT_STATE',composer:true,empty:false,ownDraft:false}});
 await p.fireAlarm();
 assert.deepEqual(p.removed,[],'a duplicate with typed text is never closed');assert.equal(p.db.lastDuplicateTabs.count,2);
});
test('a post refused with the maximum-length alert is not counted and hands over to a new chat',async()=>{
 const refused={event:'CONVERSATION_FULL',afterSend:true,clickAttempted:true,phase:'SETTLE_RECEIPT',turnKey:'drawn-only',alertText:"You've reached the maximum length for this conversation"};
 const h=await harness({configPatch:projectConfig,outcome:refused,state:running()});
 await h.fireAlarm();
 assert.equal(h.calls,1,'one normal attempt only');assert.equal(h.initialCalls.length,1,'then the rollover post');
 assert.equal(h.db.lastRejectedPost.turnKey,'drawn-only');assert.equal(h.db.config.url,NEW_URL);
 assert.equal(h.db.state.sent,1,'only the rollover post counts');assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.pending,null);
 const off=await harness({configPatch:{...projectConfig,rollover:{...projectConfig.rollover,auto:false}},outcome:refused,state:running()});
 await off.fireAlarm();
 assert.equal(off.db.state.enabled,false);assert.equal(off.db.state.reason,'CONVERSATION_FULL');assert.equal(off.db.state.pending,null);assert.equal(off.db.state.sent,0);
 assert.equal(off.created.length,0);
});

test('the toolbar icon switches between on, off and attention across profiles',async()=>{
 const {toolbarState}=await import('../modern/chrome/worker.mjs?icon='+crypto.randomUUID());
 assert.equal(toolbarState([{enabled:false}]),'off');
 assert.equal(toolbarState([{enabled:false},{enabled:true}]),'on');
 assert.equal(toolbarState([{enabled:true},{enabled:false,reason:'AUTH_REQUIRED'}]),'attention');
 assert.equal(toolbarState([{enabled:true,pending:'p',reason:'RESULT_UNKNOWN_AUTO'}]),'on','automatic checks need no person');
 assert.equal(toolbarState([{enabled:false,pending:'p',reason:'USER_STOP'}]),'attention');
 const h=await harness({state:running()});
 await h.message({action:'stop'});await h.message({action:'status'});
 assert.equal(h.icons.at(-1),'icons/icon-off-16.png');
 await h.message({action:'start'});assert.equal(h.icons.at(-1),'icons/icon-on-16.png');
});
test('a worker start sets the toolbar icon from stored states, and an emergency stop leaves no stale badge text',async()=>{
 const h=await harness({state:{...initialState(),enabled:true,nextDue:Date.now()+600000,reason:'SCHEDULED'}});
 assert.equal(h.icons.at(-1),'icons/icon-on-16.png','running schedule shows the green icon right after start');
 const badges=[];globalThis.chrome.action.setBadgeText=async x=>{badges.push(x.text);};
 await h.message({action:'stop'});
 assert.ok(badges.every(t=>t===''),'no ON/OFF text badge');assert.equal(h.icons.at(-1),'icons/icon-off-16.png');
});

test('opening a newer chat in the same project switches the target; older or foreign chats never do',async()=>{
 const NEWER=`https://chatgpt.com/g/${GP}-example/c/33333333-3333-4333-8333-333333333333`;
 const OLDER=`https://chatgpt.com/g/${GP}-example/c/00000000-1111-4111-8111-111111111111`;
 const OTHER='https://chatgpt.com/g/g-p-ffffffffffffffffffffffffffffffff-x/c/99999999-9999-4999-8999-999999999999';
 const h=await harness({configPatch:{...notifyConfig,url:NEW_URL,rollover:projectConfig.rollover},stored:{slackToken:TOKEN},state:running()});
 h.tabs.push({id:20,url:OLDER,status:'complete'},{id:21,url:OTHER,status:'complete'});
 await h.tabLoaded(h.tabs.at(-1));
 assert.equal(h.db.config.url,NEW_URL,'older or other-project chats never take over');
 h.tabs.push({id:22,url:NEWER+'?model=x',status:'complete'});
 await h.tabLoaded(h.tabs.at(-1));
 assert.equal(h.db.config.url,NEWER);assert.equal(h.db.rolloverHistory.at(-1).trigger,'NEW_CHAT_TAB');
 assert.equal(h.db.chatCounter,2);assert.ok(h.db.knownChats.includes('22222222-2222-4222-8222-222222222222'));
 assert.match(h.net.posts().at(-1),/新しいチャットを開いた/);assert.equal(h.db.state.enabled,true,'the schedule keeps running');
 await h.tabLoaded(h.tabs.find(t=>t.id===20));assert.equal(h.db.config.url,NEWER,'going back to an old chat does not switch back');
});
test('two new chats at once switch nothing, and the setting can turn following off',async()=>{
 const A=`https://chatgpt.com/g/${GP}-example/c/33333333-3333-4333-8333-333333333333`;
 const B=`https://chatgpt.com/g/${GP}-example/c/44444444-4444-4444-8444-444444444444`;
 const h=await harness({configPatch:{url:NEW_URL},extraTabs:[{id:30,url:A,status:'complete'},{id:31,url:B,status:'complete'}]});
 await h.tabLoaded({id:31,url:B});assert.equal(h.db.config.url,NEW_URL);
 const off=await harness({configPatch:{url:NEW_URL,followNewChat:false},extraTabs:[{id:30,url:A,status:'complete'}]});
 await off.tabLoaded({id:30,url:A});assert.equal(off.db.config.url,NEW_URL);
});
test('a scheduled slot follows a new chat first and sends there',async()=>{
 const A=`https://chatgpt.com/g/${GP}-example/c/33333333-3333-4333-8333-333333333333`;
 const h=await harness({configPatch:{url:NEW_URL},state:running()});
 h.tabs[0].url=NEW_URL;h.tabs.push({id:40,url:A,status:'complete'});
 await h.fireAlarm();
 assert.equal(h.db.config.url,A);assert.equal(h.db.lastSent.url,A);assert.equal(h.db.state.sent,1);
});


test('text copied from a ChatGPT post loses the markdown Figma mention and line-end backslashes, keeping every word',()=>{
 const copied='[$figma](app://connector_68df038e0ba48191908c8434991bbac2)  【JWSNJ：ブラウザ経由の実装継続】\\\n目的は実装です。\\\n対象：GitHub m-shogo/figma-ai-project / so\\\n【終了】\n最後の行。';
 assert.equal(cleanPrompt(copied),'【JWSNJ：ブラウザ経由の実装継続】\n目的は実装です。\n対象：GitHub m-shogo/figma-ai-project / so\n【終了】\n最後の行。');
 assert.equal(cleanPrompt('@figma 本文'),'本文');
 assert.equal(cleanPrompt('普通の本文\n2行目'),'普通の本文\n2行目','plain text is unchanged');
 assert.equal(cleanPrompt('C:\\path\\ と書く'),'C:\\path\\ と書く','a backslash inside a line stays');
});
test('a body saved with the copied markdown is sent clean',async()=>{
 const h=await harness({configPatch:{prompt:'[$figma](app://connector_68df038e0ba48191908c8434991bbac2) 本文1\\\n本文2'}});
 assert.equal((await h.message({action:'once'})).event,'CONFIRMED');
 assert.equal(h.db.lastSent.prompt,'本文1\n本文2');
});

test('the always-included text is posted every time, with or without a body, and never doubles',async()=>{
 const always='[$figma](app://connector_68df038e0ba48191908c8434991bbac2) 【毎回】\\\n2行目';
 assert.equal(composeMessage({alwaysText:always,prompt:'本文'}),'【毎回】\n2行目\n本文');
 assert.equal(composeMessage({alwaysText:always,prompt:''}),'【毎回】\n2行目');
 assert.doesNotThrow(()=>validateConfig({...config,alwaysText:always,prompt:''}),'an empty body is fine with an always text');
 assert.throws(()=>validateConfig({...config,alwaysText:'',prompt:'  '}),/PROMPT_INVALID/);
 const h=await harness({configPatch:{...projectConfig,alwaysText:always,prompt:'今回の本文'}});
 const st=await h.message({action:'status'});
 assert.equal(st.config.prompt,'今回の本文','status returns stored settings, not the composed message');
 assert.equal((await h.message({action:'once'})).event,'CONFIRMED');
 assert.equal(h.db.lastSent.prompt,'【毎回】\n2行目\n今回の本文');
 h.db.state.nextDue=null;
 assert.equal((await h.message({action:'rollover'})).event,'ROLLOVER_COMPLETE');
 assert.equal(h.db.config.prompt,'今回の本文','a rollover keeps the stored body as is');
 assert.equal(h.db.config.alwaysText,always);
 assert.match(h.initialCalls[0].prompt,/【今回の実装継続指示】\n【毎回】\n2行目\n今回の本文$/);
 const e=await harness({configPatch:{alwaysText:'だけ',prompt:''}});
 assert.equal((await e.message({action:'once'})).event,'CONFIRMED');assert.equal(e.db.lastSent.prompt,'だけ');
});
test('detectGithub reads "GitHub owner/name / branch" from the message',()=>{
 return import('../modern/chrome/policy.mjs').then(({detectGithub})=>{
  assert.deepEqual(detectGithub('対象：GitHub m-shogo/figma-ai-project / so / projects/jwsnj/'),{repo:'m-shogo/figma-ai-project',branch:'so'});
  assert.equal(detectGithub('Figmaだけ'),null);
 });
});
test('a second missing-tab reopen waits 15 minutes; empty duplicate tabs are closed automatically',async()=>{
 // A reopen that did not lead to a send is not repeated within 15 minutes.
 const h=await harness({state:running(),stored:{recovery:{reopenedFor:config.url,reopenedAt:Date.now()-60000}}});
 h.tabs.splice(0,1);await h.fireAlarm();assert.equal(h.created.length,0,'not again within 15 minutes');assert.equal(h.db.state.reason,'TARGET_TAB_MISSING');
 h.db.recovery.reopenedAt=Date.now()-16*60000;h.db.state.nextDue=Date.now()-1000;await h.fireAlarm();assert.equal(h.created.length,1,'reopened again later');assert.equal(h.db.state.sent,1);
 const d=await harness({state:running(),extraTabs:[{id:2,url:config.url,status:'complete'}]});
 await d.fireAlarm();assert.equal(d.removed.length,1);assert.equal(d.db.state.sent,1);assert.equal(d.db.lastAutoClosedTabs.count,1);
 const busy=await harness({state:running(),extraTabs:[{id:2,url:config.url,status:'complete'}],draftState:{event:'DRAFT_STATE',composer:true,empty:false,ownDraft:false}});
 await busy.fireAlarm();assert.equal(busy.removed.length,0,'a tab with typed text is left alone');assert.equal(busy.db.state.reason,'MULTIPLE_TARGET_TABS');
});
test('after an extension update a running schedule keeps running; an uncertain one still stops',async()=>{
 const h=await harness({state:running()});
 globalThis.__onInstalled({reason:'update'});await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
 assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.reason,'RESUMED_AFTER_UPDATE');assert.ok(h.alarm.when<=Date.now()+61000);
 const a=await harness({state:{...running(),pending:'p',reason:'RESULT_UNKNOWN_AUTO'}});
 globalThis.__onInstalled({reason:'update'});await new Promise(r=>setTimeout(r,30));await a.message({action:'status'});
 assert.equal(a.db.state.enabled,true,'the extension keeps re-checking its own uncertain send');
 const u=await harness({state:{...running(),pending:'p',reason:'ATTEMPTING'},alarmPresent:true});
 globalThis.__onInstalled({reason:'update'});await new Promise(r=>setTimeout(r,30));await u.message({action:'status'});
 assert.equal(u.db.state.enabled,false);assert.equal(u.db.state.reason,'INSTALLED_OR_UPDATED');
});
test('a chat that will not load three slots in a row is handed over to a new chat and the schedule continues',async()=>{
 const h=await harness({state:running(),configPatch:projectConfig,probe:'CHAT_UNLOADABLE',extraTabs:[]});
 h.tabs[0].url=OLD_URL;
 for(let i=0;i<2;i++){await h.fireAlarm();assert.equal(h.initialCalls.length,0,'not before the third slot');h.db.state.nextDue=Date.now()-1000;}
 assert.equal(h.db.recovery.unloadable.count,2);assert.equal(h.db.state.reason,'CHAT_UNLOADABLE');
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);assert.equal(h.db.config.url,NEW_URL);assert.equal(h.db.state.enabled,true,'the schedule keeps going');
 assert.equal(h.db.rolloverHistory.at(-1).trigger,'CHAT_UNLOADABLE');
 const off=await harness({state:running(),configPatch:{...projectConfig,rollover:{...projectConfig.rollover,auto:false}},probe:'CHAT_UNLOADABLE'});
 off.tabs[0].url=OLD_URL;
 for(let i=0;i<4;i++){await off.fireAlarm();off.db.state.nextDue=Date.now()-1000;}
 assert.equal(off.initialCalls.length,0,'never without auto-rollover');assert.equal(off.db.state.enabled,true);
});
test('an error notice that will not clear is sent through on the third slot, and after an hour the chat is handed over',async()=>{
 const h=await harness({state:running(),stored:{recovery:{streak:{cause:'TRANSIENT_PAGE_ERROR',count:2,since:Date.now()-20*60000,last:Date.now()-10*60000},transient:{reloads:2,stages:['x']}}}});
 const exec=globalThis.chrome.scripting.executeScript;let pushed=0;
 globalThis.chrome.scripting.executeScript=async a=>{const m=a.args[0];if(m.mode==='probe'){if(m.pushThrough){pushed++;return [{result:{event:'IDLE_EMPTY'}}];}return [{result:{event:'TRANSIENT_PAGE_ERROR',alertText:'Message delivery timed out. Please try again'}}];}if(m.mode==='send')assert.equal(m.pushThrough,true,'the send ignores the old notice too');return exec(a);};
 await h.fireAlarm();
 assert.equal(pushed,1);assert.equal(h.db.state.sent,1);assert.equal(h.db.lastPushThrough.event,'IDLE_EMPTY');
 const early=await harness({state:running(),probe:'TRANSIENT_PAGE_ERROR',stored:{recovery:{streak:{cause:'TRANSIENT_PAGE_ERROR',count:1},transient:{reloads:2,stages:['x']}}}});
 await early.fireAlarm();assert.equal(early.db.state.sent,0,'not before the third slot');assert.ok(!early.modes.some(()=>false));
 const stuck=await harness({state:running(),configPatch:projectConfig,probe:'TRANSIENT_PAGE_ERROR',stored:{recovery:{streak:{cause:'TRANSIENT_PAGE_ERROR',count:6},transient:{reloads:2,stages:['x']}}}});
 stuck.tabs[0].url=OLD_URL;
 await stuck.fireAlarm();
 assert.equal(stuck.initialCalls.length,1,'handed over after about an hour');assert.equal(stuck.db.rolloverHistory.at(-1).trigger,'STUCK_ERROR');assert.equal(stuck.db.state.enabled,true);
});
test('"Message delivery timed out" right after a send hands over to a new chat; during an automatic check too',async()=>{
 const h=await harness({state:running(),configPatch:projectConfig,outcome:{event:'DELIVERY_FAILED',afterSend:true,clickAttempted:true,phase:'SETTLE_RECEIPT',turnKey:'k'}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);assert.equal(h.db.rolloverHistory.at(-1).trigger,'DELIVERY_FAILED');assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.sent,1,'only the handover post counts');
 const v=await harness({state:{...running(),pending:'p',reason:'RESULT_UNKNOWN_AUTO'},configPatch:projectConfig,verify:{event:'DELIVERY_FAILED'}});
 v.tabs[0].url=OLD_URL;
 await v.fireAlarm();
 assert.equal(v.initialCalls.length,1,'no RECONCILE_REQUIRED stop');assert.equal(v.db.state.enabled,true);assert.equal(v.db.state.pending,null);
});
test('one click sets GitHub watching from the message without stopping the schedule',async()=>{
 const h=await harness({state:running(),configPatch:{prompt:'対象：GitHub m-shogo/figma-ai-project / so / projects/x/'}});
 const r=await h.message({action:'watch-github'});
 assert.equal(r.event,'GITHUB_WATCH_SET');assert.deepEqual(h.db.config.github,{repo:'m-shogo/figma-ai-project',branch:'so',stopOnPr:null});assert.equal(h.db.state.enabled,true);
 assert.equal((await h.message({action:'watch-github'})).event,'GITHUB_ALREADY_SET');
 const n=await harness({state:running()});assert.equal((await n.message({action:'watch-github'})).event,'GITHUB_NOT_FOUND');assert.equal(n.db.state.enabled,true);
});
test('the extension tells the Mac itself when it cannot send for an hour, without Slack, and not again within two hours',async()=>{
 globalThis.__notes=[];
 const h=await harness({state:running(),probe:{event:'TRANSIENT_PAGE_ERROR',alertText:'Message delivery timed out'},stored:{recovery:{episode:{since:Date.now()-2*3600000},transient:{reloads:2,stages:['x']}}}});
 await h.fireAlarm();
 const n=globalThis.__notes.filter(x=>x.id.startsWith('figma-skip-'));
 assert.equal(n.length,1);assert.match(n[0].title,/Figma継続送信/);assert.match(n[0].iconUrl,/attention/);assert.equal(h.net.posts().length,0,'no Slack needed');
 h.db.recovery.notified={};h.db.state.nextDue=Date.now()-1000;await h.fireAlarm();
 assert.equal(globalThis.__notes.filter(x=>x.id.startsWith('figma-skip-')).length,1,'not again within two hours');
 const off=await harness({state:running(),configPatch:{desktopNotify:false},probe:'AUTH_REQUIRED'});globalThis.__notes=[];
 await off.fireAlarm();assert.equal(globalThis.__notes.length,0,'can be turned off');
});
test('PR updates count as activity, and posting slows to 30 then 60 minutes while nothing moves',async()=>{
 let prUpdated='2026-12-03T00:00:00Z';
 const net=defaultNet();const base=net.fetch;
 net.fetch=async(url,init)=>url.includes('/pulls?')?{status:200,json:async()=>[{number:9,updated_at:prUpdated}]}:base(url,init);
 const h=await harness({state:running(),configPatch:{...notifyConfig,slack:null,intervalMinutes:10},net,stored:{zeroOutput:{sha:'a'.repeat(40)+'|'+prUpdated,count:5}}});
 await h.fireAlarm();
 assert.equal(h.db.zeroOutput.count,6);assert.equal(h.db.backoff.minutes,30);assert.ok(h.db.state.nextDue-Date.now()>=29*60000,'waits 30 minutes');
 prUpdated='2026-12-03T01:00:00Z';h.db.state.nextDue=Date.now()-1000;await h.fireAlarm();
 assert.equal(h.db.zeroOutput.count,1,'a PR update resets the count');assert.equal(h.db.backoff,null);assert.ok(h.db.state.nextDue-Date.now()<=11*60000,'back to the normal interval');
 h.db.zeroOutput.count=11;h.db.state.nextDue=Date.now()-1000;await h.fireAlarm();
 assert.equal(h.db.backoff.minutes,60);
});
test('a profile can post without the Figma mention, and a GitHub file link names the repository to watch',async()=>{
 const h=await harness({state:running(),configPatch:{figma:false}});
 const exec=globalThis.chrome.scripting.executeScript;let seen=null;
 globalThis.chrome.scripting.executeScript=async a=>{if(a.args[0].mode==='send')seen=a.args[0].figma;return exec(a);};
 await h.fireAlarm();assert.equal(seen,false);assert.equal(h.db.state.sent,1);
 const {detectGithub,validateConfig}=await import('../modern/chrome/policy.mjs');
 assert.deepEqual(detectGithub('Gitの固定手順 https://github.com/m-shogo/vamp-pon/blob/main/docs/agent-work/X.md を開き'),{repo:'m-shogo/vamp-pon',branch:'main'});
 assert.throws(()=>validateConfig({...config,figma:'no'}),/CONFIG_INVALID/);
});
test('a new chat that is "full" again before any normal post stops instead of creating chats forever',async()=>{
 const recent=Date.now()-3*60000;
 const h=await harness({state:running(),configPatch:projectConfig,probe:'CONVERSATION_FULL',stored:{rolloverHistory:[{number:2,at:recent,trigger:'CONVERSATION_FULL',to:OLD_URL}],lastSent:{confirmedAt:recent,kind:'ROLLOVER'}}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,0,'no third chat');assert.equal(h.db.state.enabled,false);assert.equal(h.db.state.reason,'ROLLOVER_LOOP');
 const ok=await harness({state:running(),configPatch:projectConfig,probe:'CONVERSATION_FULL',stored:{rolloverHistory:[{number:2,at:recent,trigger:'CONVERSATION_FULL',to:OLD_URL}],lastSent:{confirmedAt:Date.now()-60000,kind:'NORMAL'}}});
 ok.tabs[0].url=OLD_URL;
 await ok.fireAlarm();
 assert.equal(ok.initialCalls.length,1,'a chat that did take normal posts is handed over as usual');
});
test('fresh-chat mode posts each message in a brand-new chat once the current one is idle, without the loop guard or a notice',async()=>{
 globalThis.__notes=[];
 const h=await harness({state:running(),configPatch:{...projectConfig,freshChat:true,prompt:'画像を1件進めて'},stored:{rolloverHistory:[{number:2,at:Date.now()-60000,trigger:'FRESH_CHAT',to:OLD_URL}],lastSent:{confirmedAt:Date.now()-60000,kind:'ROLLOVER'}}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);assert.equal(h.initialCalls[0].prompt,'画像を1件進めて','the message alone, no handover preamble');
 assert.equal(h.db.config.url,NEW_URL);assert.equal(h.db.state.enabled,true);assert.equal(h.db.rolloverHistory.at(-1).trigger,'FRESH_CHAT');
 assert.equal(globalThis.__notes.filter(n=>n.id.startsWith('figma-rollover')).length,0);
 const busy=await harness({state:running(),configPatch:{...projectConfig,freshChat:true},probe:{event:'BUSY',assistantLength:5}});
 busy.tabs[0].url=OLD_URL;await busy.fireAlarm();assert.equal(busy.initialCalls.length,0,'waits while the current chat is still working');
});
test('fresh chat preserves an image tab with no Drive link and reports the observation',async()=>{
 const h=await harness({state:running(),configPatch:{...projectConfig,freshChat:true,figma:false},probe:{event:'IDLE_EMPTY',imageDelivery:{image:true,driveLink:false}}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 assert.equal(h.db.config.url,NEW_URL);
 assert.equal(h.db.lastRollover.keepOldTab,true);
 assert.equal(h.db.lastRollover.closedOldTabs,0);
 assert.ok(h.tabs.some(t=>t.url===OLD_URL));
 const text=report({...(await h.message({action:'status'})),uiBuild:'0.20.5',extra:{}});
 assert.match(text,/画像あり \/ Driveリンク未検出/);
 assert.match(text,/タブを保持/);
});
test('confirmed handover clears the active offline streak and retains history',async()=>{
 const last=Date.now()-60000;
 const h=await harness({state:running(),configPatch:{...projectConfig,freshChat:true},stored:{recovery:{
  streak:{cause:'OFFLINE',count:16,since:last-60000,last},skipLog:[{cause:'OFFLINE',at:last}]
 }}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 assert.equal(h.db.config.url,NEW_URL);
 assert.equal(h.db.recovery.streak,undefined);
 assert.equal(h.db.recovery.skipLog.length,1);
});
test('image queue waits when empty and posts an approved candidate only once',async()=>{
 const net=defaultNet(),base=net.fetch;
 let assets=[],httpStatus=200;
 net.fetch=async(url,init)=>url.includes('/contents/')?
  {status:httpStatus,json:async()=>queueBody(assets)}:base(url,init);
 const h=await harness({state:running(),net,configPatch:{...projectConfig,figma:false,freshChat:true,
  github:{repo:'o/r',branch:'main',stopOnPr:null},imageQueuePath:'docs/jobs.json'}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,0);
 assert.equal(h.db.imageQueueCheck.status,'WAITING');
 assert.match(report({...h.db,uiBuild:'0.20.5'}),/画像制作キューの更新を待っています/);
 assets=[{id:'stage1-background',queueStatus:'ready',activation:'human-approved-single-candidate',progress:{
  approvedRun:{count:1,version:'v02',driveFileName:'yorunoshirube-stage1-background-v02.png'}
 },generate:'夜道の地面パッチだけ。'}];
 h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);
 assert.match(h.initialCalls[0].prompt,/^stage1-background v02 の候補画像を1枚だけ生成してください。夜道の地面パッチだけ。/);
 assert.match(h.initialCalls[0].prompt,/生成後は再生成や加工をしないでください。$/);
 assert.equal(h.initialCalls[0].imageTool,true,'image posts carry the Create image chip');
 assert.equal(h.db.imageDelivery.phase,'POSTED');
 assert.equal(Object.keys(h.db.imageQueueReceipts).length,1);
 h.db.imageDelivery={...h.db.imageDelivery,phase:'LINKED'};
 h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);
 assert.equal(h.db.imageQueueCheck.status,'WAITING');
 assert.match(report(h.db),/Driveリンクあり（実ファイル未照合）/);
 assets[0].queueStatus='external-qa';
 assets[0].progress.candidateV02={version:'v02',storage:{
  status:'verified',provider:'google-drive',candidateKey:h.db.imageDelivery.file,sha256:'a'.repeat(64)
 }};
 h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.match(report(h.db),/Drive原本の照合済み（作業表）/);
 assert.equal(h.initialCalls.length,1);
 httpStatus=503;
 h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);
 assert.equal(h.db.imageQueueCheck.status,'UNAVAILABLE');
 assert.match(report({...h.db,uiBuild:'0.20.5'}),/画像制作キューを取得できませんでした/);
});
test('image queue: a queue past the old 150000-character base64 cap is still read and its job is sent',async()=>{
 const net=defaultNet(),base=net.fetch;
 const row={id:'char-asa-design-sheet-04',queueStatus:'ready',activation:'human-approved-single-candidate',generate:'地面だけ。',
  progress:{approvedRun:{count:1,version:'v01',driveFileName:'yorunoshirube-char-asa-design-sheet-04-v01.png'}}};
 const body=queueBody([row],{notes:'あ'.repeat(40000)});
 assert.ok(body.content.length>150000&&body.size<1000000,'fixture is past the old cap and inside the API inline limit');
 net.fetch=async(url,init)=>url.includes('/contents/')?{status:200,json:async()=>body}:base(url,init);
 const h=await harness({state:running(),net,probe:()=>({event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:false,driveLink:false}}),
  initial:()=>({event:'CONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT',newUrl:NEW_URL,turnKey:'t1'}),configPatch:{...projectConfig,figma:false,freshChat:true,
  github:{repo:'o/r',branch:'main',stopOnPr:null},imageQueuePath:'docs/jobs.json'}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 assert.notEqual(h.db.imageQueueCheck?.status,'UNAVAILABLE');
 assert.equal(h.initialCalls.length,1);
 assert.match(h.initialCalls[0].prompt,/char-asa-design-sheet-04 v01/);
});
test('local-setup.json is applied once on an update: settings change and the stopped 案件 starts',async()=>{
 const net=defaultNet();const base=net.fetch;let served=0;
 const setup={id:'s1',profiles:[{match:{project:OLD_URL.match(/g-p-[0-9a-f]{32}/)[0]},set:{figma:false,freshChat:true,prompt:'新しい固定文',alwaysText:'',url:'https://evil.example/'},start:true},{match:{name:'無い案件'},set:{figma:false}}]};
 net.fetch=async(url,init)=>String(url).endsWith('local-setup.json')?(served++,{ok:true,status:200,json:async()=>structuredClone(setup)}):base(url,init);
 const h=await harness({net,configPatch:projectConfig,state:{...initialState(),enabled:false,reason:'ROLLOVER_LOOP'}});
 globalThis.__onInstalled({reason:'update'});await new Promise(r=>setTimeout(r,50));await h.message({action:'status'});
 assert.equal(h.db.config.figma,false);assert.equal(h.db.config.freshChat,true);assert.equal(h.db.config.prompt,'新しい固定文');
 assert.equal(h.db.config.url,OLD_URL,'fields outside the allow-list are ignored');
 assert.equal(h.db.state.enabled,true);assert.ok(h.alarm.when<=Date.now()+61000,'sends within a minute');
 assert.equal(h.db.localSetupApplied.results[1].event,'SETUP_NO_MATCH');
 h.db.config.figma=true;
 globalThis.__onInstalled({reason:'update'});await new Promise(r=>setTimeout(r,50));await h.message({action:'status'});
 assert.equal(h.db.config.figma,true,'the same setup id is not applied twice');assert.equal(served,2);
});
test('without local-setup.json an update changes nothing',async()=>{
 const h=await harness({state:running()});
 globalThis.__onInstalled({reason:'update'});await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
 assert.equal(h.db.localSetupApplied,undefined);assert.equal(h.db.state.reason,'RESUMED_AFTER_UPDATE');
});
test('the settings page, the worker and the manifest carry the same build',async()=>{
 const {readFile}=await import('node:fs/promises');const dir=new URL('../modern/chrome/',import.meta.url);
 const ui=(await readFile(new URL('popup.mjs',dir),'utf8')).match(/UI_BUILD='([^']+)'/)[1];
 const worker=(await readFile(new URL('worker.mjs',dir),'utf8')).match(/WORKER_BUILD='([^']+)'/)[1];
 const manifest=JSON.parse(await readFile(new URL('manifest.json',dir),'utf8')).version;
 assert.equal(ui,worker);assert.equal(worker,manifest);
});
test('a draft left on the project page does not stop a fresh-chat handover',async()=>{
 const init=n=>n===1?{event:'DRAFT_EXISTS',phase:'PREFLIGHT',clickAttempted:false}:{event:'CONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT',newUrl:NEW_URL,turnKey:'t-init'};
 let n=0;globalThis.__clearInitial=undefined;
 const h=await harness({state:running(),configPatch:{...projectConfig,freshChat:true,prompt:'画像を1件進めて'},initial:()=>init(++n)});
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,2,'tried again after clearing');assert.equal(h.db.draftBackup.text,'前に打った文');
 assert.equal(h.db.config.url,NEW_URL);assert.equal(h.db.state.enabled,true);
 globalThis.__clearInitial={event:'DRAFT_HAS_ATTACHMENT',phase:'PREFLIGHT',clickAttempted:false};
 const k=await harness({state:running(),configPatch:{...projectConfig,freshChat:true,prompt:'画像を1件進めて'},initial:()=>({event:'DRAFT_EXISTS',phase:'PREFLIGHT',clickAttempted:false})});
 await k.fireAlarm();globalThis.__clearInitial=undefined;
 assert.equal(k.db.state.enabled,true,'the schedule keeps going');assert.equal(k.db.state.pending,null);assert.equal(k.db.rollover,undefined);
 assert.ok(k.alarm,'next slot is scheduled');
});
test('a newer version on disk reloads the extension by itself, but never during an unsettled send',async()=>{
 const make=async state=>{
  const net=defaultNet();const base=net.fetch;
  net.fetch=async(url,init)=>String(url).endsWith('manifest.json')?{ok:true,status:200,json:async()=>({version:'9.9.9'})}:base(url,init);
  const h=await harness({net,state});let reloads=0;
  globalThis.chrome.runtime.getManifest=()=>({version:'0.16.0'});globalThis.chrome.runtime.reload=()=>{reloads++;};
  await h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
  return {h,reloads:()=>reloads};
 };
 const a=await make(running());assert.equal(a.reloads(),1);assert.equal(a.h.db.lastSelfReload.to,'9.9.9');
 const b=await make({...running(),pending:'p',reason:'ATTEMPTING'});assert.equal(b.reloads(),0,'waits while a send is unsettled');
 const c=await make({...running(),enabled:false,pending:'p',reason:'ROLLOVER_RECONCILE_REQUIRED'});c.h.db.rollover={phase:'RECONCILE',attempt:'p'};await c.h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await c.h.message({action:'status'});assert.ok(c.reloads()>=1,'a stored wait for a person does not block an update');
});
test('max thinking effort is passed to every send and shown in the report',async()=>{
 const h=await harness({state:running(),configPatch:{maxEffort:true},outcome:{event:'CONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT',turnKey:'k1',effort:{before:'Instant',after:'High',ok:true}}});
 await h.fireAlarm();
 assert.equal(h.db.state.sent,1);assert.equal(h.db.attemptDetails.outcome.effort.after,'High');
 const {report}=await import('../modern/chrome/presentation.mjs');
 const text=report({...(await h.message({action:'status'})),uiBuild:'0.20.5',extra:{}});
 assert.match(text,/思考の強さ: 毎回最大 \/ 最後の送信: 最大にした（Instant → High）/);
});
test('a handover left for a person as "not found" is re-checked once by a new build and then continues',async()=>{
 let verifyResult={event:'INITIAL_NOT_FOUND'};
 const h=await harness({configPatch:{...projectConfig,freshChat:true},state:running(),probe:'IDLE_EMPTY',initial:()=>({event:'RESULT_UNKNOWN',cause:'UI_TIMEOUT',clickAttempted:true,phase:'VERIFY_RECEIPT',newUrl:NEW_URL}),verifyInitial:()=>verifyResult});
 await h.fireAlarm();
 for(let i=0;i<6&&h.db.rollover?.phase==='VERIFY';i++)await h.fireAlarm('figma-rollover-verify');
 assert.equal(h.db.rollover.phase,'RECONCILE');assert.equal(h.db.state.enabled,false);
 verifyResult={event:'INITIAL_VERIFIED',newUrl:NEW_URL,turnKey:'t9'};
 await h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
 assert.equal(h.db.rollover.phase,'VERIFY');assert.equal(h.db.rollover.recheckedBy,'0.20.5');
 await h.fireAlarm('figma-rollover-verify');
 assert.equal(h.db.rollover,undefined);assert.equal(h.db.config.url,NEW_URL);assert.equal(h.db.state.enabled,true,'the schedule continues');
 assert.equal(h.initialCalls.length,1,'never posted twice');
});
test('local setup blocked by an unsettled send is retried on a later check',async()=>{
 const net=defaultNet();const base=net.fetch;
 net.fetch=async(url,init)=>String(url).endsWith('local-setup.json')?{ok:true,status:200,json:async()=>({id:'s2',profiles:[{match:{project:OLD_URL.match(/g-p-[0-9a-f]{32}/)[0]},set:{maxEffort:true}}]})}:base(url,init);
 const h=await harness({net,configPatch:projectConfig,state:{...running(),pending:'p',reason:'ATTEMPTING'},alarmPresent:true});
 await h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
 assert.equal(h.db.localSetupApplied.id,null);assert.equal(h.db.config.maxEffort,undefined);
 h.db.state={...h.db.state,pending:null,reason:'SCHEDULED'};
 await h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
 assert.equal(h.db.localSetupApplied.id,'s2');assert.equal(h.db.config.maxEffort,true);
});

test('image follow-up: waits for the image, saves the original to Downloads, posts nothing more, then moves on',async()=>{
 const {createHash}=await import('node:crypto');
 const png=Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452','hex'),Buffer.from('0000046200000578','hex'),Buffer.alloc(40,7)]);
 const sha=createHash('sha256').update(png).digest('hex');
 const net=defaultNet(),base=net.fetch;
 const row=(id,v)=>({id,queueStatus:'ready',activation:'human-approved-single-candidate',generate:'地面だけ。',progress:{approvedRun:{count:1,version:v,driveFileName:`yorunoshirube-${id}-${v}.png`}}});
 let assets=[row('stage1-background','v04')];
 net.fetch=async(url,init)=>url.includes('/contents/')?
  {status:200,json:async()=>queueBody(assets)}:base(url,init);
 let look={event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:false,driveLink:false}};
 let read={event:'IMAGE_NOT_LOADED',count:0};
 const THIRD_URL=NEW_URL.replace('22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333');
 let n=0;
 const h=await harness({state:running(),net,probe:()=>look,readImage:()=>read,initial:()=>({event:'CONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT',newUrl:++n===1?NEW_URL:THIRD_URL,turnKey:'t'+n}),configPatch:{...projectConfig,figma:false,freshChat:true,
  github:{repo:'o/r',branch:'main',stopOnPr:null},imageQueuePath:'docs/jobs.json'}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);assert.equal(h.db.config.url,NEW_URL);
 assert.doesNotMatch(h.initialCalls[0].prompt,/Drive/,'the job no longer asks for a Drive save');
 // Generating: wait, post nothing.
 look={event:'BUSY'};h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.equal(h.calls,0);assert.equal(h.initialCalls.length,1);assert.equal(h.db.state.reason,'IMAGE_GENERATING');
 // Image shown but not loaded yet: wait again, nothing posted or saved.
 look={event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:true,driveLink:false}};h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.equal(h.calls,0);assert.equal(h.downloads.length,0);assert.equal(h.db.imageDelivery.lastEvent,'IMAGE_IMAGE_NOT_LOADED');
 // Loaded: the original goes to Downloads/vamp-pon-originals/<file>, closed as DOWNLOADED.
 read={event:'IMAGE_READ',size:png.length,width:1122,height:1400,base64:png.toString('base64')};h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.equal(h.calls,0,'no save prompt is posted');
 assert.equal(h.downloads.length,1);
 assert.equal(h.downloads[0].filename,'vamp-pon-originals/yorunoshirube-stage1-background-v04.png');
 assert.equal(h.downloads[0].url,'data:image/png;base64,'+png.toString('base64'));
 assert.equal(h.downloads[0].saveAs,false);
 const done=h.db.imageDeliveryHistory.at(-1);
 assert.equal(done.phase,'DOWNLOADED');assert.equal(done.original.sha256,sha);assert.equal(done.original.size,png.length);
 assert.equal(JSON.stringify(h.db).includes(png.toString('base64')),false,'image bytes are not stored');
 // The next job goes to a new chat.
 assets=[row('stage1-background','v04'),row('pickup-exp','v02')];
 look={event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:false,driveLink:false}};h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.equal(h.initialCalls.length,2);assert.match(h.initialCalls[1].prompt,/^pickup-exp v02/);
 assert.equal(h.db.config.url,THIRD_URL);
 const text=report({...(await h.message({action:'status'})),uiBuild:'0.20.5',extra:{}});
 assert.match(text,/画像制作の進み具合: pickup-exp v02 \/ 投稿済み・生成待ち/);
});
test('image follow-up: an interrupted download is retried at the next check, then stalls',async()=>{
 const png=Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452','hex'),Buffer.alloc(24,1)]);
 const net=defaultNet(),base=net.fetch;
 const assets=[{id:'enemy-onbu',queueStatus:'ready',activation:'human-approved-single-candidate',generate:'敵1体。',progress:{approvedRun:{count:1,version:'v01',driveFileName:'yorunoshirube-enemy-onbu-v01.png'}}}];
 net.fetch=async(url,init)=>url.includes('/contents/')?
  {status:200,json:async()=>queueBody(assets)}:base(url,init);
 let state='interrupted';
 const h=await harness({state:running(),net,probe:{event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:true,driveLink:false}},download:()=>state,
  readImage:()=>({event:'IMAGE_READ',size:png.length,width:1,height:1,base64:png.toString('base64')}),configPatch:{...projectConfig,figma:false,freshChat:true,
  github:{repo:'o/r',branch:'main',stopOnPr:null},imageQueuePath:'docs/jobs.json'}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 h.db.state.nextDue=Date.now()-1;await h.fireAlarm();
 assert.equal(h.downloads.length,1);assert.equal(h.db.imageDelivery.phase,'POSTED');assert.equal(h.db.imageDelivery.lastEvent,'IMAGE_DOWNLOAD_INTERRUPTED');
 state='complete';h.db.state.nextDue=Date.now()-1;await h.fireAlarm();
 assert.equal(h.downloads.length,2);assert.equal(h.db.imageDeliveryHistory.at(-1).phase,'DOWNLOADED');
 assert.equal(h.calls,0);
});
test('image follow-up: no image retries once with the chip; a Drive link closes it',async()=>{
 const net=defaultNet(),base=net.fetch;
 const assets=[{id:'enemy-onbu',queueStatus:'ready',activation:'human-approved-single-candidate',generate:'敵1体。',progress:{approvedRun:{count:1,version:'v01',driveFileName:'yorunoshirube-enemy-onbu-v01.png'}}}];
 net.fetch=async(url,init)=>url.includes('/contents/')?
  {status:200,json:async()=>queueBody(assets)}:base(url,init);
 let look={event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:false,driveLink:false}};
 const h=await harness({state:running(),net,probe:()=>look,configPatch:{...projectConfig,figma:false,freshChat:true,
  github:{repo:'o/r',branch:'main',stopOnPr:null},imageQueuePath:'docs/jobs.json'},
  outcome:{event:'CONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT',turnKey:'k-retry'}});
 h.tabs[0].url=OLD_URL;
 await h.fireAlarm();
 h.db.state.nextDue=Date.now()-1;await h.fireAlarm();
 assert.equal(h.calls,1);assert.equal(h.db.imageDelivery.phase,'RETRY_REQUESTED');assert.equal(h.db.attemptDetails.imageTool,true);
 look={event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:true,driveLink:true}};h.db.state.nextDue=Date.now()-1;
 await h.fireAlarm();
 assert.equal(h.calls,1);assert.equal(h.db.imageDeliveryHistory.at(-1).phase,'LINKED');
 assert.equal(h.db.state.reason!=='IMAGE_GENERATING',true);
});
test('a re-read that gave up on an automatic post is retried once by a new build; a manual one is left',async()=>{
 const st={...initialState(),enabled:false,pending:'p1',reason:'RECONCILE_REQUIRED',lastAttempt:Date.now()-600000};
 const h=await harness({state:st,stored:{attemptDetails:{at:Date.now()-600000,url:config.url,prompt:'保存だけ',attempt:'p1',kind:'IMAGE_SAVE'}},alarmPresent:false});
 await h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
 assert.equal(h.db.state.reason,'RESULT_UNKNOWN_AUTO');assert.equal(h.db.state.enabled,true);assert.equal(h.db.attemptDetails.recheckedBy,'0.20.5');
 await h.fireAlarm();
 assert.equal(h.db.state.pending,null);assert.equal(h.db.state.reason,'CONFIRMED_BY_EXTENSION');assert.equal(h.calls,0,'never resent');
 assert.equal(h.verifyPostedArgs[0].prompt,'保存だけ');
 const m=await harness({state:st,stored:{attemptDetails:{at:Date.now()-600000,url:config.url,prompt:'手動',attempt:'p1'}},alarmPresent:false});
 await m.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await m.message({action:'status'});
 assert.equal(m.db.state.reason,'RECONCILE_REQUIRED');assert.equal(m.db.state.enabled,false);
});
test('image queue attaches the approved reference image, and holds the post when it does not match',async()=>{
 const {createHash}=await import('node:crypto');
 const png=Buffer.from('89504e470d0a1a0a0000000d49484452','hex');
 const sha=createHash('sha256').update(png).digest('hex');
 const net=defaultNet(),base=net.fetch;
 const row=ref=>({id:'stage1-background',queueStatus:'ready',activation:'human-approved-single-candidate',generate:'地面だけ。',progress:{approvedRun:{count:1,version:'v06',driveFileName:'yorunoshirube-stage1-background-v06.png',referenceImage:ref}}});
 let assets=[row({path:'docs/agent-work/refs/ground.png',sha256:'0'.repeat(64)})],refHits=0;
 net.fetch=async(url,init)=>url.includes('/contents/docs/agent-work/refs/')?(refHits++,{status:200,json:async()=>({type:'file',encoding:'base64',size:png.length,content:png.toString('base64').replace(/(.{8})/g,'$1\n')})}):
  url.includes('/contents/')?{status:200,json:async()=>queueBody(assets)}:base(url,init);
 let look={event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:false,driveLink:false}};
 const h=await harness({state:running(),net,probe:()=>look,configPatch:{...projectConfig,figma:false,freshChat:true,
  github:{repo:'o/r',branch:'main',stopOnPr:null},imageQueuePath:'docs/jobs.json'},
  outcome:{event:'CONFIRMED',clickAttempted:true,phase:'VERIFY_RECEIPT',turnKey:'k-retry'}});
 const sent=[],exec=globalThis.chrome.scripting.executeScript;
 globalThis.chrome.scripting.executeScript=async o=>{if(o.args[0].mode==='send')sent.push(o.args[0]);return exec(o);};
 h.tabs[0].url=OLD_URL;
 // Hash mismatch: nothing is posted and the job stays open.
 await h.fireAlarm();
 assert.equal(refHits,1);assert.equal(h.initialCalls.length,0);assert.equal(h.db.state.reason,'IMAGE_REFERENCE_UNAVAILABLE');
 assert.equal(Object.keys(h.db.imageQueueReceipts??{}).length,0);
 // Matching hash: the post carries the image and names it.
 assets=[row({path:'docs/agent-work/refs/ground.png',sha256:sha})];
 h.db.state.nextDue=Date.now()-1;await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);
 const a=h.initialCalls[0].attachment;
 assert.deepEqual({name:a.name,type:a.type,bytes:Buffer.from(a.base64,'base64').toString('hex')},{name:'ground.png',type:'image/png',bytes:png.toString('hex')});
 assert.match(h.initialCalls[0].prompt,/添付した参照画像（ground\.png）/);
 assert.equal(JSON.stringify(h.db).includes(a.base64),false,'image bytes are not stored');
 // No image: the one retry carries the reference again.
 h.db.state.nextDue=Date.now()-1;await h.fireAlarm();
 assert.equal(sent.length,1);assert.equal(sent[0].imageTool,true);assert.equal(sent[0].attachment.name,'ground.png');
 // A bad path is never fetched.
 assets=[{...row({path:'../secret.png',sha256:sha}),id:'enemy-onbu',progress:{approvedRun:{count:1,version:'v01',driveFileName:'yorunoshirube-enemy-onbu-v01.png',referenceImage:{path:'../secret.png',sha256:sha}}}}];
 look={event:'IDLE_EMPTY',replyState:'DONE',imageDelivery:{image:true,driveLink:true}};
 const before=refHits;h.db.state.nextDue=Date.now()-1;await h.fireAlarm();h.db.state.nextDue=Date.now()-1;await h.fireAlarm();
 assert.equal(h.initialCalls.length,1);assert.equal(refHits,before);
});
test('a handover orphaned in WAIT_NEW_CHAT on the project page is cleared and the schedule resumes; a young one is left',async()=>{
 const PROJECT=`https://chatgpt.com/g/${GP}/project`;
 const txn=(age)=>({attempt:'r93',trigger:'FRESH_CHAT',number:93,keepOldTab:false,imageJob:{key:'k',id:'stage1-background',version:'v08',file:'yorunoshirube-stage1-background-v08.png'},fromUrl:OLD_URL,projectPath:`/g/${GP}/project`,text:'stage1-background v08 の候補画像を1枚だけ生成してください。',startedAt:Date.now()-age,phase:'WAIT_NEW_CHAT',continueAfter:true,tabId:50,newUrl:null,verifyTries:0,cause:null});
 const st={...running(),enabled:false,pending:'r93',reason:'ATTEMPTING',lastAttempt:Date.now()-3*3600000};
 const young=await harness({state:st,alarmPresent:false,configPatch:projectConfig,stored:{rollover:txn(5*60000)},extraTabs:[{id:50,url:PROJECT,status:'complete'}]});
 await young.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await young.message({action:'status'});
 assert.equal(young.db.rollover.phase,'WAIT_NEW_CHAT');assert.equal(young.removed.length,0);
 const h=await harness({state:st,alarmPresent:false,configPatch:projectConfig,stored:{rollover:txn(3*3600000)},extraTabs:[{id:50,url:PROJECT,status:'complete'}]});
 await h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
 assert.equal(h.db.rollover,undefined);
 assert.ok(h.modes.includes('clear-initial-draft'));assert.deepEqual(h.removed,[50]);
 assert.equal(h.db.lastRollover.how,'AUTO_ORPHAN_NOT_POSTED');
 assert.equal(h.db.state.pending,null);assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.reason,'ROLLOVER_ORPHAN_RESUMED');
 assert.ok(h.alarm,'the schedule is armed again');
 assert.equal(Object.keys(h.db.imageQueueReceipts??{}).length,0,'the job stays open, so it is posted again');
 assert.equal(h.initialCalls.length,0,'nothing is posted by the recovery itself');
 // A manual stop is not undone.
 const m=await harness({state:{...st,reason:'USER_STOP'},alarmPresent:false,configPatch:projectConfig,stored:{rollover:txn(3*3600000)},extraTabs:[{id:50,url:PROJECT,status:'complete'}]});
 await m.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await m.message({action:'status'});
 assert.equal(m.db.rollover,undefined);assert.equal(m.db.state.enabled,false);assert.equal(m.db.state.reason,'ROLLOVER_ABANDONED');
});
test('an orphaned handover whose tab reached a chat is re-read, and one whose tab is gone goes to a person',async()=>{
 const txn={attempt:'r1',trigger:'FRESH_CHAT',number:9,keepOldTab:false,imageJob:null,fromUrl:OLD_URL,projectPath:`/g/${GP}/project`,text:'続けて',startedAt:Date.now()-3600000,phase:'WAIT_NEW_CHAT',continueAfter:true,tabId:50,newUrl:null,verifyTries:0,cause:null};
 const st={...running(),enabled:false,pending:'r1',reason:'ATTEMPTING'};
 const h=await harness({state:st,alarmPresent:false,configPatch:projectConfig,stored:{rollover:txn},extraTabs:[{id:50,url:NEW_URL+'?x=1',status:'complete'}]});
 await h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});
 assert.equal(h.db.rollover.phase,'VERIFY');assert.equal(h.db.rollover.newUrl,NEW_URL);assert.equal(h.removed.length,0);
 assert.ok(h.alarms[`figma-rollover-verify`]||Object.keys(h.alarms).some(k=>k.startsWith('figma-rollover-verify')));
 const g=await harness({state:st,alarmPresent:false,configPatch:projectConfig,stored:{rollover:txn}});
 await g.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await g.message({action:'status'});
 assert.equal(g.db.rollover.phase,'RECONCILE');assert.equal(g.db.rollover.cause,'ROLLOVER_TAB_UNAVAILABLE');
});
test('after a browser restart the orphaned handover tab is found again by our own unsent text',async()=>{
 const PROJECT=`https://chatgpt.com/g/${GP}/project`;
 const txn={attempt:'r93',trigger:'FRESH_CHAT',number:93,keepOldTab:false,imageJob:{key:'k',id:'stage1-background',version:'v08',file:'yorunoshirube-stage1-background-v08.png'},fromUrl:OLD_URL,projectPath:`/g/${GP}/project`,text:'stage1-background v08 の候補画像を1枚だけ生成してください。',startedAt:Date.now()-3*3600000,phase:'WAIT_NEW_CHAT',continueAfter:true,tabId:999,newUrl:null,verifyTries:0,cause:null};
 const st={...running(),enabled:false,pending:'r93',reason:'INSTALLED_OR_UPDATED'};
 const mk=async own=>{const h=await harness({state:st,alarmPresent:false,configPatch:projectConfig,stored:{rollover:txn},extraTabs:[{id:61,url:PROJECT,status:'complete'}]});
  const exec=globalThis.chrome.scripting.executeScript;
  globalThis.chrome.scripting.executeScript=async o=>o.args[0].mode==='initial-draft-state'?[{result:{event:'DRAFT_STATE',composer:true,ownText:own}}]:exec(o);
  await h.fireAlarm('figma-self-check');await new Promise(r=>setTimeout(r,30));await h.message({action:'status'});return h;};
 const h=await mk(true);
 assert.equal(h.db.rollover,undefined);assert.deepEqual(h.removed,[61]);
 assert.equal(h.db.state.enabled,true);assert.equal(h.db.state.reason,'ROLLOVER_ORPHAN_RESUMED');
 const other=await mk(false);
 assert.equal(other.db.rollover.phase,'RECONCILE');assert.equal(other.removed.length,0);
});
