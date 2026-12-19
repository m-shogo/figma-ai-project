import {detectGithub,cleanPrompt,composeMessage,validateConfig,initialState,validState,gate,recoveredDue,nextZeroOutput,nextSummaryAt,label,projectPathOf,chatIdOf,chatNumberOf,buildInitialText,PROMPT_MAX} from './policy.mjs';
import {operate} from './adapter.mjs';
import {postSlack,fetchBranchHead,fetchPullState,fetchLatestPullActivity,fetchImageQueue,fetchRepoFile} from './remote.mjs';
import {stopNotice,zeroOutputNotice,summaryText,prMergedNotice,rolloverNotice,rolloverHumanNotice,skipNotice,stallNotice} from './presentation.mjs';
const ALARM='figma-continuation';
const SUMMARY_ALARM='figma-summary';
const ROLLOVER_ALARM='figma-rollover-verify';
const ROLLOVER_VERIFY_LIMIT=5;
const WORKER_BUILD='0.20.5';
// Stops the human already sees on screen, or that are the human's own action.
const HOUR_MS=3600000;
const QUIET_STOPS=['USER_STOP','INSTALLED_OR_UPDATED','CANCELLED','STOP_BEFORE_CONFIGURE','ACTION_INVALID'];
// Single writer in this extension. Persist pending BEFORE invoking the adapter.
// Profiles (案件): each has its own config, state, alarms and stop flag.
// "default" keeps the original unprefixed keys, so existing data needs no migration.
let current='default';
const GLOBAL_KEYS=['slackToken','profiles'];
const nsOf=pid=>pid==='default'?'':`p:${pid}:`;
const ns=()=>nsOf(current);
const key=k=>GLOBAL_KEYS.includes(k)?k:ns()+k;
const S={
  async get(keys){
    const list=typeof keys==='string'?[keys]:keys;
    const raw=await chrome.storage.local.get(list.map(key));
    return Object.fromEntries(list.filter(k=>key(k) in raw).map(k=>[k,raw[key(k)]]));
  },
  set:values=>chrome.storage.local.set(Object.fromEntries(Object.entries(values).map(([k,v])=>[key(k),v]))),
  remove:k=>chrome.storage.local.remove(key(k)),
};
const A=base=>current==='default'?base:`${base}:${current}`;
const flags={};
const F=()=>flags[current]??={halted:false,cancellation:0};
let queue=Promise.resolve();
function serial(fn) { const next=queue.then(fn); queue=next.catch(()=>{}); return next; }
// slackToken is deliberately absent: status, reports and diagnostics never carry it.
// Settings saved by an older page may still hold text copied from a post
// ("[$figma](…)", trailing "\\"); the body sent is always the cleaned one.
const rawConfig=async()=>(await S.get(['config'])).config;
const read=async()=>{
  const d=await S.get(['backoff','lastDesktop','config','state','lastResult','lastSent','attemptDetails','lastFailure','lastResolution','evidence','zeroOutput','lastSlack','prStop','rollover','rolloverHistory','chatCounter','lastRollover','recovery','lastClearedDraft','lastDuplicateTabs','lastOwnTabsClosed','lastRejectedPost','knownChats','lastObserved','draftBackup','imageQueueCheck','imageDelivery']);
  // prompt here is the full message posted (always-included text + body).
  // Writers that change the URL re-read the stored config (rawConfig).
  if(d.config?.prompt!=null)d.config={...d.config,prompt:composeMessage(d.config),...(d.config.rollover?{rollover:{...d.config.rollover,initialPrompt:cleanPrompt(d.config.rollover.initialPrompt)}}:{})};
  return d;
};
// Human 2026-12-02: watch without a person or another agent. The extension
// knows why it stopped, so it tells the Mac directly (no Slack setup needed).
// Same kind at most once per 2 hours, except stops and handovers.
const DESKTOP_KINDS={stop:'attention','rollover-human':'attention',skip:'attention',stall:'attention','zero-output':'attention','pr-merged':'off',rollover:'on'};
const DESKTOP_REPEAT=2*HOUR_MS;
async function desktopNotify(kind,text){
  const icon=DESKTOP_KINDS[kind];
  if(!icon||!globalThis.chrome?.notifications?.create)return null;
  const {config:c,lastDesktop}=await read();
  if(c?.desktopNotify===false)return null;
  const prev=lastDesktop?.[kind];
  if(!['stop','rollover','rollover-human','pr-merged'].includes(kind)&&prev&&Date.now()-prev<DESKTOP_REPEAT)return {status:'THROTTLED'};
  const lines=String(text).split('\n').filter(Boolean);
  const title=(lines[0]??'Figma継続送信').replace(/^【Figma継続送信】/,'Figma継続送信：');
  const message=lines.slice(1,4).join('\n').slice(0,300);
  try{await chrome.notifications.create(`figma-${kind}-${Date.now()}`,{type:'basic',iconUrl:`icons/icon-${icon}-128.png`,title,message,priority:icon==='attention'?2:0});}
  catch{return {status:'ERROR'};}
  await S.set({lastDesktop:{...(lastDesktop??{}),[kind]:Date.now()}});
  return {status:'SHOWN'};
}
async function notify(kind,text,{force=false}={}){
  await desktopNotify(kind,text).catch(()=>{});
  const {config:c}=await read();
  if(!force&&!c?.slack?.enabled)return {status:'DISABLED'};
  const {slackToken}=await S.get('slackToken');
  let result;
  try{result=await postSlack({token:slackToken,userId:c?.slack?.userId,text});}
  catch{result={status:'NETWORK_OR_RESPONSE_ERROR',stage:'UNKNOWN'};}
  // No automatic resend: a notice that may have arrived must not be duplicated.
  await S.set({lastSlack:{at:Date.now(),kind,status:result.status,stage:result.stage??null,error:result.error??null}});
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
  if(head.status!=='OK'){await S.set({evidence:{...(evidence??{}),lastCheck:{at,status:head.status,error:head.error??null}}});return;}
  // A PR update counts as activity too; the branch alone missed real work.
  const pr=await fetchLatestPullActivity(c.github).catch(()=>null);
  const marker=pr?.status==='OK'&&pr.updatedAt?`${head.sha}|${pr.updatedAt}`:head.sha;
  const z=nextZeroOutput(zeroOutput,{...head,sha:marker});
  await S.set({evidence:{sha:head.sha,url:head.url,committedAt:head.committedAt,observedAt:at,changed:z.changed,repo:c.github.repo,branch:c.github.branch,lastCheck:{at,status:'OK'}}});
  let notifiedForSha=z.notifiedForSha;
  if(z.notify){await notify('zero-output',zeroOutputNotice(c,z.count,head));notifiedForSha=marker;}
  await S.set({zeroOutput:{sha:z.sha,count:z.count,notifiedForSha,at}});
  // Human 2026-12-03: a chat that answers without working should not be fed
  // every 10 minutes (it burns usage and fills chats). After 6 posts with no
  // branch or PR activity wait 30 minutes, after 12 wait 60. Any activity
  // returns to the normal interval on the next post.
  const backoff=z.count>=12?60:z.count>=6?30:0;
  await S.set({backoff:backoff?{minutes:backoff,count:z.count,at}:null});
  if(backoff>c.intervalMinutes){
    const {state:s}=await read();
    if(s?.enabled&&!s.pending){const next={...s,nextDue:Math.max(s.nextDue??0,at+backoff*60000)};await save(next);await schedule(c,next);}
  }
  if(c.github.stopOnPr){
    const pr=await fetchPullState({repo:c.github.repo,number:c.github.stopOnPr});
    await S.set({prStop:{at,number:c.github.stopOnPr,status:pr.status,merged:pr.merged??null,state:pr.state??null,url:pr.url??null}});
    if(pr.status==='OK'&&pr.merged){await stop('PR_MERGED');await notify('pr-merged',prMergedNotice(c,pr));return 'PR_MERGED';}
  }
  return null;
}
async function scheduleSummary(){
  const {config:c}=await read();
  await chrome.alarms.clear(A(SUMMARY_ALARM));
  if(c?.slack?.enabled&&c.slack.summaryTime)await chrome.alarms.create(A(SUMMARY_ALARM),{when:nextSummaryAt(c.slack.summaryTime,Date.now())});
}
const record=async event=>{
  const result={...event,at:Date.now()};
  const fields={lastResult:result};
  // Reconciliation and reload messages must not erase the original failure.
  if(event.event==='STOPPED'&&!['RECONCILE_REQUIRED','RESULT_UNKNOWN','USER_STOP','ROLLOVER_RECONCILE_REQUIRED','CANCELLED'].includes(event.reason))fields.lastFailure=result;
  await S.set(fields);
};
async function settleKnownPreSendStop(){
  const {state:s,attemptDetails:d}=await read();
  if(!validState(s)||!s.pending||d?.attempt!==s.pending||d.kind==='ROLLOVER'||d.outcome?.clickAttempted!==false||
    !d.outcome.event||['CONFIRMED','RESULT_UNKNOWN'].includes(d.outcome.event))return false;
  await chrome.alarms.clear(A(ALARM));
  await S.set({lastResolution:{at:Date.now(),attempt:s.pending,outcome:'ADAPTER_CONFIRMED_NOT_CLICKED',attemptDetails:d,clearedCooldown:s.nextDue},lastFailure:{...d.outcome,at:Date.now()}});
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
  await S.set({lastResolution:{...r,clearedCooldown:s.nextDue}});
  await save({...s,nextDue:null});
}
async function save(state) {
  await S.set({state});
  await updateToolbar();
}
// Toolbar icon across all profiles: red "!" if any needs a person, green plane
// if any is sending on a schedule, otherwise grey pause. Shape differs per
// state, so it reads without colour. Automatic re-checks are not "attention".
const NEEDS_PERSON=['ROLLOVER_LOOP','AUTH_REQUIRED','LIMIT','RECONCILE_REQUIRED','ROLLOVER_RECONCILE_REQUIRED','CONVERSATION_FULL','PROJECT_NEW_CHAT_UNAVAILABLE','TARGET_TAB_MISSING'];
export function toolbarState(states){
  const attention=states.some(s=>s&&(NEEDS_PERSON.includes(s.reason)||s.pending&&!['RESULT_UNKNOWN_AUTO','ROLLOVER_RESULT_UNKNOWN','ATTEMPTING'].includes(s.reason)));
  return attention?'attention':states.some(s=>s?.enabled)?'on':'off';
}
async function updateToolbar(){
  const all=await chrome.storage.local.get(null);
  const states=Object.entries(all).filter(([k])=>k==='state'||/^p:[^:]+:state$/.test(k)).map(([,v])=>v);
  const st=toolbarState(states);
  const path=Object.fromEntries([16,32].map(n=>[n,`icons/icon-${st}-${n}.png`]));
  await chrome.action.setIcon?.({path}).catch?.(()=>{});
  await chrome.action.setBadgeText({text:''});
  await chrome.action.setTitle?.({title:`Figma継続送信：${st==='attention'?'対応が必要です':st==='on'?'定期送信中':'停止中'}（クリックでダッシュボード）`});
}
// The toolbar button opens the dashboard as a tab (reusing an open one).
chrome.action.onClicked.addListener(()=>{(async()=>{
  const url=chrome.runtime.getURL('popup.html');
  const open=(await chrome.runtime.getContexts?.({contextTypes:['TAB'],documentUrls:[url]}).catch(()=>[]))?.find(x=>x.tabId>=0);
  if(open){await chrome.tabs.update(open.tabId,{active:true});if(open.windowId>=0)await chrome.windows?.update(open.windowId,{focused:true});return;}
  await chrome.tabs.create({url});
})().catch(()=>{});});
async function schedule(c,s,{soon=false}={}) {
  await chrome.alarms.clear(A(ALARM));
  if(s.enabled && !s.pending && !F().halted) {
    await chrome.alarms.create(A(ALARM),{when:Math.max(Date.now()+(soon?1000:60000),s.nextDue??Date.now()+c.intervalMinutes*60000)});
    if(F().halted)await chrome.alarms.clear(A(ALARM));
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
// Read-only page checks give up after READ_ONLY_TIMEOUT so a page that never
// answers cannot hold the single-writer queue (sends keep no such limit).
const READ_ONLY_MODES=['probe','draft-state','initial-draft-state','read-image','verify-posted','verify-initial'];
const READ_ONLY_TIMEOUT=3*60000;
async function invoke(c,tab,mode,attempt) {
  const call=chrome.scripting.executeScript({target:{tabId:tab.id},func:operate,args:[{...c,mode,attempt,ns:ns(),pushThrough:!!F().pushThrough}]});
  let timer;
  const r=READ_ONLY_MODES.includes(mode)?await Promise.race([call,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('ADAPTER_TIMEOUT')),READ_ONLY_TIMEOUT);})]).finally(()=>clearTimeout(timer)):await call;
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
// Human 2026-12-02: keep going. A schedule stops only for broken settings or
// state; login, usage limits and drafts are skipped and retried every slot
// (login and limits are reported at once; they resume by themselves).
const STOP_CAUSES=['CONVERSATION_FULL','STATE_INVALID','CLOCK_ROLLBACK','OWNER_UNCONFIRMED','CONFIG_INVALID','MODE_INVALID','INPUT_UNSUPPORTED'];
// Causes we have seen and know to clear up: tell a human only if they persist.
const KNOWN_CAUSES=['IMAGE_REFERENCE_UNAVAILABLE','ATTACHMENT_UNAVAILABLE','IMAGE_GENERATING','IMAGE_TOOL_UNAVAILABLE','BUSY','TRANSIENT_PAGE_ERROR','CHAT_UNLOADABLE','PRE_SEND_FAILED','OFFLINE','DRAFT_EXISTS','DRAFT_NOT_OWN'];
// A person's draft left untouched this long (same fingerprint) is abandoned.
const DRAFT_GRACE=20*60000;
const UNLOADABLE_LIMIT=3;
const AUTO_TRIGGERS=['CONVERSATION_FULL','CHAT_UNLOADABLE','STUCK_ERROR','DELIVERY_FAILED'];
const ROLLOVER_LOOP_WINDOW=30*60000;
// Error notice that does not clear: send through it after 2 skipped slots,
// and move to a new chat when it has blocked about an hour (6 slots).
const STUCK_PUSH_AFTER=2;
const STUCK_ROLLOVER_AFTER=6;
// A stream whose reply has not grown this long is shown as STALLED.
const STALL_SHOWN=10*60000;
const UNKNOWN_VERIFY_LIMIT=3;
const getRecovery=async()=>(await S.get('recovery')).recovery??{};
const setRecovery=r=>S.set({recovery:r});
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
    // Reopen whenever it is missing, at most once per 15 minutes per chat.
    if(r.reopenedFor===c.url&&Date.now()-(r.reopenedAt??0)<15*60000)throw e;
    // Reopen the configured chat once, in the background, and remember the tab
    // as ours so it can be closed later.
    const tab=await chrome.tabs.create({url:c.url,active:false});
    await setRecovery({...r,reopenedFor:c.url,reopenedAt:Date.now(),ownTabs:[...(r.ownTabs??[]),tab.id].slice(-10)});
    await waitTabComplete(tab.id);
    await sleep(1500);
    return tab;
  }
}
// Clears any typed draft (and Figma chip). A person's text is kept locally
// (draftBackup) so it can be restored from the dashboard; never sent anywhere.
async function clearDraft(c,t,why){
  if(c.recovery?.clearStaleDraft===false)return false;
  const res=await invoke(c,t,'clear-draft').catch(e=>({event:e.message}));
  const ok=res.event==='CLEARED_DRAFT'||res.event==='IDLE_EMPTY';
  await S.set({lastClearedDraft:{at:Date.now(),event:res.event,why,own:!!res.ownDraft,length:res.backup?.length??0}});
  if(res.backup)await S.set({draftBackup:{at:Date.now(),why,text:res.backup}});
  if(ok){const r=await getRecovery();await setRecovery({...r,foreignDraft:null});}
  return ok;
}
// What the chat looked like on the last check, for the dashboard:
// DONE / ERROR / NONE (idle), GENERATING, STALLED (Stop shown, reply not growing).
async function observed(probe,stream){
  const now=Date.now();
  let state=probe.replyState??null;
  if(probe.event==='BUSY')state=stream&&now-stream.changedAt>=STALL_SHOWN?'STALLED':'GENERATING';
  await S.set({lastObserved:{at:now,state,event:probe.event,since:stream?.changedAt??null,imageDelivery:probe.imageDelivery??null}});
}
async function probeWithRepair(c,t){
  F().pushThrough=false;
  let probe=await invoke(c,t,'probe');
  const now=Date.now();
  let r=await getRecovery();
  await observed(probe,probe.event==='BUSY'&&r.stream?.len===probe.assistantLength?r.stream:null);
  if(probe.event==='BUSY'){
    // Live stream or dead stream: only the reply length is compared.
    const len=probe.assistantLength;
    let stream=r.stream&&r.stream.len===len?r.stream:{len,changedAt:now,reloaded:false,stopped:false};
    const busySince=r.busySince??now;
    r={...r,stream,busySince};
    if(now-busySince>=HOUR&&!r.stallNotified){r.stallNotified=true;await setRecovery(r);await notify('stall',stallNotice(c,busySince));}
    await setRecovery(r);
    // No growth for 20 min: reload once (a live stream survives a reload).
    // Still no growth at 40 min after that reload: press Stop, then send.
    if(c.recovery?.stopDeadStream!==false&&now-stream.changedAt>=20*60000){
      if(!stream.reloaded&&(await safeToReload(c,t)||await clearDraft(c,t,'STALLED')&&await safeToReload(c,t))){
        await setRecovery({...r,stream:{...stream,reloaded:true}});
        await reloadTab(t.id);probe=await invoke(c,t,'probe');
      }else if(stream.reloaded&&!stream.stopped&&now-stream.changedAt>=40*60000){
        await setRecovery({...r,stream:{...stream,stopped:true}});
        await invoke(c,t,'stop-generation');await sleep(3000);probe=await invoke(c,t,'probe');
      }
    }
    if(probe.event==='BUSY')return probe;
  }
  r=await getRecovery();
  if(r.busySince)await setRecovery({...r,busySince:null,stream:null,stallNotified:false});
  if(['TRANSIENT_PAGE_ERROR','CHAT_UNLOADABLE','ALERT_OR_DIALOG','UI_UNRECOGNIZED'].includes(probe.event)){
    // One reload per distinct stage (wording), at most two per episode.
    r=await getRecovery();
    const tr=r.transient??{reloads:0,stages:[]},stage=probe.alertText??probe.event;
    // Error + draft: the draft goes first (kept locally), then the reload.
    if(tr.reloads<2&&!tr.stages.includes(stage)&&!await safeToReload(c,t))await clearDraft(c,t,'ERROR');
    if(tr.reloads<2&&!tr.stages.includes(stage)&&await safeToReload(c,t)){
      await setRecovery({...r,transient:{reloads:tr.reloads+1,stages:[...tr.stages,stage]}});
      await reloadTab(t.id);probe=await invoke(c,t,'probe');
    }
  }
  // The same error notice for a third slot in a row, after reloads: send
  // anyway, ignoring only the notices already on screen.
  if(probe.event==='TRANSIENT_PAGE_ERROR'){
    r=await getRecovery();
    if(r.streak?.cause==='TRANSIENT_PAGE_ERROR'&&r.streak.count>=STUCK_PUSH_AFTER){
      F().pushThrough=true;
      probe=await invoke(c,t,'probe');
      await S.set({lastPushThrough:{at:Date.now(),event:probe.event,streak:r.streak.count}});
    }
  }
  if(probe.event==='CHAT_UNLOADABLE'){
    // Count slots in a row where this chat would not load, even after a reload.
    r=await getRecovery();
    const u=r.unloadable?.url===c.url?r.unloadable:{url:c.url,count:0,since:now};
    await setRecovery({...r,unloadable:{...u,count:u.count+1,last:now}});
  }
  if(probe.event==='DRAFT_EXISTS'&&!probe.ownDraft){
    // A person's draft: clear at once after an error, else once it has sat
    // unchanged past the grace period. A changing draft restarts the clock.
    r=await getRecovery();
    const fd=r.foreignDraft&&r.foreignDraft.hash===probe.draftHash?r.foreignDraft:{hash:probe.draftHash??null,since:now};
    await setRecovery({...r,foreignDraft:fd});
    const why=probe.replyState==='ERROR'?'ERROR':now-fd.since>=DRAFT_GRACE?'STALE':null;
    if(why&&await clearDraft(c,t,why))probe=await invoke(c,t,'probe');
  }
  if(probe.event==='DRAFT_EXISTS'&&probe.ownDraft){
    const cleared=await invoke(c,t,'clear-own-draft');
    await S.set({lastClearedDraft:{at:Date.now(),event:cleared.event}});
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
  try{const t=await tabFor(c);const own=d?.attempt===s.pending;v=await invoke({...c,prompt:own?d.prompt:c.prompt,imageTool:own&&!!d.imageTool,excludeKey:lastSent?.turnKey??null},t,'verify-posted');}
  catch(e){v={event:e.message};}
  if(v.event==='POSTED_VERIFIED'){
    const now=Date.now();
    await S.set({lastSent:{...(d??{}),confirmedAt:now,attemptedAt:d?.at??s.lastAttempt,receipt:'EXTENSION_VERIFIED',turnKey:v.turnKey},lastResolution:{at:now,attempt:s.pending,outcome:'EXTENSION_VERIFIED_POSTED'}});
    await setRecovery({...r,unknownVerify:null});
    const next={...s,pending:null,sent:s.sent+1,lastOutputAt:now,nextDue:Math.max((s.lastAttempt??now)+c.intervalMinutes*60000,now+60000),reason:'CONFIRMED_BY_EXTENSION'};
    await save(next);await schedule(c,next);await succeeded();
    try{await observeAfterPost();}catch{}
    return {event:'CONFIRMED_BY_EXTENSION',tries};
  }
  if(v.event==='DELIVERY_FAILED'){
    // ChatGPT says the message was not delivered: clear the intent (no
    // duplicate risk) and leave this chat, or try again next slot.
    await setRecovery({...r,unknownVerify:null});
    await S.set({lastRejectedPost:{at:Date.now(),turnKey:null,url:c.url,why:'DELIVERY_FAILED'}});
    const cleared={...s,pending:null,lastOutputAt:Date.now(),reason:'DELIVERY_FAILED'};
    await save(cleared);
    if(c.rollover?.auto&&projectPathOf(c.url)&&!F().halted)return beginRollover('DELIVERY_FAILED');
    const next={...cleared,nextDue:Date.now()+c.intervalMinutes*60000};await save(next);await schedule(c,next);
    return {event:'DELIVERY_FAILED'};
  }
  if(tries>=UNKNOWN_VERIFY_LIMIT){
    await setRecovery({...r,unknownVerify:null});
    await S.set({autoReconcile:{attempt:s.pending,at:Date.now()}});
    throw Error('RECONCILE_REQUIRED');
  }
  await setRecovery({...r,unknownVerify:{attempt:s.pending,tries,at:Date.now(),event:v.event}});
  await chrome.alarms.create(A(ALARM),{when:Date.now()+SOON});
  return {event:'RESULT_UNKNOWN_AUTO',tries};
}
async function sendOnce(c,s,t,now,generation,{prompt=c.prompt,imageTool=false,kind,attachment=null}={}){
  const pending={...s,pending:crypto.randomUUID(),lastAttempt:now,lastOutputAt:now,nextDue:now+c.intervalMinutes*60000,reason:'ATTEMPTING'};
  const details={at:now,url:c.url,connector:c.connector,prompt,attempt:pending.pending,...(imageTool?{imageTool:true}:{}),...(kind?{kind}:{})};
  await S.set({attemptDetails:details});
  await save(pending);
  if(generation!==F().cancellation||F().halted) throw Error('CANCELLED');
  const outcome=await invoke({...c,prompt,imageTool,attachment},t,'send',pending.pending);
  await S.set({attemptDetails:{...details,outcome}});
  return {pending,details,outcome};
}
// Human 2026-12-04: an image job is a short instruction posted with the
// "Create image" chip, built from the work table row alone (no Git reading).
const IMAGE_BRIEF_MAX=800;
// Human 2026-12-04: ChatGPT could not open a Drive link to the reference (v05),
// so a reference image is attached to the post itself. It comes from the same
// repository as the work table and must match the SHA-256 the row approves.
const REFERENCE_PATH=/^(?!.*\.\.)(?!\/)[A-Za-z0-9._\/-]+\.png$/;
function validReference(ref){return !!ref&&typeof ref==='object'&&typeof ref.path==='string'&&REFERENCE_PATH.test(ref.path)&&typeof ref.sha256==='string'&&/^[0-9a-f]{64}$/.test(ref.sha256);}
async function loadReference(c,ref){
  if(!validReference(ref))return null;
  const f=await fetchRepoFile(c.github,ref.path).catch(()=>null);
  if(!f)return null;
  const bytes=Uint8Array.from(atob(f.base64),ch=>ch.charCodeAt(0));
  const hex=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(hex!==ref.sha256||bytes.length!==f.size)return null;
  return {name:ref.path.split('/').pop(),type:'image/png',base64:f.base64};
}
// Human 2026-12-07: the Drive save fails (account storage full). The extension
// now saves the generated PNG itself, so the job no longer asks for Drive.
const imageJobText=job=>`${job.id} ${job.version} の候補画像を1枚だけ生成してください。${job.reference?`添付した参照画像（${job.reference.path.split('/').pop()}）に色・明るさ・画風を合わせてください。`:''}${job.brief} 画像に文字やIDは描き込まないでください。生成後は再生成や加工をしないでください。`;
// After an image post: watch the same chat until the image and its Drive link
// show up. A link is not proof of the file (checked outside the extension).
// Each follow-up is sent at most once; a post whose result is unknown is
// re-read by autoVerify, never resent.
const IMAGE_WAIT_MAX=45*60000;
// The generated image is read in the page (adapter mode read-image) and saved
// to Downloads/<IMAGE_DOWNLOAD_DIR>/<file>. The Mac intake takes it from there
// into Git. Only the one image after our own image job's post is read.
const IMAGE_DOWNLOAD_DIR='vamp-pon-originals';
const IMAGE_FILE=/^yorunoshirube-[a-z0-9-]+-v\d+\.png$/;
async function downloadOriginal(c,t,d){
  if(!IMAGE_FILE.test(d.file??''))return {event:'IMAGE_FILE_INVALID'};
  const r=await invoke(c,t,'read-image');
  if(r.event!=='IMAGE_READ'||typeof r.base64!=='string')return {event:r.event};
  const bytes=Uint8Array.from(atob(r.base64),ch=>ch.charCodeAt(0));
  if(bytes.length!==r.size)return {event:'IMAGE_SIZE_MISMATCH'};
  const sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const original={sha256,size:r.size,width:r.width,height:r.height,file:`${IMAGE_DOWNLOAD_DIR}/${d.file}`};
  let id;
  try{id=await chrome.downloads.download({url:'data:image/png;base64,'+r.base64,filename:original.file,conflictAction:'overwrite',saveAs:false});}
  catch{return {event:'DOWNLOAD_FAILED'};}
  for(let i=0;i<60;i++){
    const [x]=await chrome.downloads.search({id});
    if(x?.state==='complete')return {event:'DOWNLOADED',original:{...original,downloadId:id}};
    if(!x||x.state==='interrupted')return {event:'DOWNLOAD_INTERRUPTED',error:x?.error??null};
    await sleep(250);
  }
  return {event:'DOWNLOAD_PENDING'};
}
const IMAGE_OPEN=['POSTED','SAVE_SENDING','SAVE_REQUESTED','RETRY_SENDING','RETRY_REQUESTED'];
async function closeImageDelivery(d,phase,extra={}){
  const {imageDeliveryHistory=[]}=await S.get('imageDeliveryHistory');
  const done={...d,...extra,phase,closedAt:Date.now()};
  await S.set({imageDelivery:done,imageDeliveryHistory:[...imageDeliveryHistory,done].slice(-20)});
  return null;
}
async function followImageDelivery(c,s,generation){
  const {imageDelivery:d}=await S.get('imageDelivery');
  if(!d||!IMAGE_OPEN.includes(d.phase)||!sameChat(d.url,c.url))return null;
  const now=Date.now();
  let t;
  try{t=await ensureTab(c);}
  catch(e){if(['TARGET_TAB_MISSING','MULTIPLE_TARGET_TABS','ROLLOVER_TAB_UNAVAILABLE','ROLLOVER_NEW_CHAT_TIMEOUT'].includes(e.message))return skip(c,s,e.message,{},{soon:true});throw e;}
  const probe=await probeWithRepair(c,t);
  const since=d.lastPostAt??d.postedAt;
  const waitMore=async why=>{
    if(now-since>=IMAGE_WAIT_MAX)return closeImageDelivery(d,'STALLED',{lastEvent:why});
    await S.set({imageDelivery:{...d,checks:(d.checks??0)+1,lastCheckAt:now,lastEvent:why}});
    return skip(c,s,'IMAGE_GENERATING',probe,{soon:true});
  };
  if(probe.event==='BUSY')return waitMore('BUSY');
  if(probe.event!=='IDLE_EMPTY'){
    await S.set({imageDelivery:{...d,lastCheckAt:now,lastEvent:probe.event}});
    if(now-since>=IMAGE_WAIT_MAX)return closeImageDelivery(d,'STALLED',{lastEvent:probe.event});
    return skip(c,s,probe.event,probe);
  }
  const seen=probe.imageDelivery??{},reply=probe.replyState;
  if(reply==='ERROR')return closeImageDelivery(d,'REPLY_ERROR');
  if(reply!=='DONE')return waitMore(reply??'NONE');
  // A save-only or retry post may still be unsettled: wait for autoVerify.
  if(d.phase==='SAVE_SENDING'||d.phase==='RETRY_SENDING')return waitMore(d.phase);
  if(seen.driveLink)return closeImageDelivery(d,'LINKED',{image:d.image||!!seen.image});
  if(d.phase==='SAVE_REQUESTED')return closeImageDelivery(d,'SAVE_UNCONFIRMED');
  if(seen.image){
    // Nothing is posted: the original is read and saved locally. A failed read
    // is retried at the next check until IMAGE_WAIT_MAX.
    const got=await downloadOriginal(c,t,d);
    if(got.event==='DOWNLOADED')return closeImageDelivery(d,'DOWNLOADED',{image:true,original:got.original});
    return waitMore('IMAGE_'+got.event);
  }
  let next,prompt,imageTool=false,attachment=null;
  if(d.phase==='POSTED'){
    next='RETRY';prompt=d.text;imageTool=true;
    if(d.reference){
      attachment=await loadReference(c,d.reference);
      if(!attachment){await S.set({imageDelivery:{...d,lastCheckAt:now,lastEvent:'IMAGE_REFERENCE_UNAVAILABLE'}});return skip(c,s,'IMAGE_REFERENCE_UNAVAILABLE',{},{soon:true});}
    }
  }
  else return closeImageDelivery(d,'NO_IMAGE');
  if(generation!==F().cancellation||F().halted)throw Error('CANCELLED');
  const sending={...d,image:d.image||!!seen.image,phase:next+'_SENDING',lastPostAt:now};
  await S.set({imageDelivery:sending});
  const {pending,details,outcome}=await sendOnce(c,s,t,now,generation,{prompt,imageTool,attachment,kind:'IMAGE_'+next});
  if(outcome.clickAttempted===false){
    await S.set({imageDelivery:{...d,lastEvent:outcome.event,lastCheckAt:now},lastFailure:{...outcome,at:Date.now()}});
    await save({...(await read()).state,pending:null});
    return skip(c,(await read()).state,'PRE_SEND_FAILED',outcome,{soon:true});
  }
  if(outcome.event==='CONFIRMED'){
    await S.set({imageDelivery:{...sending,phase:next+'_REQUESTED',lastPostAt:Date.now()}});
    const latest=(await read()).state;
    const done={...pending,enabled:latest.enabled&&!F().halted,pending:null,sent:latest.sent+1,lastOutputAt:Date.now(),nextDue:Date.now()+SOON,reason:'CONFIRMED'};
    await S.set({lastSent:{...details,confirmedAt:Date.now(),receipt:'USER_MESSAGE_CONFIRMED',turnKey:outcome.turnKey??null}});
    await save(done);await succeeded();
    if(F().halted)await stop('CONFIRMED_AFTER_STOP');else await schedule(c,done);
    return {event:'IMAGE_'+next+'_REQUESTED'};
  }
  // Clicked but unconfirmed: autoVerify re-reads it (never resends). The phase
  // moves on, so this follow-up is not sent again either way.
  await S.set({imageDelivery:{...sending,phase:next+'_REQUESTED'},lastFailure:{...outcome,at:Date.now()}});
  const cur=(await read()).state;
  await save({...cur,reason:'RESULT_UNKNOWN_AUTO',lastOutputAt:Date.now()});
  await chrome.alarms.create(A(ALARM),{when:Date.now()+SOON});
  return {event:'RESULT_UNKNOWN_AUTO',cause:outcome.cause??null};
}
function queueVerifiedOriginal(rows,delivery,source) {
  if(!delivery||!rows||delivery.key!==`${source}:${delivery.id}/${delivery.version}`)return null;
  const progress=rows.find(row=>row?.id===delivery.id)?.progress;
  if(!progress)return null;
  const candidates=[{version:progress.candidate?.version,storage:progress.storage},
    progress[`candidate${delivery.version.toUpperCase()}`],
    ...(Array.isArray(progress.additionalCandidates)?progress.additionalCandidates:[])];
  const original=candidates.find(candidate=>candidate?.version===delivery.version&&
    ['google-drive','git'].includes(candidate.storage?.provider)&&candidate.storage.status==='verified'&&
    candidate.storage.candidateKey===delivery.file&&
    /^[a-f0-9]{64}$/i.test(candidate.storage.sha256??''));
  return original?{key:delivery.key}:null;
}
async function nextImageJob(c,s) {
  const rows=await fetchImageQueue(c.github,c.imageQueuePath);
  const {imageQueueReceipts={},imageDelivery}=await S.get(['imageQueueReceipts','imageDelivery']);
  const source=`${c.github.repo}/${c.github.branch}/${c.imageQueuePath}`;
  const verifiedOriginal=queueVerifiedOriginal(rows,imageDelivery,source);
  for(const row of rows??[]){
    const approved=row?.progress?.approvedRun;
    if(!['ready','revise'].includes(row?.queueStatus)||row.activation!=='human-approved-single-candidate'||
       approved?.count!==1||typeof row.id!=='string'||!/^[a-z0-9-]+$/.test(row.id)||
       typeof approved.version!=='string'||!/^v\d+$/.test(approved.version)||
       approved.driveFileName!==`yorunoshirube-${row.id}-${approved.version}.png`||
       row.progress.storage?.status==='verified'||row.progress.candidate?.version===approved.version||
       typeof row.generate!=='string'||!row.generate.trim()||row.generate.length>IMAGE_BRIEF_MAX||
       approved.referenceImage!==undefined&&!validReference(approved.referenceImage))continue;
    const key=`${source}:${row.id}/${approved.version}`;
    if(Object.hasOwn(imageQueueReceipts,key))continue;
    await S.set({imageQueueCheck:{at:Date.now(),status:'READY',id:row.id,version:approved.version,verifiedOriginal}});
    return {key,id:row.id,version:approved.version,file:approved.driveFileName,brief:row.generate.trim(),reference:approved.referenceImage?{path:approved.referenceImage.path,sha256:approved.referenceImage.sha256}:null};
  }
  const status=rows?'WAITING':'UNAVAILABLE';
  await S.set({imageQueueCheck:{at:Date.now(),status,verifiedOriginal}});
  const next={...s,nextDue:Date.now()+c.intervalMinutes*60000};
  await save(next);
  await schedule(c,next);
  return null;
}
async function run(manual=false) {
  const generation=F().cancellation;
  // While a rollover is unresolved nothing is sent; its own alarm re-checks it.
  if((await read()).rollover)return {event:'ROLLOVER_IN_PROGRESS'};
  // A chat the person just created in the project takes over before this slot.
  await followNewChat().catch(()=>null);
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
  if(manual)F().halted=false;
  if(c.imageQueuePath&&!manual){
    const followed=await followImageDelivery(c,s,generation);
    if(followed)return followed;
  }
  const imageJob=c.imageQueuePath&&!manual?await nextImageJob(c,(await read()).state):null;
  if(c.imageQueuePath&&!manual&&!imageJob){
    const {imageQueueCheck}=await S.get('imageQueueCheck');
    return {event:imageQueueCheck?.status==='UNAVAILABLE'?'IMAGE_QUEUE_UNAVAILABLE':'IMAGE_QUEUE_WAIT'};
  }
  let attachment=null;
  if(imageJob?.reference){
    attachment=await loadReference(c,imageJob.reference);
    if(!attachment)return skip(c,(await read()).state,'IMAGE_REFERENCE_UNAVAILABLE');
  }
  let t;
  if(manual)t=await tabFor(c);
  else{
    try{t=await ensureTab(c);}
    catch(e){
      if(e.message==='MULTIPLE_TARGET_TABS'){
        // Close only tabs this extension opened itself; never a person's tab.
        const own=(await getRecovery()).ownTabs??[],tabs=await targetTabs(c),mine=tabs.filter(x=>own.includes(x.id));
        if(mine.length&&tabs.length-mine.length>=1){for(const x of mine)await closeTab(x.id);await S.set({lastOwnTabsClosed:{at:Date.now(),count:mine.length}});t=await tabFor(c).catch(()=>null);}
        // Human 2026-12-02: no manual tidying. Keep the tab used last; close the
        // other copies of the same chat whose input box is empty.
        if(!t){
          const all=await targetTabs(c);
          const keep=all.find(x=>x.active)??[...all].sort((a,b)=>(b.lastAccessed??0)-(a.lastAccessed??0))[0];
          let closed=0,kept=0;
          for(const x of all){if(x.id===keep.id)continue;const d=await invoke(c,x,'draft-state').catch(()=>null);if(d?.composer&&d.empty){await closeTab(x.id);closed++;}else kept++;}
          if(closed)await S.set({lastAutoClosedTabs:{at:Date.now(),count:closed}});
          if(!kept)t=await tabFor(c).catch(()=>null);
        }
        if(!t){await S.set({lastDuplicateTabs:{at:Date.now(),count:tabs.length,windows:new Set(tabs.map(x=>x.windowId)).size,locations:tabs.map(x=>({windowId:x.windowId,index:x.index,active:!!x.active}))}});return skip(c,s,e.message);}
      }
      else if(['TARGET_TAB_MISSING','ROLLOVER_TAB_UNAVAILABLE','ROLLOVER_NEW_CHAT_TIMEOUT'].includes(e.message))return skip(c,s,e.message);
      else throw e;
    }
  }
  const probe=manual?await invoke(c,t,'probe'):await probeWithRepair(c,t);
  if(probe.event==='BUSY'){
    if(manual){const next={...s,skipped:s.skipped+1,lastOutputAt:now,nextDue:now+c.intervalMinutes*60000,reason:'BUSY'};await save(next);await schedule(c,next);return probe;}
    return skip(c,s,'BUSY',probe);
  }
  // Human 2026-12-03 (image work): one reply can fill a whole chat, so each
  // post goes to a brand-new chat in the project once the current one is idle
  // (or already full). The old chat is left as it is.
  if(c.freshChat&&projectPathOf(c.url)&&!manual&&['IDLE_EMPTY','CONVERSATION_FULL'].includes(probe.event)){
    const {imageDelivery:d}=await S.get('imageDelivery');
    const unsaved=d&&sameChat(d.url,c.url)?d.phase!=='LINKED'&&!!d.image:probe.imageDelivery?.image===true&&probe.imageDelivery.driveLink!==true;
    return beginRollover('FRESH_CHAT',unsaved,imageJob,attachment);
  }
  if(imageJob)return skip(c,s,probe.event,probe);
  if(probe.event==='CONVERSATION_FULL'&&c.rollover?.auto)return beginRollover('CONVERSATION_FULL');
  // Human 2026-12-02: a chat that will not load three slots in a row is left
  // for a new chat in the same project, exactly like a full one.
  if(probe.event==='CHAT_UNLOADABLE'&&c.rollover?.auto&&(await getRecovery()).unloadable?.count>=UNLOADABLE_LIMIT)return beginRollover('CHAT_UNLOADABLE');
  if(probe.event==='TRANSIENT_PAGE_ERROR'&&c.rollover?.auto&&projectPathOf(c.url)){const st=(await getRecovery()).streak;if(st?.cause==='TRANSIENT_PAGE_ERROR'&&st.count>=STUCK_ROLLOVER_AFTER)return beginRollover('STUCK_ERROR');}
  if(probe.event!=='IDLE_EMPTY'){
    if(manual||STOP_CAUSES.includes(probe.event))throw Error(probe.event);
    return skip(c,s,probe.event,probe);
  }
  if(generation!==F().cancellation) throw Error('CANCELLED');
  let {pending,details,outcome}=await sendOnce(c,s,t,now,generation);
  if(!manual&&outcome.clickAttempted===false&&outcome.event!=='CANCELLED'){
    // Nothing was clicked. Clear the intent, never stop the schedule for it.
    const r=await getRecovery(),fails=(r.preSendFails??0)+1;
    await S.set({lastFailure:{...outcome,at:Date.now()}});
    const cleared={...(await read()).state,pending:null,lastOutputAt:Date.now()};
    await save(cleared);
    await setRecovery({...r,preSendFails:fails});
    if(fails>=3&&!r.preSendReloaded&&await safeToReload(c,t)){
      // Third miss in a row: reload once and try again in the same slot.
      await setRecovery({...(await getRecovery()),preSendReloaded:true});
      await invoke(c,t,'clear-own-draft').catch(()=>{});
      await reloadTab(t.id);
      const again=await probeWithRepair(c,t);
      if(again.event==='IDLE_EMPTY'&&generation===F().cancellation&&!F().halted){
        ({pending,details,outcome}=await sendOnce(c,cleared,t,Date.now(),generation));
        if(outcome.clickAttempted===false){
          await save({...(await read()).state,pending:null});
          return skip(c,(await read()).state,'PRE_SEND_FAILED',outcome,{soon:true});
        }
      }else return skip(c,(await read()).state,'PRE_SEND_FAILED',outcome,{soon:true});
    }else return skip(c,cleared,'PRE_SEND_FAILED',outcome,{soon:true});
  }
  if(['CONVERSATION_FULL','DELIVERY_FAILED'].includes(outcome.event)&&outcome.afterSend){
    const why=outcome.event;
    // ChatGPT drew the post and then refused it with the "maximum length"
    // alert; no reply starts. That is an explicit "not delivered", so the
    // intent is cleared (no duplicate risk) and the chat is handed over.
    await S.set({lastFailure:{...outcome,at:Date.now()},lastRejectedPost:{at:Date.now(),turnKey:outcome.turnKey??null,url:c.url}});
    const cur=(await read()).state;
    await save({...cur,pending:null,lastOutputAt:Date.now(),reason:why});
    if(c.rollover?.auto&&!F().halted&&projectPathOf(c.url)){
      // Keep the schedule if it was running; the initial post carries the body.
      if(cur.enabled===false&&s.enabled)await save({...(await read()).state,enabled:true});
      return beginRollover(why);
    }
    if(why==='DELIVERY_FAILED')return skip(c,(await read()).state,'DELIVERY_FAILED',outcome);
    throw Error('CONVERSATION_FULL');
  }
  if(outcome.clickAttempted===false&&await settleKnownPreSendStop())return {event:'PRE_SEND_STOP'};
  if(outcome.event==='RESULT_UNKNOWN'){
    await S.set({lastFailure:{...outcome,at:Date.now()}});
    if(!manual&&!F().halted){
      // Keep the intent (no send can happen), keep the schedule, re-read soon.
      const cur=(await read()).state;
      await save({...cur,reason:'RESULT_UNKNOWN_AUTO',lastOutputAt:Date.now()});
      await chrome.alarms.create(A(ALARM),{when:Date.now()+SOON});
      return {event:'RESULT_UNKNOWN_AUTO',cause:outcome.cause??null};
    }
  }
  if(outcome.event!=='CONFIRMED') throw Error(outcome.event);
  const latest=(await read()).state;
  const stopped=latest.reason!=='ATTEMPTING';
  const next={...pending,enabled:latest.enabled&&!F().halted,pending:null,sent:latest.sent+1,lastOutputAt:Date.now(),reason:stopped?'CONFIRMED_AFTER_STOP':'CONFIRMED'};
  await S.set({lastSent:{...details,confirmedAt:Date.now(),receipt:'USER_MESSAGE_CONFIRMED',turnKey:outcome.turnKey??null}});
  await save(next);
  await succeeded();
  if(F().halted)await stop('CONFIRMED_AFTER_STOP');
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
async function beginRollover(trigger,keepOldTab=false,imageJob=null,attachment=null){
  const {config:c,state:s,rollover:active,evidence,chatCounter,rolloverHistory}=await read();
  validateConfig(c);
  if(active)throw Error('ROLLOVER_RECONCILE_REQUIRED');
  if(!validState(s)||s.pending)throw Error('RECONCILE_REQUIRED');
  // Observed 2026-12-03 15:23/15:26 (image project): a brand-new chat was
  // "full" again on its first normal send, so handovers would repeat forever.
  // An automatic handover right after another one, with no normal post
  // getting through in between, stops and asks a person instead.
  if(AUTO_TRIGGERS.includes(trigger)){
    const prev=(rolloverHistory??[]).at(-1),{lastSent}=await read();
    const normalSince=lastSent&&lastSent.kind!=='ROLLOVER'&&(lastSent.confirmedAt??0)>(prev?.at??0);
    if(prev&&Date.now()-prev.at<ROLLOVER_LOOP_WINDOW&&!normalSince)throw Error('ROLLOVER_LOOP');
  }
  const projectPath=projectPathOf(c.url);
  if(!projectPath)throw Error('PROJECT_NEW_CHAT_UNAVAILABLE');
  const number=chatNumberOf(chatCounter,rolloverHistory)+1;
  // A fresh chat per post carries the message alone (no handover preamble).
  const text=imageJob?imageJobText(imageJob):trigger==='FRESH_CHAT'?c.prompt:buildInitialText({number,config:c,evidence,fromUrl:c.url});
  if(text.length>PROMPT_MAX)throw Error('INITIAL_PROMPT_TOO_LONG');
  const attempt=crypto.randomUUID(),now=Date.now();
  // Automatic rollovers keep the schedule; a manual one leaves it off.
  const imageTool=!!imageJob;
  const txn={attempt,trigger,number,keepOldTab,imageJob,fromUrl:c.url,projectPath,text,startedAt:now,phase:'OPEN_NEW_CHAT',continueAfter:['CONVERSATION_FULL','CHAT_UNLOADABLE','STUCK_ERROR','DELIVERY_FAILED','FRESH_CHAT'].includes(trigger)&&s.enabled,tabId:null,newUrl:null,verifyTries:0,cause:null};
  await chrome.alarms.clear(A(ALARM));
  await S.set({rollover:txn,attemptDetails:{at:now,url:'https://chatgpt.com'+projectPath,connector:c.connector,prompt:text,attempt,kind:'ROLLOVER'}});
  await save({...s,enabled:false,pending:attempt,lastAttempt:now,lastOutputAt:now,reason:'ATTEMPTING'});
  let tabId=null,outcome;
  try{
    const tab=await chrome.tabs.create({url:'https://chatgpt.com'+projectPath,active:false});
    tabId=tab.id;
    await S.set({rollover:{...txn,tabId,phase:'WAIT_NEW_CHAT'}});
    await waitTabComplete(tabId);
    outcome=await invoke({...c,prompt:text,projectPath,imageTool,attachment},{id:tabId},'send-initial',attempt);
    // Observed 2026-12-03: ChatGPT keeps text typed into the project page's
    // "New chat in …" box, and it blocked an automatic handover. That box is
    // not a chat anyone is answering in, so the text is kept as a local copy,
    // cleared, and the handover is tried once more.
    if(outcome.event==='DRAFT_EXISTS'&&txn.continueAfter&&c.recovery?.clearStaleDraft!==false){
      const res=await invoke({...c,prompt:text,projectPath},{id:tabId},'clear-initial-draft').catch(e=>({event:e.message}));
      await S.set({lastClearedDraft:{at:Date.now(),event:res.event,why:'PROJECT_PAGE',own:!!res.ownDraft,length:res.backup?.length??0}});
      if(res.backup)await S.set({draftBackup:{at:Date.now(),why:'PROJECT_PAGE',text:res.backup}});
      if(res.event==='CLEARED_DRAFT'||res.event==='IDLE_EMPTY')outcome=await invoke({...c,prompt:text,projectPath,imageTool,attachment},{id:tabId},'send-initial',attempt);
    }
  }catch(e){outcome={event:e.message,phase:'OPEN_NEW_CHAT',clickAttempted:false};}
  await S.set({attemptDetails:{at:now,url:'https://chatgpt.com'+projectPath,connector:c.connector,prompt:text,attempt,kind:'ROLLOVER',outcome}});
  if(outcome.event==='CONFIRMED')return completeRollover({...txn,tabId},outcome.newUrl,outcome.turnKey,'RECEIPT_CONFIRMED');
  if(outcome.clickAttempted!==true){
    // Proven not posted: close only the tab this rollover opened and fail closed.
    await closeTab(tabId);
    await S.remove('rollover');
    const cur=(await read()).state;
    // Nothing was posted. An automatic handover that hit something passing
    // (busy page, a notice, offline, a draft that could not be cleared) keeps
    // the schedule and tries again next slot instead of stopping.
    if(txn.continueAfter&&!F().halted&&KNOWN_CAUSES.includes(outcome.event)){
      await S.set({lastFailure:{...outcome,at:Date.now()}});
      await save({...cur,pending:null,enabled:true,lastOutputAt:Date.now()});
      return skip(c,(await read()).state,outcome.event,outcome);
    }
    await save({...cur,pending:null,enabled:false,reason:outcome.event,lastOutputAt:Date.now()});
    throw Error(outcome.event==='CANCELLED'?'CANCELLED':outcome.event);
  }
  await S.set({rollover:{...txn,tabId,phase:'VERIFY',newUrl:outcome.newUrl??null,cause:outcome.cause??null}});
  const cur=(await read()).state;
  await save({...cur,reason:'ROLLOVER_RESULT_UNKNOWN',lastOutputAt:Date.now()});
  await chrome.alarms.create(A(ROLLOVER_ALARM),{when:Date.now()+60000});
  return {event:'ROLLOVER_RESULT_UNKNOWN',cause:outcome.cause??null};
}
async function completeRollover(txn,newUrl,turnKey,how){
  const {config:c,state:s,rolloverHistory=[]}=await read();
  if(!newUrl||chatIdOf(newUrl)===chatIdOf(txn.fromUrl)||projectPathOf(newUrl)!==txn.projectPath)throw Error('NEW_CHAT_URL_UNCONFIRMED');
  const now=Date.now(),config={...await rawConfig(),url:newUrl};
  const history=[...rolloverHistory,{number:txn.number,from:txn.fromUrl,to:newUrl,startedAt:txn.startedAt,at:now,trigger:txn.trigger,how}].slice(-50);
  let closed=0;
  if(c.rollover?.closeOldTab!==false&&!txn.keepOldTab){
    // The old chat hit its limit and is no longer a target; leaving it open is
    // what produced indistinguishable duplicate tabs.
    for(const t of await chrome.tabs.query({url:'https://chatgpt.com/*'}))if(sameChat(t.url,txn.fromUrl)&&t.id!==txn.tabId){await closeTab(t.id);closed++;}
  }
  const {text:_text,...summary}=txn;
  const {imageQueueReceipts={}}=txn.imageJob?await S.get('imageQueueReceipts'):{};
  const queueReceipt=txn.imageJob?{imageQueueReceipts:{...imageQueueReceipts,[txn.imageJob.key]:{at:now,url:newUrl}}}:{};
  if(txn.imageJob){const {key,id,version,file}=txn.imageJob;queueReceipt.imageDelivery={key,id,version,file,reference:txn.imageJob.reference??null,text:txn.text,url:newUrl,postedAt:now,lastPostAt:now,phase:'POSTED',image:false,checks:0};}
  await S.set({...queueReceipt,config,rolloverHistory:history,chatCounter:txn.number,lastRollover:{...summary,newUrl,completedAt:now,how,closedOldTabs:closed},
    lastSent:{at:txn.startedAt,url:newUrl,connector:c.connector,prompt:txn.text,attempt:txn.attempt,confirmedAt:now,receipt:how,turnKey:turnKey??null,kind:'ROLLOVER'}});
  await S.remove('rollover');
  await chrome.alarms.clear(A(ROLLOVER_ALARM));
  const next={...s,pending:null,sent:s.sent+1,lastOutputAt:now,reason:'ROLLOVER_COMPLETE',enabled:txn.continueAfter&&!F().halted,nextDue:now+c.intervalMinutes*60000};
  await save(next);
  await succeeded();
  if(next.enabled)await schedule(config,next);
  // A fresh chat per post is routine, not news: no notice each time.
  if(txn.trigger!=='FRESH_CHAT')await notify('rollover',rolloverNotice(config,txn,newUrl,closed));
  return {event:'ROLLOVER_COMPLETE',newUrl,number:txn.number,closedOldTabs:closed};
}
async function toHuman(txn,cause){
  await S.set({rollover:{...txn,phase:'RECONCILE',cause}});
  await chrome.alarms.clear(A(ROLLOVER_ALARM));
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
  try{await waitTabComplete(tab.id);r=await invoke({...c,prompt:txn.text,projectPath:txn.projectPath,imageTool:!!txn.imageJob},{id:tab.id},'verify-initial');}
  catch(e){r={event:e.message};}
  if(r.event==='INITIAL_VERIFIED')return completeRollover(t2,r.newUrl,r.turnKey,'EXTENSION_VERIFIED');
  const tries=txn.verifyTries+1;
  if(tries>=ROLLOVER_VERIFY_LIMIT)return toHuman({...t2,verifyTries:tries,lastVerify:{at:Date.now(),event:r.event,opened,look:r.look??null}},r.reason??r.event);
  await S.set({rollover:{...t2,verifyTries:tries,newUrl:txn.newUrl??r.newUrl??null,lastVerify:{at:Date.now(),event:r.event,opened,look:r.look??null}}});
  await chrome.alarms.create(A(ROLLOVER_ALARM),{when:Date.now()+60000});
  return {event:'ROLLOVER_RESULT_UNKNOWN',verifyTries:tries};
}
async function stop(reason='USER_STOP') {
  F().cancellation++;
  F().halted=true;
  await chrome.alarms.clear(A(ALARM));
  const {state,lastFailure}=await read();
  if(state?.pending&&!lastFailure&&!['ATTEMPTING','RECONCILE_REQUIRED','INSTALLED_OR_UPDATED','USER_STOP','ROLLOVER_RECONCILE_REQUIRED','ROLLOVER_RESULT_UNKNOWN','CANCELLED'].includes(state.reason))
    await S.set({lastFailure:{event:'STOPPED',reason:state.reason,at:state.lastOutputAt}});
  await S.set({cancelledAttempt:state?.pending??null});
  if(validState(state)) await save({...state,enabled:false,reason,lastOutputAt:Date.now()});
}
async function dispatch(msg) {
  if(msg.action==='status') {
    await settleKnownPreSendStop();await releaseVerifiedUnsentCooldown();
    const {slackToken}=await S.get('slackToken');
    const {slackToken:_never,...data}=await read();
    // The page edits the stored settings, not the composed message.
    data.config=await rawConfig();
    return {...data,workerBuild:WORKER_BUILD,alarm:await chrome.alarms.get(A(ALARM)),summaryAlarm:await chrome.alarms.get(A(SUMMARY_ALARM))??null,rolloverAlarm:await chrome.alarms.get(A(ROLLOVER_ALARM))??null,hasSlackToken:!!slackToken,localSetup:(await chrome.storage.local.get('localSetupApplied')).localSetupApplied??null,lastSelfReload:(await chrome.storage.local.get('lastSelfReload')).lastSelfReload??null};
  }
  if(msg.action==='watch-github') {
    // One click from the dashboard, even while running: watch the repository
    // the message already names. Never stops the schedule on a problem.
    const c=await rawConfig();
    if(!c)return {event:'NOT_CONFIGURED'};
    if(c.github)return {event:'GITHUB_ALREADY_SET',repo:c.github.repo};
    const g=detectGithub(`${c.alwaysText??''}\n${c.prompt??''}`);
    if(!g)return {event:'GITHUB_NOT_FOUND'};
    const next={...c,github:{repo:g.repo,branch:g.branch,stopOnPr:null}};
    try{validateConfig(next);}catch{return {event:'GITHUB_INVALID'};}
    await S.set({config:next});
    return {event:'GITHUB_WATCH_SET',repo:g.repo,branch:g.branch};
  }
  if(msg.action==='set-slack-token') {
    // Write-only: the token is never echoed back to the page.
    if(msg.token===null){await S.remove('slackToken');return {event:'SLACK_TOKEN_CLEARED'};}
    // A typo here must not stop a running schedule, so report instead of throwing.
    if(typeof msg.token!=='string'||!/^xox[bp]-[A-Za-z0-9-]{10,}$/.test(msg.token))return {event:'SLACK_TOKEN_INVALID'};
    await S.set({slackToken:msg.token});return {event:'SLACK_TOKEN_SAVED'};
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
    await S.set({lastResolution:{at:Date.now(),attempt:s.pending,outcome:'HUMAN_CONFIRMED_NOT_POSTED',attemptDetails:attemptDetails??null,clearedCooldown:s.nextDue}});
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
    await S.set({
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
    F().halted=false;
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
    await S.set({rollover:{...txn,phase:'VERIFY',newUrl:plain,tabId:open?.id??null,verifyTries:0}});
    return verifyRollover();
  }
  if(msg.action==='rollover-abandon') {
    // Only after a human confirmed the new chat has no initial post and no draft.
    const {rollover:txn,state:s}=await read();
    if(!txn||msg.expectedAttempt!==txn.attempt||msg.confirmed!==true)throw Error('ROLLOVER_RECONCILE_REQUIRED');
    await closeTab(txn.tabId);
    await chrome.alarms.clear(A(ROLLOVER_ALARM));
    const {text:_t,...summary}=txn;
    await S.set({lastRollover:{...summary,abandonedAt:Date.now(),how:'HUMAN_CONFIRMED_NOT_POSTED'}});
    await S.remove('rollover');
    await save({...s,pending:null,enabled:false,reason:'ROLLOVER_ABANDONED',lastOutputAt:Date.now()});
    return {event:'ROLLOVER_ABANDONED'};
  }
  if(msg.action==='configure') {
    const c=validateConfig(msg.config); const {state}=await read();
    if(state && (!validState(state)||state.pending)) throw Error('RECONCILE_REQUIRED');
    if(state?.enabled) throw Error('STOP_BEFORE_CONFIGURE');
    // Saving config cannot reset cooldown, counters or an uncertain attempt.
    await S.set({config:c,state:state??initialState()});
    await scheduleSummary();
    return {event:'CONFIGURED'};
  }
  if(msg.action==='probe') {const {config}=await read();validateConfig(config);return invoke(config,await tabFor(config),'probe');}
  if(msg.action==='once') return run(true);
  if(msg.action==='start') {
    const {config:c,state:s}=await read();validateConfig(c);
    if(!validState(s)||s.pending||!c.exclusiveOwnerConfirmed) throw Error('RECONCILE_OR_OWNER_REQUIRED');
    F().halted=false;
    // Human 2026-12-03: starting or resuming sends right away instead of
    // waiting an interval. A chat still generating is simply skipped (BUSY),
    // so this cannot post on top of a running reply.
    const nextDue=Date.now();
    await setRecovery({...(await getRecovery()),episode:null,notified:{},transient:null,preSendFails:0,preSendReloaded:false,reopenedFor:null});
    const next={...s,enabled:true,nextDue,reason:'SCHEDULED'};
    await save(next);await schedule(c,next,{soon:true});return {event:'SCHEDULED'};
  }
  throw Error('ACTION_INVALID');
}
// --- Profiles and tabs (R5) -------------------------------------------------
const listProfiles=async()=>{const {profiles}=await chrome.storage.local.get('profiles');return [{id:'default',name:'案件1'},...(profiles??[])];};
const withProfile=(pid,fn)=>serial(async()=>{current=pid;return fn();});
async function bootProfile(){
  const {config:c,state:s}=await read();
  if(!c&&!s)return;
  validateConfig(c);
  const {rollover:txn}=await read();
  if(txn){if(txn.phase==='VERIFY'&&!await chrome.alarms.get(A(ROLLOVER_ALARM)))await chrome.alarms.create(A(ROLLOVER_ALARM),{when:Date.now()+60000});return;}
  if(s.enabled&&s.pending&&s.reason==='RESULT_UNKNOWN_AUTO'){if(!await chrome.alarms.get(A(ALARM)))await chrome.alarms.create(A(ALARM),{when:Date.now()+60000});return;}
  if(!validState(s)||s.pending)throw Error('RECONCILE_REQUIRED');
  if(s.enabled&&!await chrome.alarms.get(A(ALARM))) {
    const next={...s,nextDue:recoveredDue(s,Date.now(),c.intervalMinutes),reason:'ALARM_RECOVERED'};
    await save(next);await schedule(c,next);
  }
  if(c.slack?.enabled&&c.slack.summaryTime&&!await chrome.alarms.get(A(SUMMARY_ALARM)))await scheduleSummary();
}
async function targetTabs(c){
  return (await chrome.tabs.query({url:'https://chatgpt.com/*'})).filter(t=>sameChat(t.url,c.url));
}
// Close duplicates of the target chat only: keep the focused one (or the
// left-most), never touch other tabs. Nothing to do is not an error.
async function closeDuplicateTabs(c){
  const tabs=await targetTabs(c);
  if(tabs.length<=1)return {event:'NO_DUPLICATES',count:tabs.length};
  const keep=tabs.find(t=>t.active)??[...tabs].sort((a,b)=>a.windowId-b.windowId||a.index-b.index)[0];
  let closed=0;for(const t of tabs)if(t.id!==keep.id){await closeTab(t.id);closed++;}
  return {event:'CLOSED_DUPLICATE_TABS',closed,kept:keep.id};
}
async function profileAction(msg){
  const profiles=await listProfiles();
  if(msg.action==='profiles'){
    // Each 案件's state for the sidebar, read straight from storage.
    const all=await chrome.storage.local.get(null);
    const view=profiles.map(p=>{const n=nsOf(p.id),s=all[n+'state'];return {...p,configured:!!all[n+'config']?.url,
      status:s?toolbarState([s]):'off',reason:s?.reason??null,enabled:!!s?.enabled,nextDue:s?.nextDue??null,
      lastSentAt:all[n+'lastSent']?.confirmedAt??null,observed:all[n+'lastObserved']?.state??null};});
    return {event:'PROFILES',profiles:view};
  }
  if(msg.action==='add-profile'){
    const name=String(msg.name??'').trim().slice(0,40)||`案件${profiles.length+1}`;
    const id=crypto.randomUUID().slice(0,8);
    const extra=profiles.filter(p=>p.id!=='default');
    await chrome.storage.local.set({profiles:[...extra,{id,name}]});
    return {event:'PROFILE_ADDED',id,name};
  }
  if(msg.action==='remove-profile'){
    if(msg.profile==='default'||!profiles.some(p=>p.id===msg.profile))return {event:'PROFILE_INVALID'};
    current=msg.profile;
    const {state:s,rollover}=await read();
    if(s?.enabled||s?.pending||rollover)return {event:'PROFILE_BUSY'};
    for(const base of [ALARM,ROLLOVER_ALARM,SUMMARY_ALARM])await chrome.alarms.clear(A(base));
    const all=await chrome.storage.local.get(null);
    await chrome.storage.local.remove(Object.keys(all).filter(k=>k.startsWith(nsOf(msg.profile))));
    await chrome.storage.local.set({profiles:profiles.filter(p=>p.id!=='default'&&p.id!==msg.profile)});
    return {event:'PROFILE_REMOVED'};
  }
  return null;
}
// --- Follow a newly created chat (0.9.5) ------------------------------------
// ChatGPT chat ids grow with creation time (6b0d… < 6b0e…). When exactly one
// open tab shows a chat in the same project that is newer than the target and
// was never a target before, it becomes the target. Re-opening an older chat
// never switches. Two or more candidates switch nothing.
const idKey=id=>String(id??'').replace(/-/g,'');
async function followNewChat(){
  const {config:c,state:s,rollover,knownChats=[],rolloverHistory=[],chatCounter}=await read();
  if(!c||c.followNewChat===false||rollover||s?.pending)return null;
  const projectPath=projectPathOf(c.url),cur=chatIdOf(c.url);
  if(!projectPath||!cur)return null;
  const known=new Set([...knownChats,...rolloverHistory.flatMap(h=>[chatIdOf(h.from),chatIdOf(h.to)])]);
  const found=new Map();
  for(const t of await chrome.tabs.query({url:'https://chatgpt.com/*'})){
    let plain;try{const u=new URL(t.url);plain=u.origin+u.pathname;}catch{continue;}
    if(projectPathOf(plain)!==projectPath)continue;
    const id=chatIdOf(plain);
    if(!id||id===cur||known.has(id)||idKey(id)<=idKey(cur))continue;
    found.set(id,plain);
  }
  if(found.size!==1)return found.size>1?{event:'MULTIPLE_NEW_CHATS',count:found.size}:null;
  const [[,url]]=[...found];
  const now=Date.now(),number=chatNumberOf(chatCounter,rolloverHistory)+1;
  const config={...await rawConfig(),url};
  await S.set({config,chatCounter:number,knownChats:[...new Set([...knownChats,cur])].slice(-200),
    rolloverHistory:[...rolloverHistory,{number,from:c.url,to:url,at:now,trigger:'NEW_CHAT_TAB',how:'FOLLOWED_OPEN_TAB'}].slice(-50),
    lastRollover:{number,trigger:'NEW_CHAT_TAB',fromUrl:c.url,newUrl:url,completedAt:now,how:'FOLLOWED_OPEN_TAB'}});
  await notify('rollover',rolloverNotice(config,{number,trigger:'NEW_CHAT_TAB',fromUrl:c.url,continueAfter:!!s?.enabled},url,0));
  return {event:'FOLLOWED_NEW_CHAT',url,number};
}
// A newly opened chat is picked up as soon as its tab finishes loading.
chrome.tabs.onUpdated?.addListener((_id,info,tab)=>{
  if(info.status!=='complete'||!/^https:\/\/chatgpt\.com\/g\//.test(tab?.url??''))return;
  (async()=>{for(const {id} of await listProfiles())await withProfile(id,async()=>{const r=await followNewChat();if(r?.event==='FOLLOWED_NEW_CHAT')await record({...r,action:'follow-new-chat'});}).catch(()=>{});})().catch(()=>{});
});
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id || sender.url!==chrome.runtime.getURL('popup.html')) return false;
  const pid=typeof msg.profile==='string'?msg.profile:'default';
  if(msg.action==='stop'){
    // Emergency stop must not wait behind a slow adapter: cancel at once, then
    // record the stop in the queue so it cannot race other writes.
    const f=flags[pid]??={halted:false,cancellation:0};
    f.cancellation++;f.halted=true;
    (async()=>{
      const k=nsOf(pid);
      await chrome.alarms.clear(pid==='default'?ALARM:`${ALARM}:${pid}`);
      const st=(await chrome.storage.local.get(k+'state'))[k+'state'];
      await chrome.storage.local.set({[k+'cancelledAttempt']:st?.pending??null});
      if(validState(st))await chrome.storage.local.set({[k+'state']:{...st,enabled:false,reason:'USER_STOP',lastOutputAt:Date.now()}});
      await updateToolbar();
      reply({event:'STOPPED',reason:'USER_STOP'});
    })().catch(()=>reply({event:'STOP_FAILED'}));
    // The full record (original failure, last result) follows in the queue.
    withProfile(pid,async()=>{await stop();await record({event:'STOPPED',reason:'USER_STOP'});}).catch(()=>{});
    return true;
  }
  withProfile(pid,async()=>{
    const known=await listProfiles();
    if(!known.some(p=>p.id===pid))return {event:'PROFILE_INVALID'};
    const p=await profileAction(msg);if(p)return p;
    if(msg.action==='close-duplicate-tabs'){const {config:c}=await read();validateConfig(c);const r=await closeDuplicateTabs(c);await record({...r,action:msg.action});return r;}
    try{const result=await dispatch(msg);if(msg.action!=='status')await record({...result,action:msg.action});return result;}
    catch(e){await stop(e.message);const result={event:'STOPPED',reason:e.message};await record({...result,action:msg.action});return result;}
  }).then(reply,()=>reply({event:'STOPPED',reason:'UNEXPECTED'}));
  return true;
});
chrome.alarms.onAlarm.addListener(a=>{
  if(a.name===SELF_CHECK){selfCheck().catch(()=>{});return;}
  const [base,pid='default']=a.name.split(':');
  // The failure path stays inside the single-writer queue as well.
  if(base===ALARM)withProfile(pid,async()=>{
    try{const r=await run();await record({...r,action:'alarm'});}
    catch(e){await stop(e.message);await record({event:'STOPPED',reason:e.message,action:'alarm'});await notifyStop(e.message);}
  }).catch(()=>{});
  if(base===ROLLOVER_ALARM)withProfile(pid,async()=>{const r=await verifyRollover();await record({...r,action:'rollover-verify'});}).catch(()=>{});
  if(base===SUMMARY_ALARM)withProfile(pid,async()=>{const data=await read();await notify('summary',summaryText(data));await scheduleSummary();}).catch(()=>{});
});
chrome.runtime.onStartup.addListener(()=>{(async()=>{
  for(const {id} of await listProfiles())withProfile(id,async()=>{try{
    const {config:c,state:s,rollover:txn}=await read();
    if(!c||!s)return;
    validateConfig(c);
    if(txn||s.enabled&&s.pending&&s.reason==='RESULT_UNKNOWN_AUTO')return bootProfile();
    if(!validState(s)||s.pending)throw Error('RECONCILE_REQUIRED');
    // After a browser restart, wait one interval instead of firing at once.
    // After a browser restart look again within a minute (was a full interval).
    if(s.enabled){const next={...s,nextDue:Date.now()+60000,reason:'RESTART_DELAY'};await save(next);await schedule(c,next);}
  }catch(e){await stop(e.message);await notifyStop(e.message);}}).catch(()=>{});
})();});
// Human 2026-12-02: a 🔄 must not need a manual restart. After an update, a
// schedule that was running with nothing uncertain keeps running (next look in
// 1 minute). Anything uncertain, or a fresh install, still stops.
// Human 2026-12-03: an agent cannot click this page, so settings can also come
// from local-setup.json next to the extension (git-ignored, never published).
// It is read on 🔄 only, and each setup id is applied once. A profile is
// matched by its target project or its name; anything uncertain is skipped.
const SETUP_FIELDS=['prompt','alwaysText','figma','freshChat','maxEffort','asap','intervalMinutes','github','projectName','imageQueuePath'];
async function applyLocalSetup(){
  let setup;
  try{const r=await fetch(chrome.runtime.getURL('local-setup.json'),{cache:'no-store'});if(!r.ok)return;setup=await r.json();}catch{return;}
  if(!setup||typeof setup.id!=='string'||!Array.isArray(setup.profiles))return;
  const {localSetupApplied:done}=await chrome.storage.local.get('localSetupApplied');
  if(done?.id===setup.id)return;
  const results=[];
  for(const want of setup.profiles){
    const profiles=await listProfiles();
    const all=await chrome.storage.local.get(null);
    const hits=profiles.filter(p=>{const c=all[nsOf(p.id)+'config'];if(!c?.url)return false;
      if(want.match?.project&&projectPathOf(c.url)?.includes(want.match.project))return true;
      return !!want.match?.name&&p.name===want.match.name;});
    if(hits.length!==1){results.push({match:want.match,event:hits.length?'SETUP_AMBIGUOUS':'SETUP_NO_MATCH'});continue;}
    results.push(await withProfile(hits[0].id,async()=>{
      const c=await rawConfig(),{state:s}=await read();
      const patch=Object.fromEntries(Object.entries(want.set??{}).filter(([k])=>SETUP_FIELDS.includes(k)));
      const next={...c,...patch};
      try{validateConfig(next);}catch(e){return {profile:hits[0].id,event:'SETUP_INVALID',error:e.message};}
      if(s&&(!validState(s)||s.pending))return {profile:hits[0].id,event:'SETUP_RECONCILE_REQUIRED'};
      await S.set({config:next});
      if(want.start&&next.exclusiveOwnerConfirmed){
        F().halted=false;
        await setRecovery({...(await getRecovery()),episode:null,notified:{},transient:null,preSendFails:0,preSendReloaded:false,reopenedFor:null});
        // Resumed below like any running schedule after an update: sends within a minute.
        await save({...(s??initialState()),enabled:true,nextDue:Date.now(),reason:'SCHEDULED'});
      }
      if(want.start&&next.exclusiveOwnerConfirmed){const st=(await read()).state;await schedule(next,st,{soon:true});}
      await record({event:'LOCAL_SETUP_APPLIED',setup:setup.id,fields:Object.keys(patch),started:!!want.start});
      return {profile:hits[0].id,event:'LOCAL_SETUP_APPLIED',fields:Object.keys(patch)};
    }).catch(e=>({profile:hits[0].id,event:'SETUP_FAILED',error:e.message})));
  }
  // Something passing (an unsettled send) is retried on the next check; the id
  // is marked done only when every entry reached a final answer.
  const retry=results.some(r=>['SETUP_RECONCILE_REQUIRED','SETUP_FAILED'].includes(r.event));
  await chrome.storage.local.set({localSetupApplied:{id:retry?null:setup.id,shownId:setup.id,at:Date.now(),results}});
}
// Human 2026-12-03: no 🔄 by hand. An agent cannot open chrome://extensions,
// so the extension looks at its own folder every minute: new local settings are
// applied, and a newer version on disk reloads the extension. The reload waits
// for the send queue and never happens while a send or handover is unsettled.
const SELF_CHECK='figma-self-check';
// A handover left for a person because its post was "not found" is checked
// again once by each new build (the matching may have been fixed), read-only.
// An automatic re-read that gave up (RECONCILE_REQUIRED) is tried once more
// by a new build: a reader fix may now find the post. Read-only; never resends.
async function retryUnknownChecks(){
  for(const {id} of await listProfiles())await withProfile(id,async()=>{
    const {state:s,attemptDetails:d}=await read();
    const {autoReconcile:m}=await S.get('autoReconcile');
    if(!s?.pending||s.reason!=='RECONCILE_REQUIRED'||d?.attempt!==s.pending||d.recheckedBy===WORKER_BUILD)return;
    if(m?.attempt!==s.pending&&!String(d.kind??'').startsWith('IMAGE_'))return;
    await S.set({attemptDetails:{...d,recheckedBy:WORKER_BUILD}});
    await setRecovery({...(await getRecovery()),unknownVerify:null});
    await save({...s,enabled:true,reason:'RESULT_UNKNOWN_AUTO'});
    await chrome.alarms.create(A(ALARM),{when:Date.now()+5000});
  });
}
async function retryRolloverChecks(){
  for(const {id} of await listProfiles())await withProfile(id,async()=>{
    const {rollover:txn}=await read();
    if(!txn||txn.phase!=='RECONCILE'||!txn.newUrl||!['INITIAL_NOT_FOUND','UI_TIMEOUT'].includes(txn.cause)||txn.recheckedBy===WORKER_BUILD)return;
    await S.set({rollover:{...txn,phase:'VERIFY',verifyTries:0,recheckedBy:WORKER_BUILD}});
    await chrome.alarms.create(A(ROLLOVER_ALARM),{when:Date.now()+5000});
  });
}
// Observed 2026-12-07: rollover #93 stayed in WAIT_NEW_CHAT for hours with an
// unsent draft on the project page (the worker likely died mid-send), and it
// also blocked the self-reload. A send runs inside the single-writer queue, so
// a handover still in OPEN/WAIT when this check holds the queue is orphaned.
// After ROLLOVER_ORPHAN_AFTER the tab decides, read-only first:
//  - still the project page (no chat was opened): not posted. Our draft is
//    cleared, the tab closed, and an automatic handover resumes its schedule;
//  - a chat of this project: re-read it (VERIFY), never resent;
//  - anything else (tab gone, placeholder, elsewhere): a person decides.
const ROLLOVER_ORPHAN_AFTER=10*60000;
async function findOwnProjectTab(c,txn,project){
  const plainOf=u=>{try{const x=new URL(u);return x.origin+x.pathname;}catch{return null;}};
  const look=async t=>invoke({...c,prompt:txn.text,projectPath:txn.projectPath,imageTool:!!txn.imageJob},{id:t.id},'initial-draft-state').catch(()=>null);
  for(const t of await chrome.tabs.query({url:'https://chatgpt.com/*'})){
    if(plainOf(t.url)!==project)continue;
    await crumb({step:'LOOK',tab:t.id,status:t.status??null,discarded:!!t.discarded});
    let r=t.discarded||t.status!=='complete'?null:await look(t);
    await crumb({step:'LOOKED',tab:t.id,event:r?.event??null,ownText:r?.ownText??null,composer:r?.composer??null});
    // A restored tab may not be loaded yet; the draft survived the restart, so a reload keeps it.
    if(!r){await chrome.tabs.reload(t.id).catch(()=>{});await waitTabComplete(t.id).catch(()=>{});r=await look(t);
      await crumb({step:'RELOADED',tab:t.id,event:r?.event??null,ownText:r?.ownText??null,composer:r?.composer??null});}
    if(r?.ownText)return {...t,url:project};
  }
  return null;
}
// Breadcrumbs (no page text): where the last orphan check got to, so a stall
// can be read from storage. Observed 2026-12-07 14:49-14:57: nothing happened.
const crumb=step=>chrome.storage.local.set({orphanCheck:{at:Date.now(),build:WORKER_BUILD,profile:current,...step}}).catch(()=>{});
async function recoverOrphanedRollover(){
  await crumb({step:'START'});
  for(const {id} of await listProfiles())await withProfile(id,async()=>{
    const {rollover:txn,config:c,state:s}=await read();
    if(!txn||!['OPEN_NEW_CHAT','WAIT_NEW_CHAT'].includes(txn.phase)||Date.now()-(txn.startedAt??0)<ROLLOVER_ORPHAN_AFTER)return;
    await crumb({step:'ORPHAN',phase:txn.phase});
    const project='https://chatgpt.com'+txn.projectPath;
    let tab=txn.tabId!=null?await chrome.tabs.get(txn.tabId).catch(()=>null):null;
    // After a browser restart the tab comes back under a new id. A restored
    // project page whose composer still holds our own unsent text is ours.
    if(!tab&&txn.phase==='WAIT_NEW_CHAT')tab=await findOwnProjectTab(c,txn,project);
    await crumb({step:'TAB',found:!!tab,url:tab?String(tab.url).slice(0,120):null});
    let plain=null;try{const u=new URL(tab?.url??'');plain=u.origin+u.pathname;}catch{}
    if(txn.phase==='OPEN_NEW_CHAT'&&txn.tabId==null||tab&&plain===project){
      if(tab){
        // Observed 2026-12-07 15:00 (0.20.3): this clear never returned on the
        // restored background tab and held the queue. Load the tab first, give
        // the clear one minute, and close the tab either way (a draft left on
        // the project page is cleared by the next handover).
        if(tab.discarded||tab.status!=='complete'){await chrome.tabs.reload(tab.id).catch(()=>{});await waitTabComplete(tab.id).catch(()=>{});}
        let timer;
        const res=await Promise.race([invoke({...c,prompt:txn.text,projectPath:txn.projectPath,imageTool:!!txn.imageJob},{id:tab.id},'clear-initial-draft'),
          new Promise((_,no)=>{timer=setTimeout(()=>no(Error('ADAPTER_TIMEOUT')),60000);})]).catch(e=>({event:e.message})).finally(()=>clearTimeout(timer));
        await crumb({step:'CLEARED',event:res.event??null});
        await S.set({lastClearedDraft:{at:Date.now(),event:res.event,why:'ORPHANED_HANDOVER',own:!!res.ownDraft,length:res.backup?.length??0}});
        if(res.backup)await S.set({draftBackup:{at:Date.now(),why:'ORPHANED_HANDOVER',text:res.backup}});
        await closeTab(tab.id);
      }
      const {text:_t,...summary}=txn;
      await S.set({lastRollover:{...summary,abandonedAt:Date.now(),how:'AUTO_ORPHAN_NOT_POSTED'}});
      await S.remove('rollover');
      await chrome.alarms.clear(A(ROLLOVER_ALARM));
      const resume=txn.continueAfter&&['ATTEMPTING','INSTALLED_OR_UPDATED'].includes(s?.reason);
      const next={...s,pending:null,enabled:!!resume,reason:resume?'ROLLOVER_ORPHAN_RESUMED':'ROLLOVER_ABANDONED',nextDue:Date.now()+SOON,lastOutputAt:Date.now()};
      await save(next);
      if(resume){F().halted=false;await schedule(c,next,{soon:true});}
      await record({event:'ROLLOVER_ORPHAN_ABANDONED',number:txn.number,resumed:!!resume});
      return;
    }
    if(tab&&projectPathOf(plain)===txn.projectPath&&chatIdOf(plain)&&chatIdOf(plain)!==chatIdOf(txn.fromUrl)){
      await S.set({rollover:{...txn,tabId:tab.id,phase:'VERIFY',newUrl:plain,verifyTries:0,cause:'ORPHANED'}});
      await chrome.alarms.create(A(ROLLOVER_ALARM),{when:Date.now()+5000});
      return;
    }
    await toHuman(txn,tab?'USER_OR_NAVIGATION':'ROLLOVER_TAB_UNAVAILABLE');
  });
}
// Observed 2026-12-07 14:30-14:44 (0.20.1 after a Chrome restart): nothing was
// written for 14 minutes; the single-writer queue most likely waited on a page
// that never answered. The reload check now runs first, and if the queue does
// not settle within RELOAD_QUEUE_WAIT the same stored-state gate is applied
// outside it (every send persists its intent before touching the page).
const RELOAD_QUEUE_WAIT=2*60000;
async function reloadIfNewer(){
  let disk;
  try{disk=(await (await fetch(chrome.runtime.getURL('manifest.json'),{cache:'no-store'})).json()).version;}catch{return;}
  const running=chrome.runtime.getManifest?.().version;
  if(!disk||!running||disk===running)return;
  // Only a send or handover in flight blocks the reload. One waiting for a
  // person (or for a read-only re-check) is fully stored and survives it; so
  // is a handover left in OPEN/WAIT longer than ROLLOVER_ORPHAN_AFTER.
  const free=async()=>{
    const all=await chrome.storage.local.get(null);
    for(const {id} of await listProfiles()){const n=nsOf(id),st=all[n+'state'],tx=all[n+'rollover'];
      if(tx?['OPEN_NEW_CHAT','WAIT_NEW_CHAT'].includes(tx.phase)&&Date.now()-(tx.startedAt??0)<ROLLOVER_ORPHAN_AFTER:st?.pending)return false;}
    return true;
  };
  const go=async()=>{await chrome.storage.local.set({lastSelfReload:{at:Date.now(),from:running,to:disk}});chrome.runtime.reload();};
  let timer;
  const stuck=await Promise.race([serial(async()=>{if(await free())await go();}).then(()=>false,()=>false),new Promise(r=>{timer=setTimeout(()=>r(true),RELOAD_QUEUE_WAIT);})]);
  clearTimeout(timer);
  if(stuck&&await free())await go();
}
async function selfCheck(){
  await reloadIfNewer().catch(()=>{});
  await recoverOrphanedRollover().catch(e=>crumb({step:'ERROR',error:String(e?.message??e).slice(0,200)}));
  await retryRolloverChecks().catch(()=>{});
  await retryUnknownChecks().catch(()=>{});
  await applyLocalSetup().catch(()=>{});
}
// Observed 2026-12-03: re-creating the alarm at every worker start pushed it
// back each time, so it never fired. Create it only when missing, and also
// check once at every worker start (the worker wakes for tab events often).
chrome.alarms.get(SELF_CHECK).then(x=>{if(!x)chrome.alarms.create(SELF_CHECK,{periodInMinutes:1});}).catch(()=>{});
setTimeout(()=>selfCheck().catch(()=>{}),3000);
chrome.runtime.onInstalled.addListener(details=>{(async()=>{if(details?.reason==='update'){await retryRolloverChecks().catch(()=>{});await applyLocalSetup().catch(()=>{});}for(const {id} of await listProfiles())withProfile(id,async()=>{
  const {config:c,state:s,rollover:txn}=await read();
  if(details?.reason==='update'&&c&&s?.enabled&&s.pending&&s.reason==='RESULT_UNKNOWN_AUTO'&&!txn){F().halted=false;return bootProfile();}
  if(details?.reason==='update'&&c&&s?.enabled&&!s.pending&&!txn&&validState(s)){
    F().halted=false;
    const next={...s,nextDue:Math.min(s.nextDue??Infinity,Date.now()+60000),reason:'RESUMED_AFTER_UPDATE'};
    await save(next);await schedule(c,next);await record({event:'RESUMED_AFTER_UPDATE'});return;
  }
  await stop('INSTALLED_OR_UPDATED');
}).catch(()=>{});})();});
// A service-worker restart may happen without a browser startup event.
// The failure path stays inside the queue so it cannot race a status read.
// The toolbar icon is set from stored states at every worker start, so a
// browser restart never shows "off" while a schedule is running.
const booted=(async()=>{for(const {id} of await listProfiles())await withProfile(id,async()=>{try{await bootProfile();}catch(e){await stop(e.message);}}).catch(()=>{});await updateToolbar().catch(()=>{});})();

// Clicking a notice opens the dashboard in a tab.
globalThis.chrome?.notifications?.onClicked?.addListener(id=>{if(String(id).startsWith('figma-')){chrome.tabs.create({url:chrome.runtime.getURL('popup.html')}).catch(()=>{});chrome.notifications.clear(id).catch?.(()=>{});}});
