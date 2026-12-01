import {validateConfig,initialState,validState,gate,recoveredDue,nextZeroOutput,nextSummaryAt,label} from './policy.mjs';
import {operate} from './adapter.mjs';
import {postSlack,fetchBranchHead,fetchPullState} from './remote.mjs';
import {stopNotice,zeroOutputNotice,summaryText,prMergedNotice} from './presentation.mjs';
const ALARM='figma-continuation';
const SUMMARY_ALARM='figma-summary';
const WORKER_BUILD='0.4.0';
// Stops the human already sees on screen, or that are the human's own action.
const QUIET_STOPS=['USER_STOP','INSTALLED_OR_UPDATED','CANCELLED','STOP_BEFORE_CONFIGURE','ACTION_INVALID'];
// Single writer in this extension. Persist pending BEFORE invoking the adapter.
let queue=Promise.resolve();
let cancellation=0;
let halted=false;
function serial(fn) { const next=queue.then(fn); queue=next.catch(()=>{}); return next; }
// slackToken is deliberately absent: status, reports and diagnostics never carry it.
const read=()=>chrome.storage.local.get(['config','state','lastResult','lastSent','attemptDetails','lastFailure','lastResolution','evidence','zeroOutput','lastSlack','prStop']);
async function notify(kind,text,{force=false}={}){
  const {config:c}=await read();
  if(!force&&!c?.slack?.enabled)return {status:'DISABLED'};
  const {slackToken}=await chrome.storage.local.get('slackToken');
  let result;
  try{result=await postSlack({token:slackToken,userId:c?.slack?.userId,text});}
  catch{result={status:'NETWORK_OR_RESPONSE_ERROR',stage:'UNKNOWN'};}
  // No automatic resend: a notice that may have arrived must not be duplicated.
  await chrome.storage.local.set({lastSlack:{at:Date.now(),kind,status:result.status,stage:result.stage??null,error:result.error??null}});
  return result;
}
async function notifyStop(reason){
  if(QUIET_STOPS.includes(reason))return;
  const data=await read();
  await notify('stop',stopNotice(data,reason));
}
// Evidence only: a moved branch is not proof that this post caused the work.
async function observeAfterPost(){
  const {config:c,zeroOutput,evidence}=await read();
  if(!c?.github)return;
  const head=await fetchBranchHead(c.github);
  const at=Date.now();
  if(head.status!=='OK'){await chrome.storage.local.set({evidence:{...(evidence??{}),lastCheck:{at,status:head.status,error:head.error??null}}});return;}
  const z=nextZeroOutput(zeroOutput,head);
  await chrome.storage.local.set({evidence:{sha:head.sha,url:head.url,committedAt:head.committedAt,observedAt:at,changed:z.changed,repo:c.github.repo,branch:c.github.branch,lastCheck:{at,status:'OK'}}});
  let notifiedForSha=z.notifiedForSha;
  if(z.notify){await notify('zero-output',zeroOutputNotice(c,z.count,head));notifiedForSha=head.sha;}
  await chrome.storage.local.set({zeroOutput:{sha:z.sha,count:z.count,notifiedForSha,at}});
  if(c.github.stopOnPr){
    const pr=await fetchPullState({repo:c.github.repo,number:c.github.stopOnPr});
    await chrome.storage.local.set({prStop:{at,number:c.github.stopOnPr,status:pr.status,merged:pr.merged??null,state:pr.state??null,url:pr.url??null}});
    if(pr.status==='OK'&&pr.merged){await stop('PR_MERGED');await notify('pr-merged',prMergedNotice(c,pr));return 'PR_MERGED';}
  }
  return null;
}
async function scheduleSummary(){
  const {config:c}=await read();
  await chrome.alarms.clear(SUMMARY_ALARM);
  if(c?.slack?.enabled&&c.slack.summaryTime)await chrome.alarms.create(SUMMARY_ALARM,{when:nextSummaryAt(c.slack.summaryTime,Date.now())});
}
const record=async event=>{
  const result={...event,at:Date.now()};
  const fields={lastResult:result};
  // Reconciliation and reload messages must not erase the original failure.
  if(event.event==='STOPPED'&&!['RECONCILE_REQUIRED','RESULT_UNKNOWN','USER_STOP'].includes(event.reason))fields.lastFailure=result;
  await chrome.storage.local.set(fields);
};
async function settleKnownPreSendStop(){
  const {state:s,attemptDetails:d}=await read();
  if(!validState(s)||!s.pending||d?.attempt!==s.pending||d.outcome?.clickAttempted!==false||
    !d.outcome.event||['CONFIRMED','RESULT_UNKNOWN'].includes(d.outcome.event))return false;
  await chrome.alarms.clear(ALARM);
  await chrome.storage.local.set({lastResolution:{at:Date.now(),attempt:s.pending,outcome:'ADAPTER_CONFIRMED_NOT_CLICKED',attemptDetails:d,clearedCooldown:s.nextDue},lastFailure:{...d.outcome,at:Date.now()}});
  await save({...s,pending:null,nextDue:null,enabled:false,reason:'PRE_SEND_STOP',lastOutputAt:Date.now()});
  await record({event:'PRE_SEND_STOP'});
  return true;
}
async function releaseVerifiedUnsentCooldown(){
  const {state:s,lastResolution:r,lastSent,attemptDetails}=await read();
  if(!validState(s)||s.enabled||s.pending||s.nextDue===null||s.lastAttempt===null||
    r?.outcome!=='HUMAN_CONFIRMED_NOT_POSTED'||!Number.isSafeInteger(r.at)||r.at<s.lastAttempt||
    (attemptDetails?.attempt&&attemptDetails.attempt!==r.attempt)||
    (lastSent?.confirmedAt>=s.lastAttempt))return;
  // Only an explicit resolution of the latest unposted attempt permits this.
  // No alarm or send is started; retain the prior deadline in the audit record.
  await chrome.storage.local.set({lastResolution:{...r,clearedCooldown:s.nextDue}});
  await save({...s,nextDue:null});
}
async function save(state) {
  await chrome.storage.local.set({state});
  await chrome.action.setBadgeText({text:state.enabled?'ON':'OFF'});
}
async function schedule(c,s) {
  await chrome.alarms.clear(ALARM);
  if(s.enabled && !s.pending && !halted) {
    await chrome.alarms.create(ALARM,{when:Math.max(Date.now()+60000,s.nextDue??Date.now()+c.intervalMinutes*60000)});
    if(halted)await chrome.alarms.clear(ALARM);
  }
}
async function tabFor(c) {
  const tabs=await chrome.tabs.query({url:'https://chatgpt.com/*'});
  const matches=tabs.filter(t=>t.url===c.url);
  if(matches.length!==1) throw Error(matches.length?'MULTIPLE_TARGET_TABS':'TARGET_TAB_MISSING');
  return matches[0];
}
async function invoke(c,tab,mode,attempt) {
  const r=await chrome.scripting.executeScript({target:{tabId:tab.id},func:operate,args:[{...c,mode,attempt}]});
  if(r.length!==1 || !r[0].result?.event) throw Error('ADAPTER_NO_RESULT');
  return r[0].result;
}
async function run(manual=false) {
  const generation=cancellation;
  await settleKnownPreSendStop();
  await releaseVerifiedUnsentCooldown();
  const {config:c,state:s}=await read(); const now=Date.now();
  const decision=gate(c,s,now,manual);
  // An alarm that fires before the saved deadline must be re-armed, or the
  // schedule silently ends.
  if(decision==='NOT_DUE'&&!manual&&s.enabled&&!s.pending)await schedule(c,s);
  if(decision==='NOT_DUE'||decision==='DISABLED') return {event:decision};
  if(decision!=='READY') throw Error(decision);
  if(manual)halted=false;
  const t=await tabFor(c);
  const probe=await invoke(c,t,'probe');
  if(probe.event==='BUSY') {
    const next={...s,skipped:s.skipped+1,lastOutputAt:now,nextDue:now+c.intervalMinutes*60000,reason:'BUSY'};
    await save(next); await schedule(c,next); return probe;
  }
  if(probe.event!=='IDLE_EMPTY') throw Error(probe.event);
  if(generation!==cancellation) throw Error('CANCELLED');
  const pending={...s,pending:crypto.randomUUID(),lastAttempt:now,lastOutputAt:now,nextDue:now+c.intervalMinutes*60000,reason:'ATTEMPTING'};
  const details={at:now,url:c.url,connector:c.connector,prompt:c.prompt,attempt:pending.pending};
  await chrome.storage.local.set({attemptDetails:details});
  await save(pending);
  if(generation!==cancellation||halted) throw Error('CANCELLED');
  const outcome=await invoke(c,t,'send',pending.pending);
  await chrome.storage.local.set({attemptDetails:{...details,outcome}});
  if(outcome.clickAttempted===false&&await settleKnownPreSendStop())return {event:'PRE_SEND_STOP'};
  if(outcome.event==='RESULT_UNKNOWN')await chrome.storage.local.set({lastFailure:{...outcome,at:Date.now()}});
  if(outcome.event!=='CONFIRMED') throw Error(outcome.event);
  const current=(await read()).state;
  const stopped=current.reason!=='ATTEMPTING';
  const next={...pending,enabled:current.enabled&&!halted,pending:null,sent:s.sent+1,lastOutputAt:Date.now(),reason:stopped?'CONFIRMED_AFTER_STOP':'CONFIRMED'};
  await chrome.storage.local.set({lastSent:{...details,confirmedAt:Date.now(),receipt:'USER_MESSAGE_CONFIRMED',turnKey:outcome.turnKey??null}});
  await save(next);
  if(halted)await stop('CONFIRMED_AFTER_STOP');
  else await schedule(c,next);
  let observed=null;
  try{observed=await observeAfterPost();}catch{}
  if(observed==='PR_MERGED')return {event:'STOPPED',reason:'PR_MERGED'};
  return outcome;
}
async function stop(reason='USER_STOP') {
  cancellation++;
  halted=true;
  await chrome.alarms.clear(ALARM);
  const {state,lastFailure}=await read();
  if(state?.pending&&!lastFailure&&!['ATTEMPTING','RECONCILE_REQUIRED','INSTALLED_OR_UPDATED','USER_STOP'].includes(state.reason))
    await chrome.storage.local.set({lastFailure:{event:'STOPPED',reason:state.reason,at:state.lastOutputAt}});
  await chrome.storage.local.set({cancelledAttempt:state?.pending??null});
  if(validState(state)) await save({...state,enabled:false,reason,lastOutputAt:Date.now()});
}
async function dispatch(msg) {
  if(msg.action==='status') {
    await settleKnownPreSendStop();await releaseVerifiedUnsentCooldown();
    const {slackToken}=await chrome.storage.local.get('slackToken');
    const {slackToken:_never,...data}=await read();
    return {...data,workerBuild:WORKER_BUILD,alarm:await chrome.alarms.get(ALARM),summaryAlarm:await chrome.alarms.get(SUMMARY_ALARM)??null,hasSlackToken:!!slackToken};
  }
  if(msg.action==='set-slack-token') {
    // Write-only: the token is never echoed back to the page.
    if(msg.token===null){await chrome.storage.local.remove('slackToken');return {event:'SLACK_TOKEN_CLEARED'};}
    // A typo here must not stop a running schedule, so report instead of throwing.
    if(typeof msg.token!=='string'||!/^xox[bp]-[A-Za-z0-9-]{10,}$/.test(msg.token))return {event:'SLACK_TOKEN_INVALID'};
    await chrome.storage.local.set({slackToken:msg.token});return {event:'SLACK_TOKEN_SAVED'};
  }
  if(msg.action==='slack-test') {
    const {config:c}=await read();validateConfig(c);
    const r=await notify('test',`${label(c)}\nSlackテスト：Figma継続送信からの通知経路の確認です。ChatGPTには何も送っていません。`,{force:true});
    return {event:'SLACK_TEST',status:r.status,stage:r.stage??null,error:r.error??null};
  }
  if(msg.action==='slack-summary') {
    const data=await read();validateConfig(data.config);
    const r=await notify('summary',summaryText(data),{force:true});
    return {event:'SLACK_SUMMARY',status:r.status,stage:r.stage??null,error:r.error??null};
  }
  if(msg.action==='reconcile-not-posted') {
    const {config:c,state:s,attemptDetails}=await read();validateConfig(c);
    if(!validState(s)||s.enabled||!s.pending||msg.expectedAttempt!==s.pending||msg.confirmed!==true)throw Error('RECONCILE_REQUIRED');
    const probe=await invoke(c,await tabFor(c),'probe');
    if(probe.event!=='IDLE_EMPTY')throw Error(probe.event);
    await chrome.storage.local.set({lastResolution:{at:Date.now(),attempt:s.pending,outcome:'HUMAN_CONFIRMED_NOT_POSTED',attemptDetails:attemptDetails??null,clearedCooldown:s.nextDue}});
    await save({...s,pending:null,nextDue:null,enabled:false,reason:'HUMAN_CONFIRMED_NOT_POSTED',lastOutputAt:Date.now()});
    return {event:'HUMAN_CONFIRMED_NOT_POSTED'};
  }
  if(msg.action==='reconcile-posted') {
    // The uncertain attempt did land. Releasing it as "not posted" would cause
    // a duplicate send, so record it once as sent and keep the schedule off.
    const {config:c,state:s,attemptDetails}=await read();validateConfig(c);
    if(!validState(s)||s.enabled||!s.pending||msg.expectedAttempt!==s.pending||msg.confirmed!==true)throw Error('RECONCILE_REQUIRED');
    const details=attemptDetails?.attempt===s.pending?attemptDetails:{at:s.lastAttempt,url:c.url,connector:c.connector,prompt:c.prompt,attempt:s.pending};
    const verified=await invoke({...c,prompt:details.prompt},await tabFor(c),'verify-posted');
    if(verified.event!=='POSTED_VERIFIED')throw Error(verified.event);
    const now=Date.now();
    // confirmedAt is when the post was re-checked, not when it was posted.
    await chrome.storage.local.set({
      lastSent:{...details,confirmedAt:now,attemptedAt:details.at??s.lastAttempt,receipt:'HUMAN_CONFIRMED_POSTED',turnKey:verified.turnKey},
      lastResolution:{at:now,attempt:s.pending,outcome:'HUMAN_CONFIRMED_POSTED',attemptDetails:attemptDetails??null}
    });
    await save({...s,pending:null,enabled:false,sent:s.sent+1,reason:'HUMAN_CONFIRMED_POSTED',lastOutputAt:now});
    try{await observeAfterPost();}catch{}
    return {event:'HUMAN_CONFIRMED_POSTED'};
  }
  if(msg.action==='stop') {await stop();return {event:'STOPPED'};}
  if(msg.action==='configure') {
    const c=validateConfig(msg.config); const {state}=await read();
    if(state && (!validState(state)||state.pending)) throw Error('RECONCILE_REQUIRED');
    if(state?.enabled) throw Error('STOP_BEFORE_CONFIGURE');
    // Saving config cannot reset cooldown, counters or an uncertain attempt.
    await chrome.storage.local.set({config:c,state:state??initialState()});
    await scheduleSummary();
    return {event:'CONFIGURED'};
  }
  if(msg.action==='probe') {const {config}=await read();validateConfig(config);return invoke(config,await tabFor(config),'probe');}
  if(msg.action==='once') return run(true);
  if(msg.action==='start') {
    const {config:c,state:s}=await read();validateConfig(c);
    if(!validState(s)||s.pending||!c.exclusiveOwnerConfirmed) throw Error('RECONCILE_OR_OWNER_REQUIRED');
    halted=false;
    const next={...s,enabled:true,nextDue:Math.max(s.nextDue??0,Date.now()+c.intervalMinutes*60000),reason:'SCHEDULED'};
    await save(next);await schedule(c,next);return {event:'SCHEDULED'};
  }
  throw Error('ACTION_INVALID');
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id || sender.url!==chrome.runtime.getURL('popup.html')) return false;
  // Emergency stop must not queue behind a slow adapter.
  if(msg.action==='stop'){stop().then(async()=>{const r={event:'STOPPED',reason:'USER_STOP'};await record(r);reply(r);},()=>reply({event:'STOP_FAILED'}));return true;}
  serial(async()=>{const result=await dispatch(msg);if(msg.action!=='status')await record({...result,action:msg.action});return result;})
    .then(reply,async e=>{await stop(e.message);const result={event:'STOPPED',reason:e.message};await record({...result,action:msg.action});reply(result);});
  return true;
});
chrome.alarms.onAlarm.addListener(a=>{
  // The failure path stays inside the single-writer queue as well.
  if(a.name===ALARM)serial(async()=>{
    try{const r=await run();await record({...r,action:'alarm'});}
    catch(e){await stop(e.message);await record({event:'STOPPED',reason:e.message,action:'alarm'});await notifyStop(e.message);}
  }).catch(()=>{});
  if(a.name===SUMMARY_ALARM)serial(async()=>{const data=await read();await notify('summary',summaryText(data));await scheduleSummary();}).catch(()=>{});
});
chrome.runtime.onStartup.addListener(()=>{serial(async()=>{
  const {config:c,state:s}=await read();
  if(!c||!s)return;
  validateConfig(c);if(!validState(s)||s.pending)throw Error('RECONCILE_REQUIRED');
  if(s.enabled){const next={...s,nextDue:Date.now()+c.intervalMinutes*60000,reason:'RESTART_DELAY'};await save(next);await schedule(c,next);}
}).catch(async e=>{await stop(e.message);await notifyStop(e.message);});});
chrome.runtime.onInstalled.addListener(()=>{serial(()=>stop('INSTALLED_OR_UPDATED')).catch(()=>{});});
// A service-worker restart may happen without a browser startup event.
serial(async()=>{
  const {config:c,state:s}=await read();
  if(!c&&!s)return;
  validateConfig(c);
  if(!validState(s)||s.pending)throw Error('RECONCILE_REQUIRED');
  if(s.enabled&&!await chrome.alarms.get(ALARM)) {
    const next={...s,nextDue:recoveredDue(s,Date.now(),c.intervalMinutes),reason:'ALARM_RECOVERED'};
    await save(next);await schedule(c,next);
  }
  if(c.slack?.enabled&&c.slack.summaryTime&&!await chrome.alarms.get(SUMMARY_ALARM))await scheduleSummary();
}).catch(e=>stop(e.message));
