import {validateConfig,initialState,validState,gate,recoveredDue,nextZeroOutput,nextSummaryAt,label,projectPathOf,chatIdOf,chatNumberOf,buildInitialText,PROMPT_MAX} from './policy.mjs';
import {operate} from './adapter.mjs';
import {postSlack,fetchBranchHead,fetchPullState} from './remote.mjs';
import {stopNotice,zeroOutputNotice,summaryText,prMergedNotice,rolloverNotice,rolloverHumanNotice,skipNotice,stallNotice} from './presentation.mjs';
const ALARM='figma-continuation';
const SUMMARY_ALARM='figma-summary';
const ROLLOVER_ALARM='figma-rollover-verify';
const ROLLOVER_VERIFY_LIMIT=5;
const WORKER_BUILD='0.6.0';
// Stops the human already sees on screen, or that are the human's own action.
const QUIET_STOPS=['USER_STOP','INSTALLED_OR_UPDATED','CANCELLED','STOP_BEFORE_CONFIGURE','ACTION_INVALID'];
// Single writer in this extension. Persist pending BEFORE invoking the adapter.
let queue=Promise.resolve();
let cancellation=0;
let halted=false;
function serial(fn) { const next=queue.then(fn); queue=next.catch(()=>{}); return next; }
// slackToken is deliberately absent: status, reports and diagnostics never carry it.
const read=()=>chrome.storage.local.get(['config','state','lastResult','lastSent','attemptDetails','lastFailure','lastResolution','evidence','zeroOutput','lastSlack','prStop','rollover','rolloverHistory','chatCounter','lastRollover','recovery','lastClearedDraft']);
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
  if(event.event==='STOPPED'&&!['RECONCILE_REQUIRED','RESULT_UNKNOWN','USER_STOP','ROLLOVER_RECONCILE_REQUIRED','CANCELLED'].includes(event.reason))fields.lastFailure=result;
  await chrome.storage.local.set(fields);
};
async function settleKnownPreSendStop(){
  const {state:s,attemptDetails:d}=await read();
  if(!validState(s)||!s.pending||d?.attempt!==s.pending||d.kind==='ROLLOVER'||d.outcome?.clickAttempted!==false||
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
// Same chat = same origin + path. A landing query (?model=…) is the same chat.
const sameChat=(a,b)=>{try{const x=new URL(a),y=new URL(b);return x.origin+x.pathname===y.origin+y.pathname;}catch{return false;}};
async function tabFor(c) {
  const tabs=await chrome.tabs.query({url:'https://chatgpt.com/*'});
  const matches=tabs.filter(t=>sameChat(t.url,c.url));
  if(matches.length!==1) throw Error(matches.length?'MULTIPLE_TARGET_TABS':'TARGET_TAB_MISSING');
  return matches[0];
}
async function invoke(c,tab,mode,attempt) {
  const r=await chrome.scripting.executeScript({target:{tabId:tab.id},func:operate,args:[{...c,mode,attempt}]});
  if(r.length!==1 || !r[0].result?.event) throw Error('ADAPTER_NO_RESULT');
  return r[0].result;
}
// --- Unattended recovery (R4) ---------------------------------------------
// Scheduled runs keep going through everything that happens before a click:
// they skip, try a bounded repair, and tell a human. They stop only for what a
// person must handle (login, usage limit, a person's draft, a full chat
// without auto-rollover, settings). Manual runs keep the strict behaviour.
const HOUR=3600000;
const SKIP_LOG_MAX=40;
const SOON=2*60000;
const STOP_CAUSES=['AUTH_REQUIRED','LIMIT','CONVERSATION_FULL','DRAFT_EXISTS','DRAFT_NOT_OWN','STATE_INVALID','CLOCK_ROLLBACK','OWNER_UNCONFIRMED','CONFIG_INVALID','MODE_INVALID','INPUT_UNSUPPORTED'];
// Causes we have seen and know to clear up: tell a human only if they persist.
const KNOWN_CAUSES=['BUSY','TRANSIENT_PAGE_ERROR','PRE_SEND_FAILED','OFFLINE'];
const UNKNOWN_VERIFY_LIMIT=3;
const getRecovery=async()=>(await chrome.storage.local.get('recovery')).recovery??{};
const setRecovery=r=>chrome.storage.local.set({recovery:r});
async function skip(c,s,cause,detail={},{soon=false}={}){
  const now=Date.now(),r=await getRecovery();
  const entry={at:now,cause,alertText:detail.alertText??null,phase:detail.phase??null};
  const skipLog=[entry,...(r.skipLog??[])].slice(0,SKIP_LOG_MAX);
  const streak=r.streak?.cause===cause?{...r.streak,count:r.streak.count+1,last:now}:{cause,count:1,since:now,last:now};
  const episode=r.episode??{since:now};
  const notified=r.notified??{},prev=notified[cause];
  const known=KNOWN_CAUSES.includes(cause);
  const tell=known?now-episode.since>=HOUR&&(!prev||now-prev.at>=2*HOUR):!prev;
  await setRecovery({...r,skipLog,streak,episode,notified:tell?{...notified,[cause]:{at:now}}:notified});
  const delay=soon||(c.asap&&cause==='BUSY')?SOON:c.intervalMinutes*60000;
  const next={...s,skipped:s.skipped+1,lastOutputAt:now,nextDue:now+delay,reason:cause};
  await save(next);await schedule(c,next);
  if(tell)await notify('skip',skipNotice(c,cause,entry,streak,episode));
  return {event:'SKIPPED',reason:cause,alertText:entry.alertText};
}
async function succeeded(){
  const r=await getRecovery();
  await setRecovery({skipLog:r.skipLog??[],ownTabs:r.ownTabs??[],lastSuccessAt:Date.now()});
}
async function reloadTab(tabId){
  await chrome.tabs.reload(tabId);
  await sleep(1000);
  await waitTabComplete(tabId);
  await sleep(1500);
}
// A reload discards typed text, so only reload over an empty or own draft.
async function safeToReload(c,t){
  const d=await invoke(c,t,'draft-state').catch(()=>({event:'DRAFT_STATE',composer:false}));
  return !d.composer||d.empty||d.ownDraft;
}
async function ensureTab(c){
  try{return await tabFor(c);}
  catch(e){
    if(e.message!=='TARGET_TAB_MISSING')throw e;
    const r=await getRecovery();
    if(r.reopenedFor===c.url)throw e;
    // Reopen the configured chat once, in the background, and remember the tab
    // as ours so it can be closed later.
    const tab=await chrome.tabs.create({url:c.url,active:false});
    await setRecovery({...r,reopenedFor:c.url,ownTabs:[...(r.ownTabs??[]),tab.id].slice(-10)});
    await waitTabComplete(tab.id);
    await sleep(1500);
    return tab;
  }
}
async function probeWithRepair(c,t){
  let probe=await invoke(c,t,'probe');
  const now=Date.now();
  let r=await getRecovery();
  if(probe.event==='BUSY'){
    // Live stream or dead stream: only the reply length is compared.
    const len=probe.assistantLength;
    let stream=r.stream&&r.stream.len===len?r.stream:{len,changedAt:now,reloaded:false,stopped:false};
    const busySince=r.busySince??now;
    r={...r,stream,busySince};
    if(now-busySince>=HOUR&&!r.stallNotified){r.stallNotified=true;await setRecovery(r);await notify('stall',stallNotice(c,busySince));}
    await setRecovery(r);
    if(c.recovery?.stopDeadStream!==false&&now-stream.changedAt>=30*60000){
      if(!stream.reloaded&&await safeToReload(c,t)){
        await setRecovery({...r,stream:{...stream,reloaded:true}});
        await reloadTab(t.id);probe=await invoke(c,t,'probe');
      }else if(stream.reloaded&&!stream.stopped){
        await setRecovery({...r,stream:{...stream,stopped:true}});
        await invoke(c,t,'stop-generation');await sleep(3000);probe=await invoke(c,t,'probe');
      }
    }
    if(probe.event==='BUSY')return probe;
  }
  r=await getRecovery();
  if(r.busySince)await setRecovery({...r,busySince:null,stream:null,stallNotified:false});
  if(['TRANSIENT_PAGE_ERROR','ALERT_OR_DIALOG','UI_UNRECOGNIZED'].includes(probe.event)){
    // One reload per distinct stage (wording), at most two per episode.
    r=await getRecovery();
    const tr=r.transient??{reloads:0,stages:[]},stage=probe.alertText??probe.event;
    if(tr.reloads<2&&!tr.stages.includes(stage)&&await safeToReload(c,t)){
      await setRecovery({...r,transient:{reloads:tr.reloads+1,stages:[...tr.stages,stage]}});
      await reloadTab(t.id);probe=await invoke(c,t,'probe');
    }
  }
  if(probe.event==='DRAFT_EXISTS'&&probe.ownDraft){
    const cleared=await invoke(c,t,'clear-own-draft');
    await chrome.storage.local.set({lastClearedDraft:{at:Date.now(),event:cleared.event}});
    probe=cleared.event==='CLEARED_OWN_DRAFT'||cleared.event==='IDLE_EMPTY'?await invoke(c,t,'probe'):{...probe,event:cleared.event};
  }
  return probe;
}
// RESULT_UNKNOWN on a schedule: the extension re-reads the chat instead of
// waiting for a person. It never resends, and "not found" is not "not posted".
async function autoVerify(c,s){
  const {attemptDetails:d,lastSent}=await read();
  const r=await getRecovery(),tries=(r.unknownVerify?.attempt===s.pending?r.unknownVerify.tries:0)+1;
  let v;
  try{const t=await tabFor(c);v=await invoke({...c,prompt:d?.attempt===s.pending?d.prompt:c.prompt,excludeKey:lastSent?.turnKey??null},t,'verify-posted');}
  catch(e){v={event:e.message};}
  if(v.event==='POSTED_VERIFIED'){
    const now=Date.now();
    await chrome.storage.local.set({lastSent:{...(d??{}),confirmedAt:now,attemptedAt:d?.at??s.lastAttempt,receipt:'EXTENSION_VERIFIED',turnKey:v.turnKey},lastResolution:{at:now,attempt:s.pending,outcome:'EXTENSION_VERIFIED_POSTED'}});
    await setRecovery({...r,unknownVerify:null});
    const next={...s,pending:null,sent:s.sent+1,lastOutputAt:now,nextDue:Math.max((s.lastAttempt??now)+c.intervalMinutes*60000,now+60000),reason:'CONFIRMED_BY_EXTENSION'};
    await save(next);await schedule(c,next);await succeeded();
    try{await observeAfterPost();}catch{}
    return {event:'CONFIRMED_BY_EXTENSION',tries};
  }
  if(tries>=UNKNOWN_VERIFY_LIMIT){
    await setRecovery({...r,unknownVerify:null});
    throw Error('RECONCILE_REQUIRED');
  }
  await setRecovery({...r,unknownVerify:{attempt:s.pending,tries,at:Date.now(),event:v.event}});
  await chrome.alarms.create(ALARM,{when:Date.now()+SOON});
  return {event:'RESULT_UNKNOWN_AUTO',tries};
}
async function sendOnce(c,s,t,now,generation){
  const pending={...s,pending:crypto.randomUUID(),lastAttempt:now,lastOutputAt:now,nextDue:now+c.intervalMinutes*60000,reason:'ATTEMPTING'};
  const details={at:now,url:c.url,connector:c.connector,prompt:c.prompt,attempt:pending.pending};
  await chrome.storage.local.set({attemptDetails:details});
  await save(pending);
  if(generation!==cancellation||halted) throw Error('CANCELLED');
  const outcome=await invoke(c,t,'send',pending.pending);
  await chrome.storage.local.set({attemptDetails:{...details,outcome}});
  return {pending,details,outcome};
}
async function run(manual=false) {
  const generation=cancellation;
  // While a rollover is unresolved nothing is sent; its own alarm re-checks it.
  if((await read()).rollover)return {event:'ROLLOVER_IN_PROGRESS'};
  {
    const {config:c0,state:s0}=await read();
    if(!manual&&validState(s0)&&s0.enabled&&s0.pending&&s0.reason==='RESULT_UNKNOWN_AUTO'){validateConfig(c0);return autoVerify(c0,s0);}
  }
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
  let t;
  if(manual)t=await tabFor(c);
  else{
    try{t=await ensureTab(c);}
    catch(e){if(['TARGET_TAB_MISSING','MULTIPLE_TARGET_TABS','ROLLOVER_TAB_UNAVAILABLE','ROLLOVER_NEW_CHAT_TIMEOUT'].includes(e.message))return skip(c,s,e.message);throw e;}
  }
  const probe=manual?await invoke(c,t,'probe'):await probeWithRepair(c,t);
  if(probe.event==='BUSY'){
    if(manual){const next={...s,skipped:s.skipped+1,lastOutputAt:now,nextDue:now+c.intervalMinutes*60000,reason:'BUSY'};await save(next);await schedule(c,next);return probe;}
    return skip(c,s,'BUSY',probe);
  }
  if(probe.event==='CONVERSATION_FULL'&&c.rollover?.auto)return beginRollover('CONVERSATION_FULL');
  if(probe.event!=='IDLE_EMPTY'){
    if(manual||STOP_CAUSES.includes(probe.event))throw Error(probe.event);
    return skip(c,s,probe.event,probe);
  }
  if(generation!==cancellation) throw Error('CANCELLED');
  let {pending,details,outcome}=await sendOnce(c,s,t,now,generation);
  if(!manual&&outcome.clickAttempted===false&&outcome.event!=='CANCELLED'){
    // Nothing was clicked. Clear the intent, never stop the schedule for it.
    const r=await getRecovery(),fails=(r.preSendFails??0)+1;
    await chrome.storage.local.set({lastFailure:{...outcome,at:Date.now()}});
    const cleared={...(await read()).state,pending:null,lastOutputAt:Date.now()};
    await save(cleared);
    await setRecovery({...r,preSendFails:fails});
    if(fails>=3&&!r.preSendReloaded&&await safeToReload(c,t)){
      // Third miss in a row: reload once and try again in the same slot.
      await setRecovery({...(await getRecovery()),preSendReloaded:true});
      await invoke(c,t,'clear-own-draft').catch(()=>{});
      await reloadTab(t.id);
      const again=await probeWithRepair(c,t);
      if(again.event==='IDLE_EMPTY'&&generation===cancellation&&!halted){
        ({pending,details,outcome}=await sendOnce(c,cleared,t,Date.now(),generation));
        if(outcome.clickAttempted===false){
          await save({...(await read()).state,pending:null});
          return skip(c,(await read()).state,'PRE_SEND_FAILED',outcome,{soon:true});
        }
      }else return skip(c,(await read()).state,'PRE_SEND_FAILED',outcome,{soon:true});
    }else return skip(c,cleared,'PRE_SEND_FAILED',outcome,{soon:true});
  }
  if(outcome.clickAttempted===false&&await settleKnownPreSendStop())return {event:'PRE_SEND_STOP'};
  if(outcome.event==='RESULT_UNKNOWN'){
    await chrome.storage.local.set({lastFailure:{...outcome,at:Date.now()}});
    if(!manual&&!halted){
      // Keep the intent (no send can happen), keep the schedule, re-read soon.
      const cur=(await read()).state;
      await save({...cur,reason:'RESULT_UNKNOWN_AUTO',lastOutputAt:Date.now()});
      await chrome.alarms.create(ALARM,{when:Date.now()+SOON});
      return {event:'RESULT_UNKNOWN_AUTO',cause:outcome.cause??null};
    }
  }
  if(outcome.event!=='CONFIRMED') throw Error(outcome.event);
  const current=(await read()).state;
  const stopped=current.reason!=='ATTEMPTING';
  const next={...pending,enabled:current.enabled&&!halted,pending:null,sent:current.sent+1,lastOutputAt:Date.now(),reason:stopped?'CONFIRMED_AFTER_STOP':'CONFIRMED'};
  await chrome.storage.local.set({lastSent:{...details,confirmedAt:Date.now(),receipt:'USER_MESSAGE_CONFIRMED',turnKey:outcome.turnKey??null}});
  await save(next);
  await succeeded();
  if(halted)await stop('CONFIRMED_AFTER_STOP');
  else await schedule(c,next);
  let observed=null;
  try{observed=await observeAfterPost();}catch{}
  if(observed==='PR_MERGED')return {event:'STOPPED',reason:'PR_MERGED'};
  return outcome;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitTabComplete(tabId,ms=30000){
  const end=Date.now()+ms;
  while(Date.now()<end){
    const t=await chrome.tabs.get(tabId).catch(()=>null);
    if(!t)throw Error('ROLLOVER_TAB_UNAVAILABLE');
    if(t.status==='complete')return t;
    await sleep(500);
  }
  throw Error('ROLLOVER_NEW_CHAT_TIMEOUT');
}
async function closeTab(id){if(id!=null)await chrome.tabs.remove(id).catch(()=>{});}
// Rollover = one transaction: open the project page in a new tab, post the
// initial text with a real Figma mention, switch the target only after the
// post is confirmed. Nothing is resent; an uncertain post is re-read, not retried.
async function beginRollover(trigger){
  const {config:c,state:s,rollover:active,evidence,chatCounter,rolloverHistory}=await read();
  validateConfig(c);
  if(active)throw Error('ROLLOVER_RECONCILE_REQUIRED');
  if(!validState(s)||s.pending)throw Error('RECONCILE_REQUIRED');
  const projectPath=projectPathOf(c.url);
  if(!projectPath)throw Error('PROJECT_NEW_CHAT_UNAVAILABLE');
  const number=chatNumberOf(chatCounter,rolloverHistory)+1;
  const text=buildInitialText({number,config:c,evidence,fromUrl:c.url});
  if(text.length>PROMPT_MAX)throw Error('INITIAL_PROMPT_TOO_LONG');
  const attempt=crypto.randomUUID(),now=Date.now();
  // Automatic rollovers keep the schedule; a manual one leaves it off.
  const txn={attempt,trigger,number,fromUrl:c.url,projectPath,text,startedAt:now,phase:'OPEN_NEW_CHAT',continueAfter:trigger==='CONVERSATION_FULL'&&s.enabled,tabId:null,newUrl:null,verifyTries:0,cause:null};
  await chrome.alarms.clear(ALARM);
  await chrome.storage.local.set({rollover:txn,attemptDetails:{at:now,url:'https://chatgpt.com'+projectPath,connector:c.connector,prompt:text,attempt,kind:'ROLLOVER'}});
  await save({...s,enabled:false,pending:attempt,lastAttempt:now,lastOutputAt:now,reason:'ATTEMPTING'});
  let tabId=null,outcome;
  try{
    const tab=await chrome.tabs.create({url:'https://chatgpt.com'+projectPath,active:false});
    tabId=tab.id;
    await chrome.storage.local.set({rollover:{...txn,tabId,phase:'WAIT_NEW_CHAT'}});
    await waitTabComplete(tabId);
    outcome=await invoke({...c,prompt:text,projectPath},{id:tabId},'send-initial',attempt);
  }catch(e){outcome={event:e.message,phase:'OPEN_NEW_CHAT',clickAttempted:false};}
  await chrome.storage.local.set({attemptDetails:{at:now,url:'https://chatgpt.com'+projectPath,connector:c.connector,prompt:text,attempt,kind:'ROLLOVER',outcome}});
  if(outcome.event==='CONFIRMED')return completeRollover({...txn,tabId},outcome.newUrl,outcome.turnKey,'RECEIPT_CONFIRMED');
  if(outcome.clickAttempted!==true){
    // Proven not posted: close only the tab this rollover opened and fail closed.
    await closeTab(tabId);
    await chrome.storage.local.remove('rollover');
    const cur=(await read()).state;
    await save({...cur,pending:null,enabled:false,reason:outcome.event,lastOutputAt:Date.now()});
    throw Error(outcome.event==='CANCELLED'?'CANCELLED':outcome.event);
  }
  await chrome.storage.local.set({rollover:{...txn,tabId,phase:'VERIFY',newUrl:outcome.newUrl??null,cause:outcome.cause??null}});
  const cur=(await read()).state;
  await save({...cur,reason:'ROLLOVER_RESULT_UNKNOWN',lastOutputAt:Date.now()});
  await chrome.alarms.create(ROLLOVER_ALARM,{when:Date.now()+60000});
  return {event:'ROLLOVER_RESULT_UNKNOWN',cause:outcome.cause??null};
}
async function completeRollover(txn,newUrl,turnKey,how){
  const {config:c,state:s,rolloverHistory=[]}=await read();
  if(!newUrl||chatIdOf(newUrl)===chatIdOf(txn.fromUrl)||projectPathOf(newUrl)!==txn.projectPath)throw Error('NEW_CHAT_URL_UNCONFIRMED');
  const now=Date.now(),config={...c,url:newUrl};
  const history=[...rolloverHistory,{number:txn.number,from:txn.fromUrl,to:newUrl,startedAt:txn.startedAt,at:now,trigger:txn.trigger,how}].slice(-50);
  let closed=0;
  if(c.rollover?.closeOldTab!==false){
    // The old chat hit its limit and is no longer a target; leaving it open is
    // what produced indistinguishable duplicate tabs.
    for(const t of await chrome.tabs.query({url:'https://chatgpt.com/*'}))if(sameChat(t.url,txn.fromUrl)&&t.id!==txn.tabId){await closeTab(t.id);closed++;}
  }
  const {text:_text,...summary}=txn;
  await chrome.storage.local.set({config,rolloverHistory:history,chatCounter:txn.number,lastRollover:{...summary,newUrl,completedAt:now,how,closedOldTabs:closed},
    lastSent:{at:txn.startedAt,url:newUrl,connector:c.connector,prompt:txn.text,attempt:txn.attempt,confirmedAt:now,receipt:how,turnKey:turnKey??null,kind:'ROLLOVER'}});
  await chrome.storage.local.remove('rollover');
  await chrome.alarms.clear(ROLLOVER_ALARM);
  const next={...s,pending:null,sent:s.sent+1,lastOutputAt:now,reason:'ROLLOVER_COMPLETE',enabled:txn.continueAfter&&!halted,nextDue:now+c.intervalMinutes*60000};
  await save(next);
  if(next.enabled)await schedule(config,next);
  await notify('rollover',rolloverNotice(config,txn,newUrl,closed));
  return {event:'ROLLOVER_COMPLETE',newUrl,number:txn.number,closedOldTabs:closed};
}
async function toHuman(txn,cause){
  await chrome.storage.local.set({rollover:{...txn,phase:'RECONCILE',cause}});
  await chrome.alarms.clear(ROLLOVER_ALARM);
  const cur=(await read()).state;
  await save({...cur,enabled:false,reason:'ROLLOVER_RECONCILE_REQUIRED',lastOutputAt:Date.now()});
  const {config:c}=await read();
  await notify('rollover-human',rolloverHumanNotice(c,txn,cause));
  return {event:'ROLLOVER_RECONCILE_REQUIRED',cause};
}
// Read-only: re-read the page where the post should be. Never types or clicks.
async function verifyRollover(){
  const {rollover:txn,config:c}=await read();
  if(!txn||txn.phase!=='VERIFY')return {event:'ROLLOVER_NOT_VERIFYING'};
  let tab=txn.tabId!=null?await chrome.tabs.get(txn.tabId).catch(()=>null):null;
  let opened=false;
  if(!tab){
    if(!txn.newUrl)return toHuman(txn,'ROLLOVER_TAB_UNAVAILABLE');
    tab=await chrome.tabs.create({url:txn.newUrl,active:false});opened=true;
  }else if(txn.newUrl&&!sameChat(tab.url,txn.newUrl)&&!sameChat(tab.url,'https://chatgpt.com'+txn.projectPath)){
    return toHuman({...txn,tabId:tab.id},'USER_OR_NAVIGATION');
  }else if(txn.newUrl&&tab.url!==txn.newUrl&&sameChat(tab.url,txn.newUrl)){
    // Same chat with a landing query: read it at the plain URL.
    await chrome.tabs.update(tab.id,{url:txn.newUrl});
  }
  const t2={...txn,tabId:tab.id};
  let r;
  try{await waitTabComplete(tab.id);r=await invoke({...c,prompt:txn.text,projectPath:txn.projectPath},{id:tab.id},'verify-initial');}
  catch(e){r={event:e.message};}
  if(r.event==='INITIAL_VERIFIED')return completeRollover(t2,r.newUrl,r.turnKey,'EXTENSION_VERIFIED');
  const tries=txn.verifyTries+1;
  if(tries>=ROLLOVER_VERIFY_LIMIT)return toHuman({...t2,verifyTries:tries},r.reason??r.event);
  await chrome.storage.local.set({rollover:{...t2,verifyTries:tries,newUrl:txn.newUrl??r.newUrl??null,lastVerify:{at:Date.now(),event:r.event,opened}}});
  await chrome.alarms.create(ROLLOVER_ALARM,{when:Date.now()+60000});
  return {event:'ROLLOVER_RESULT_UNKNOWN',verifyTries:tries};
}
async function stop(reason='USER_STOP') {
  cancellation++;
  halted=true;
  await chrome.alarms.clear(ALARM);
  const {state,lastFailure}=await read();
  if(state?.pending&&!lastFailure&&!['ATTEMPTING','RECONCILE_REQUIRED','INSTALLED_OR_UPDATED','USER_STOP','ROLLOVER_RECONCILE_REQUIRED','ROLLOVER_RESULT_UNKNOWN','CANCELLED'].includes(state.reason))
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
    if((await read()).rollover)throw Error('ROLLOVER_RECONCILE_REQUIRED');
    const {config:c,state:s,attemptDetails}=await read();validateConfig(c);
    if(!validState(s)||s.enabled||!s.pending||msg.expectedAttempt!==s.pending||msg.confirmed!==true)throw Error('RECONCILE_REQUIRED');
    const probe=await invoke(c,await tabFor(c),'probe');
    if(probe.event!=='IDLE_EMPTY')throw Error(probe.event);
    await chrome.storage.local.set({lastResolution:{at:Date.now(),attempt:s.pending,outcome:'HUMAN_CONFIRMED_NOT_POSTED',attemptDetails:attemptDetails??null,clearedCooldown:s.nextDue}});
    await save({...s,pending:null,nextDue:null,enabled:false,reason:'HUMAN_CONFIRMED_NOT_POSTED',lastOutputAt:Date.now()});
    return {event:'HUMAN_CONFIRMED_NOT_POSTED'};
  }
  if(msg.action==='reconcile-posted') {
    if((await read()).rollover)throw Error('ROLLOVER_RECONCILE_REQUIRED');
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
  if(msg.action==='rollover') {
    const {state:s}=await read();
    if(s?.enabled)throw Error('STOP_BEFORE_CONFIGURE');
    halted=false;
    return beginRollover('MANUAL');
  }
  if(msg.action==='rollover-verify-url') {
    // The human points at the chat where the post landed; the extension reads it.
    const {rollover:txn}=await read();
    if(!txn||!['VERIFY','RECONCILE'].includes(txn.phase)||msg.expectedAttempt!==txn.attempt)throw Error('ROLLOVER_RECONCILE_REQUIRED');
    const url=String(msg.url??'').trim();
    let plain;try{const u=new URL(url);plain=u.origin+u.pathname;}catch{return {event:'ROLLOVER_URL_INVALID'};}
    if(projectPathOf(plain)!==txn.projectPath||chatIdOf(plain)===chatIdOf(txn.fromUrl))return {event:'ROLLOVER_URL_INVALID'};
    const open=(await chrome.tabs.query({url:'https://chatgpt.com/*'})).find(t=>sameChat(t.url,plain));
    await chrome.storage.local.set({rollover:{...txn,phase:'VERIFY',newUrl:plain,tabId:open?.id??null,verifyTries:0}});
    return verifyRollover();
  }
  if(msg.action==='rollover-abandon') {
    // Only after a human confirmed the new chat has no initial post and no draft.
    const {rollover:txn,state:s}=await read();
    if(!txn||msg.expectedAttempt!==txn.attempt||msg.confirmed!==true)throw Error('ROLLOVER_RECONCILE_REQUIRED');
    await closeTab(txn.tabId);
    await chrome.alarms.clear(ROLLOVER_ALARM);
    const {text:_t,...summary}=txn;
    await chrome.storage.local.set({lastRollover:{...summary,abandonedAt:Date.now(),how:'HUMAN_CONFIRMED_NOT_POSTED'}});
    await chrome.storage.local.remove('rollover');
    await save({...s,pending:null,enabled:false,reason:'ROLLOVER_ABANDONED',lastOutputAt:Date.now()});
    return {event:'ROLLOVER_ABANDONED'};
  }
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
    // Look soon if the last post is already older than the interval; never
    // earlier than the saved deadline, so starting cannot double-post.
    const {lastSent}=await read();
    const nextDue=Math.max(s.nextDue??0,(lastSent?.confirmedAt??Date.now())+c.intervalMinutes*60000);
    await setRecovery({...(await getRecovery()),episode:null,notified:{},transient:null,preSendFails:0,preSendReloaded:false,reopenedFor:null});
    const next={...s,enabled:true,nextDue,reason:'SCHEDULED'};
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
  if(a.name===ROLLOVER_ALARM)serial(async()=>{const r=await verifyRollover();await record({...r,action:'rollover-verify'});}).catch(()=>{});
  if(a.name===SUMMARY_ALARM)serial(async()=>{const data=await read();await notify('summary',summaryText(data));await scheduleSummary();}).catch(()=>{});
});
chrome.runtime.onStartup.addListener(()=>{serial(async()=>{
  const {config:c,state:s}=await read();
  if(!c||!s)return;
  validateConfig(c);
  const {rollover:txn}=await read();
  if(txn){if(txn.phase==='VERIFY'&&!await chrome.alarms.get(ROLLOVER_ALARM))await chrome.alarms.create(ROLLOVER_ALARM,{when:Date.now()+60000});return;}
  if(s.enabled&&s.pending&&s.reason==='RESULT_UNKNOWN_AUTO'){if(!await chrome.alarms.get(ALARM))await chrome.alarms.create(ALARM,{when:Date.now()+60000});return;}
  if(!validState(s)||s.pending)throw Error('RECONCILE_REQUIRED');
  if(s.enabled){const next={...s,nextDue:Date.now()+c.intervalMinutes*60000,reason:'RESTART_DELAY'};await save(next);await schedule(c,next);}
}).catch(async e=>{await stop(e.message);await notifyStop(e.message);});});
chrome.runtime.onInstalled.addListener(()=>{serial(()=>stop('INSTALLED_OR_UPDATED')).catch(()=>{});});
// A service-worker restart may happen without a browser startup event.
serial(async()=>{
  const {config:c,state:s}=await read();
  if(!c&&!s)return;
  validateConfig(c);
  const {rollover:txn}=await read();
  if(txn){if(txn.phase==='VERIFY'&&!await chrome.alarms.get(ROLLOVER_ALARM))await chrome.alarms.create(ROLLOVER_ALARM,{when:Date.now()+60000});return;}
  if(s.enabled&&s.pending&&s.reason==='RESULT_UNKNOWN_AUTO'){if(!await chrome.alarms.get(ALARM))await chrome.alarms.create(ALARM,{when:Date.now()+60000});return;}
  if(!validState(s)||s.pending)throw Error('RECONCILE_REQUIRED');
  if(s.enabled&&!await chrome.alarms.get(ALARM)) {
    const next={...s,nextDue:recoveredDue(s,Date.now(),c.intervalMinutes),reason:'ALARM_RECOVERED'};
    await save(next);await schedule(c,next);
  }
  if(c.slack?.enabled&&c.slack.summaryTime&&!await chrome.alarms.get(SUMMARY_ALARM))await scheduleSummary();
}).catch(e=>stop(e.message));
