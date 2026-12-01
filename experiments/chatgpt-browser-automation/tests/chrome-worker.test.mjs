// Exercises the actual service-worker message API with an in-memory Chrome API.
// No browser UI simulation or live-send claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CONNECTOR,initialState,validateConfig,normalizeText,recoveredDue} from '../modern/chrome/policy.mjs';
const config={version:1,url:'https://chatgpt.com/c/00000000-0000-0000-0000-000000000000',connector:CONNECTOR,prompt:'慎重に進んで',intervalMinutes:60,owner:'this-mac',exclusiveOwnerConfirmed:true};
async function harness({outcome='CONFIRMED',state=initialState(),probe='IDLE_EMPTY',verify={event:'POSTED_VERIFIED',turnKey:'k-new'},stored={},alarmPresent=state.enabled}={}){
  const db={config:structuredClone(config),state:structuredClone(state),...structuredClone(stored)};
  let listener,alarmListener,alarm=alarmPresent?{when:Date.now()+3600000}:null,calls=0,verifies=0,ready,release;
  const entered=new Promise(resolve=>ready=resolve);
  const hold=new Promise(resolve=>release=resolve);
  globalThis.chrome={
    storage:{local:{get:async()=>structuredClone(db),set:async values=>Object.assign(db,structuredClone(values))}},
    action:{setBadgeText:async()=>{}},
    tabs:{query:async()=>[{id:1,url:db.config.url}]},
    alarms:{get:async()=>alarm,clear:async()=>{alarm=null;},create:async(_name,a)=>{alarm=a;},onAlarm:{addListener(fn){alarmListener=fn;}}},
    scripting:{executeScript:async ({args})=>{
      if(args[0].mode==='probe')return [{result:{event:probe}}];
      if(args[0].mode==='verify-posted'){verifies++;return [{result:verify}];}
      calls++;assert.ok(db.state.pending,'intent must be persisted before any UI send');
      if(outcome==='HOLD'){ready();await hold;return [{result:{event:db.state.reason==='ATTEMPTING'?'CONFIRMED':'CANCELLED'}}];}
      return [{result:typeof outcome==='string'?{event:outcome}:outcome}];
    }},
    runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener(fn){listener=fn;}},onStartup:{addListener(){}},onInstalled:{addListener(){}}}
  };
  await import('../modern/chrome/worker.mjs?run='+crypto.randomUUID());
  const message=msg=>new Promise(resolve=>listener(msg,{id:'test',url:'chrome-extension://test/popup.html',tab:{id:2}},resolve));
  await message({action:'status'}); // Wait for startup recovery.
  const fireAlarm=async()=>{alarmListener({name:'figma-continuation'});await message({action:'status'});};
  return {db,message,fireAlarm,get alarm(){return alarm;},get calls(){return calls;},get verifies(){return verifies;},entered,release,rejects:sender=>listener({action:'once'},sender,()=>{throw Error('Unexpected reply');})===false};
}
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
 assert.equal(result.workerBuild,'0.3.0');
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
