import {CONNECTOR,PROMPT_MAX,DEFAULT_INITIAL_PROMPT,validateConfig,projectPathOf,normalizeChatUrl,cleanPrompt,composeMessage,buildInitialText,detectGithub} from './policy.mjs';
import {describe,report,time,todo,observedLabel,triggerLabel} from './presentation.mjs';
const el=id=>document.getElementById(id);
// Human 2026-12-04: a dashboard opened from the toolbar (a fresh tab, nothing
// chosen in it yet) shows the 案件 at the top of the list as sorted on screen.
let pickTop=!sessionStorage.getItem('profile');
let profile=sessionStorage.getItem('profile')||'default';
const send=msg=>chrome.runtime.sendMessage({...msg,profile});
let data={},busy=false,formReady=false;
const UI_BUILD='0.20.5';
const draft=()=>{
 const repo=el('gh-repo').value.trim(),pr=el('gh-pr').value.trim(),user=el('slack-user').value.trim();
 return {version:1,url:normalizeChatUrl(el('url').value),connector:CONNECTOR,alwaysText:cleanPrompt(el('always-text').value),prompt:cleanPrompt(el('prompt').value),intervalMinutes:Number(el('interval').value),owner:'this-mac',exclusiveOwnerConfirmed:el('owner').checked,
  projectName:el('project-name').value.trim(),
  ...(el('image-queue').checked?{imageQueuePath:el('image-queue-path').value.trim()}:{}),
  github:repo?{repo,branch:el('gh-branch').value.trim()||'so',stopOnPr:pr?Number(pr):null}:null,
  asap:el('asap').checked,figma:!el('image-queue').checked&&el('use-figma').checked,freshChat:el('image-queue').checked||el('fresh-chat').checked,maxEffort:el('max-effort').checked,followNewChat:el('follow-new').checked,recovery:{stopDeadStream:el('stop-dead').checked},
  rollover:{auto:el('rollover-auto').checked,closeOldTab:el('rollover-close').checked,initialPrompt:cleanPrompt(el('initial-prompt').value)},
  slack:user||el('slack-enabled').checked?{enabled:el('slack-enabled').checked,userId:user,summaryTime:el('summary-time').value||null}:null};
};
const SETTINGS_IDS=['image-queue','image-queue-path','fresh-chat','max-effort','use-figma','always-text','follow-new','asap','stop-dead','rollover-auto','rollover-close','initial-prompt','url','interval','owner','prompt','project-name','slack-enabled','slack-user','slack-token','summary-time','gh-repo','gh-branch','gh-pr'];
function controls(){
 const pending=!!data.state?.pending,enabled=!!data.state?.enabled,owner=el('owner').checked;
 const stale=data.workerBuild!==UI_BUILD;
 el('once').disabled=busy||pending||enabled||!owner||stale;
 el('start').disabled=busy||pending||enabled||!owner||stale;
 // Say why the main button cannot be pressed, right next to it.
 const d=draft(),missing=[!d.url&&'送信先チャットのURL',!composeMessage(d).trim()&&'毎回つける文か本文',!owner&&'「並行実装なし」のチェック'].filter(Boolean);
 el('start-hint').textContent=enabled?'定期送信中です。設定を変えるときは先に「停止」。':pending?'未確定の送信があります。「概要」で確認してください。':stale?'拡張の再読み込みが必要です（chrome://extensions で🔄）。':missing.length?`開始するには「送信」で ${missing.join('・')} を入れてください。`:'';
 el('start-hint').hidden=!el('start-hint').textContent;
 // What the next chat will receive: the standard text when the field is empty,
 // then the Git snapshot, the previous chat URL and the usual message.
 try{const n=Math.max(data.chatCounter??0,(data.rolloverHistory?.length??0)+1)+1;
  el('initial-preview').textContent=d.url&&composeMessage(d).trim()?buildInitialText({number:n,config:{...d,prompt:composeMessage(d)},evidence:data.evidence,fromUrl:d.url}):'送信先と本文を入れると、ここに見本が出ます。';}
 catch{el('initial-preview').textContent='';}
 for(const id of ['save','probe'])el(id).disabled=busy||pending||enabled||stale;
 for(const id of SETTINGS_IDS)el(id).disabled=busy||pending||enabled;
 if(el('image-queue').checked)for(const id of ['use-figma','fresh-chat'])el(id).disabled=true;
 el('use-open-chat').disabled=busy||pending||enabled;
 for(const id of ['slack-test','slack-summary'])el(id).disabled=busy||stale||!data.config?.slack?.userId||!data.hasSlackToken;
 const ro=data.rollover,project=(()=>{try{return !!projectPathOf(el('url').value.trim());}catch{return false;}})();
 el('rollover').disabled=busy||pending||enabled||!owner||stale||!project||!!ro;
 el('rollover-help').textContent=ro?'進行中の引継ぎがあります。下で確認してください。':!project?'送信先がプロジェクト内のチャットではないため使えません。':enabled?'先に定期送信を停止してください。':!owner?'並行実装がないことの確認が必要です。':'押すと定期送信はオフのまま引き継ぎます。';
 el('rollover-active').hidden=!ro;
 if(ro)el('rollover-state').textContent=`#${ro.number} ${triggerLabel(ro.trigger)} / 段階: ${ro.phase}${ro.cause?' / '+ro.cause:''}\n拡張による確認: ${ro.verifyTries}回\n前: ${ro.fromUrl}\n移行先: ${ro.newUrl??'未確定'}`;
 el('rollover-verify').disabled=busy||stale||!ro||!el('rollover-url').value.trim();
 el('rollover-abandon').disabled=busy||stale||!ro||!el('rollover-none').checked;
 el('slack-token-state').textContent=data.hasSlackToken?'Tokenは保存済みです。変える場合だけ入力してください。':'Tokenは未保存です。';
 el('refresh').disabled=busy;
 el('recovery').hidden=!pending;
 el('resolve').disabled=busy||!pending||enabled||stale||!el('not-posted').checked||el('posted').checked;
 el('resolve-posted').disabled=busy||!pending||enabled||stale||!el('posted').checked||el('not-posted').checked;
 for(const b of document.querySelectorAll('.preset')){b.disabled=busy||pending||enabled;b.setAttribute('aria-pressed',String(Number(b.dataset.minutes)===Number(el('interval').value)));}
 el('prompt-count').textContent=`送る文の合計 ${composeMessage(draft()).length.toLocaleString('ja-JP')} / ${PROMPT_MAX.toLocaleString('ja-JP')}字（Figmaは別に毎回付きます）`;
 el('send-help').textContent=stale?'拡張の内部処理が旧版です。Chromeの拡張機能管理で本拡張の再読み込みを押し、その後この画面を再読み込みしてください。':pending?'前回の送信結果が未確定です。再送しないでください。':enabled?'設定変更や単発送信の前に定期送信を停止してください。':!owner?'送信には上の確認が必要です。チェック後は送信ボタンが使えます。':'送信ボタンは、画面の設定を保存してから実行します。';
 el('unsaved').textContent=(['url','prompt','intervalMinutes','exclusiveOwnerConfirmed','projectName','imageQueuePath'].some(k=>draft()[k]!==(data.config?.[k]??(k==='projectName'?'':undefined)))||JSON.stringify(draft().github)!==JSON.stringify(data.config?.github??null)||JSON.stringify(draft().slack)!==JSON.stringify(data.config?.slack??null)||draft().asap!==!!data.config?.asap||draft().figma!==(data.config?.figma!==false)||draft().freshChat!==!!data.config?.freshChat||draft().maxEffort!==!!data.config?.maxEffort||draft().recovery.stopDeadStream!==(data.config?.recovery?.stopDeadStream!==false)||draft().alwaysText!==cleanPrompt(data.config?.alwaysText??'')||JSON.stringify(draft().rollover)!==JSON.stringify(data.config?.rollover?{...data.config.rollover,initialPrompt:(data.config.rollover.initialPrompt??'').trim()===DEFAULT_INITIAL_PROMPT?'':data.config.rollover.initialPrompt}:{auto:true,closeOldTab:true,initialPrompt:''})||!!el('slack-token').value)?'変更は未保存です。「保存して送信」なら、この内容を保存して実行します。':'';
}
function render(){
 const v=describe(data);
 el('headline').textContent=v.title;el('guidance').textContent=v.help;el('outcome').dataset.tone=v.tone;
 const state=data.state?.pending&&data.state?.reason!=='RESULT_UNKNOWN_AUTO'||v.slack||todo(data).some(i=>i.level==='required')?'attention':data.state?.enabled?'on':'off';
 el('schedule').dataset.state=state;
 el('schedule-text').textContent=state==='attention'?`対応が必要（${v.schedule}）`:v.schedule;
 el('schedule-icon').setAttribute('href',state==='attention'?'#i-alert':state==='on'?'#i-play':'#i-pause');
 if(v.slack){el('headline').textContent=v.slack.title+' / '+v.title;el('guidance').textContent=v.slack.help+' '+v.help;el('outcome').dataset.tone='warning';}
 // A state that needs a person is never shown in the neutral tone.
 if(state==='attention'&&el('outcome').dataset.tone==='neutral')el('outcome').dataset.tone='warning';
 const tone=el('outcome').dataset.tone;
 el('hero-icon').setAttribute('href',tone==='warning'?'#i-alert':tone==='success'||tone==='ready'?'#i-check':data.state?.enabled?'#i-play':'#i-info');
 el('sent').textContent=v.sent+'件';el('skipped').textContent=v.skipped+'件';
 el('next').textContent=v.next;el('cooldown').textContent=v.cooldown;
 renderKpis();
 const last=v.lastSent;
 el('last-sent').textContent=last?`${time(last.confirmedAt)}${last.receipt==='HUMAN_CONFIRMED_POSTED'?'（再確認した時刻）':''}\n送信先: ${last.url}\nFigma +「${String(last.prompt??'').slice(0,160)}${String(last.prompt??'').length>160?'…':''}」`:'拡張からの送信確認記録はありません。更新前の投稿はここには復元されません。';
 if(v.unknown)el('last-sent').textContent+='\n⚠ 結果未確定の試行があります。';
 el('build').textContent=`画面 ${UI_BUILD} / 内部処理 ${data.workerBuild??'未確認'}`;
 el('report').value=report(data);el('technical').textContent=JSON.stringify(data,null,2);renderTodo();renderTimeline();controls();
}
function renderKpis(){
 const c=data.config??{},ev=data.evidence,z=data.zeroOutput,sl=data.lastSlack;
{const [t,tone]=observedLabel(data.lastObserved);el('kpi-observed').textContent=t;el('kpi-observed-icon').className='kpi-icon '+tone;}
 el('kpi-chat').textContent='#'+Math.max(data.chatCounter??0,(data.rolloverHistory?.length??0)+1);
 el('kpi-git').textContent=!c.github?'未設定':ev?.sha?`${ev.sha.slice(0,7)} ${ev.changed?'変更あり':'変化なし'}${z?.count?`・変化なし投稿${z.count}件`:''}`:'未取得';
 const slackOk=sl?.status==='ACCEPTED';
 el('kpi-slack').textContent=!c.slack?.enabled?'オフ':!sl?'まだ送っていません':slackOk?`受付済み ${time(sl.at).replace(' JST','')}`:`届いていません（${sl.status}）`;
 el('kpi-slack-icon').className='kpi-icon '+(!c.slack?.enabled?'muted':!sl||slackOk?'ok':'bad');
}
// Recent events from what the worker already records; newest first.
function renderTimeline(){
 const ev=[];
 const add=(at,icon,tone,text)=>{if(Number.isSafeInteger(at))ev.push({at,icon,tone,text});};
 if(data.lastSent)add(data.lastSent.confirmedAt,'#i-check','ok',data.lastSent.kind==='ROLLOVER'?'新チャットへの初回投稿を確認':'投稿を確認');
 for(const h of data.rolloverHistory??[])add(h.at,'#i-swap','accent',`#${h.number} へ引継ぎ（${triggerLabel(h.trigger)}）`);
 for(const x of (data.recovery?.skipLog??[]).slice(0,12))add(x.at,x.cause==='BUSY'?'#i-skip':'#i-alert',x.cause==='BUSY'?'':'warn',`見送り: ${x.cause}${x.alertText?`「${x.alertText.slice(0,40)}」`:''}`);
 if(data.lastSlack)add(data.lastSlack.at,'#i-bell',data.lastSlack.status==='ACCEPTED'?'ok':'bad',`Slack ${data.lastSlack.kind??''}: ${data.lastSlack.status}`);
 if(data.lastClearedDraft)add(data.lastClearedDraft.at,'#i-alert','warn',`入力欄の下書きを消去（${data.lastClearedDraft.why??'自分の入れかけ'}）`);
 if(data.lastFailure)add(data.lastFailure.at,'#i-alert','bad',`停止・失敗: ${data.lastFailure.reason??data.lastFailure.event}`);
 if(data.evidence?.observedAt)add(data.evidence.observedAt,'#i-git','',`Git ${data.evidence.sha?.slice(0,7)} を確認${data.evidence.changed?'（変更あり）':''}`);
 ev.sort((a,b)=>b.at-a.at);
 const items=ev.slice(0,12).map(e=>{
  const li=document.createElement('li');
  const ic=document.createElement('span');ic.className='t-icon '+e.tone;
  ic.innerHTML=`<svg class="ico"><use href="${e.icon}"/></svg>`;
  const body=document.createElement('div');body.className='t-body';
  const t=document.createElement('time');t.textContent=time(e.at);
  body.append(t,document.createTextNode(e.text));
  li.append(ic,body);return li;
 });
 el('timeline').replaceChildren(...(items.length?items:[Object.assign(document.createElement('li'),{innerHTML:'<span></span><span class="empty">まだ記録はありません。</span>'})]));
}
async function refresh(){
 const result=await send({action:'status'});
 if(!result||result.event)throw Error('内部処理を確認できません。拡張を再読み込みしてください。');
 const before=data?.config?.url,beforeGh=JSON.stringify(data?.config?.github??null);
 data={...result,uiBuild:UI_BUILD,versionMismatch:result.workerBuild!==UI_BUILD,extra:await gatherExtra(result.config)};
 // The extension moved to a new chat (handover or follow): if the field still
 // shows the old target, show the new one so saving cannot move it back.
 if(formReady&&before&&data.config?.url&&before!==data.config.url&&normalizeChatUrl(el('url').value)===before)el('url').value=data.config.url;
 // GitHub watching set by the one-click button (or elsewhere) while the page
 // is open: show it in the fields unless the person is editing them.
 const gh=data.config?.github;
 if(formReady&&gh&&JSON.stringify(gh)!==beforeGh&&document.activeElement?.id!=='gh-repo'&&document.activeElement?.id!=='gh-branch'){el('gh-repo').value=gh.repo;el('gh-branch').value=gh.branch;el('gh-pr').value=gh.stopOnPr??'';}
 render();
 chrome.runtime.sendMessage({action:'profiles',profile:'default'}).then(r=>{if(r?.profiles)renderProfiles(r.profiles);}).catch(()=>{});
}
// What the page itself can see, for the shared diagnosis: site permissions,
// how many tabs show the target chat, and whether the form as typed is valid.
async function gatherExtra(config){
 const x={chrome:(navigator.userAgent.match(/Chrome\/([\d.]+)/)||[])[1]??null};
 try{
  x.perms={};
  for(const [k,o] of [['chatgpt','https://chatgpt.com/*'],['slack','https://slack.com/*'],['github','https://api.github.com/*']])x.perms[k]=await chrome.permissions.contains({origins:[o]});
 }catch{delete x.perms;}
 try{
  if(config?.url&&x.perms?.chatgpt&&chrome.tabs?.query){
   const plain=u=>{try{const v=new URL(u);return v.origin+v.pathname;}catch{return '';}};
   x.targetTabs=(await chrome.tabs.query({url:'https://chatgpt.com/*'})).filter(t=>plain(t.url)===config.url).length;
  }
 }catch{}
 // Only judge the form once it has been filled from storage.
 if(formReady){const d=draft();x.draftUrl=d.url;try{validateConfig(d);x.draft={ok:true};}catch(e){x.draft={ok:false,code:String(e.message)};}}
 return x;
}
function showError(error){data={...data,lastResult:{event:'UI_ERROR',message:error.message}};render();}
// --- Auto-save -------------------------------------------------------------
// Every edit is kept: a complete, valid form is saved as the profile's
// settings right away; an incomplete one is kept as a draft so nothing typed
// is lost. Nothing is saved while a schedule runs or a send is unresolved.
const DRAFT_KEY=()=>`formDraft:${profile}`;
const snapshot=()=>Object.fromEntries(SETTINGS_IDS.filter(id=>id!=='slack-token').map(id=>[id,el(id).type==='checkbox'?el(id).checked:el(id).value]));
function applyDraft(fields){for(const [id,v] of Object.entries(fields??{})){if(!el(id))continue;if(el(id).type==='checkbox')el(id).checked=!!v;else el(id).value=v;}}
let autoTimer=null;
function scheduleAutosave(){clearTimeout(autoTimer);autoTimer=setTimeout(()=>autosave().catch(()=>{}),700);}
async function autosave(){
 if(busy||data.state?.enabled||data.state?.pending||data.rollover||data.workerBuild!==UI_BUILD)return;
 let config;
 try{config=validateConfig(draft());}
 catch{await chrome.storage?.local?.set({[DRAFT_KEY()]:{at:Date.now(),fields:snapshot()}});el('autosave').textContent='入力途中の内容を保存しました（そろえば設定として保存します）';return;}
 const token=el('slack-token').value.trim();
 if(token&&(await send({action:'set-slack-token',token}))?.event==='SLACK_TOKEN_SAVED')el('slack-token').value='';
 const r=await send({action:'configure',config});
 if(r?.event==='CONFIGURED'){await chrome.storage?.local?.remove(DRAFT_KEY());el('autosave').textContent=`設定を自動保存しました（${new Date().toLocaleTimeString('ja-JP')}）`;}
 else el('autosave').textContent='自動保存できませんでした。「設定だけ保存」を押してください。';
}
async function restoreDraft(){
 const d=(await chrome.storage?.local?.get(DRAFT_KEY()))?.[DRAFT_KEY()];
 if(d?.fields){
  // Observed 2026-12-03: a draft saved before a handover brought back the old
  // chat URL. The target the extension moved to wins over an older draft.
  const moved=(data.lastRollover?.completedAt??0)>(d.at??0)||(data.rolloverHistory??[]).some(h=>h.at>(d.at??0));
  if(moved&&d.fields.url!==undefined)d.fields={...d.fields,url:data.config?.url??''};
  applyDraft(d.fields);el('autosave').textContent='前回の入力途中の内容を戻しました';controls();
 }
}
// Say exactly which field is wrong, take the person there and mark it.
function invalidField(e){
 const d=draft(),code=String(e?.message??'');
 const where={TARGET_INVALID:['send','url'],'Invalid URL':['send','url'],PROMPT_INVALID:['send','always-text'],INTERVAL_INVALID:['send','interval'],OWNER_INVALID:['send','owner'],
  PROJECT_NAME_INVALID:['notify','project-name'],GITHUB_INVALID:['notify','gh-repo'],IMAGE_QUEUE_INVALID:[d.github?'send':'notify',d.github?'image-queue-path':'gh-repo'],SLACK_INVALID:['notify','slack-user'],ROLLOVER_INVALID:['rollover','initial-prompt']};
 const key=/Invalid URL/.test(code)||!d.url?'Invalid URL':code;
 const [tab,id]=where[key]??['send','url'];
 const shown=d.url?`「${d.url.slice(0,80)}${d.url.length>80?'…':''}」`:'（空）';
 const msg={
  'Invalid URL':`送信先チャットのURLが読み取れません。いま入っている値: ${shown}。ChatGPTで送信先のチャットを開き、アドレスバーのURLをそのまま貼ってください（https://chatgpt.com/g/…/c/… の形）。`,
  TARGET_INVALID:`送信先チャットのURLがチャットのページではありません。いま入っている値: ${shown}。https://chatgpt.com/g/…/c/… または https://chatgpt.com/c/… の形にしてください。`,
  PROMPT_INVALID:composeMessage(d).trim()?'毎回つける文と本文の合計が2万字を超えています。':'送る文がありません。「送信」の「毎回つける文」か「本文」に入れてください。',
  INTERVAL_INVALID:`送信間隔は10〜60分です（いま: ${el('interval').value||'空'}）。「10分」などのボタンを押してください。`,
  OWNER_INVALID:'設定の形式が古いため保存できません。画面を再読み込みしてください。',
  PROJECT_NAME_INVALID:'案件名は40文字以内にしてください。',
  GITHUB_INVALID:'GitHubのリポジトリは owner/name、ブランチ名、PR番号（任意）を確認してください。',
  IMAGE_QUEUE_INVALID:d.github?'作業表のパスは、リポジトリ内の .json ファイル（例: docs/agent-work/dot-asset-pilot-jobs.json）にしてください。':'画像制作キューには、作業表のあるGitHubリポジトリとブランチが要ります。「通知・GitHub」で入れてください。',
  SLACK_INVALID:'SlackのユーザーID（Uで始まる）と、まとめの時刻（HH:MM）を確認してください。',
  ROLLOVER_INVALID:'初回だけ追加する引継ぎ文が長すぎます（2万字まで）。'}[key]??`設定を確認してください（${code}）。`;
 showTab(tab);
 for(const x of document.querySelectorAll('[aria-invalid="true"]'))x.removeAttribute('aria-invalid');
 el(id).setAttribute('aria-invalid','true');el(id).focus();
 el(id).addEventListener('input',()=>el(id).removeAttribute('aria-invalid'),{once:true});
 return Error(msg);
}
async function saveDraft(){
 let config;
 try{config=validateConfig(draft());}catch(e){throw invalidField(e);}
 const origins=['https://chatgpt.com/*',...(config.slack?.enabled?['https://slack.com/*']:[]),...(config.github?['https://api.github.com/*']:[])];
 if(!await chrome.permissions.contains({origins})&&!await chrome.permissions.request({origins}))throw Error('必要なサイト権限（'+origins.map(o=>new URL(o.replace('*','')).host).join(' / ')+'）が許可されていません。');
 const token=el('slack-token').value.trim();
 if(token){const t=await send({action:'set-slack-token',token});if(t?.event!=='SLACK_TOKEN_SAVED')throw Error('Slack Bot Tokenの形式が違います（xoxb- で始まる値）。');el('slack-token').value='';}
 el('url').value=config.url;
 const result=await send({action:'configure',config});
 if(result?.event!=='CONFIGURED')throw Error(describe({state:data.state,lastResult:result}).help);
 await chrome.storage?.local?.remove(DRAFT_KEY());
}
el('initial-prompt').value='';
// Human 2026-12-04: Figma work and image production are separate modes. With
// the image queue on, Figma is off and every post opens a new chat.
function syncPromptTag(){
 const q=el('image-queue').checked,f=el('use-figma').checked;
 el('prompt-tag').hidden=!q&&!f;el('prompt-tag').textContent=q?'Create image':'Figma';
 el('prompt-tag-rest').textContent=q?'＋ 作業表の短い仕様（下の本文は使いません）':f?'＋ 下の本文':'下の本文だけ';
}
function syncImageQueue(){
 const on=el('image-queue').checked;
 el('image-queue-row').hidden=!on;
 for(const id of ['use-figma','fresh-chat']){el(id).disabled=on;}
 if(on){el('use-figma').checked=false;el('fresh-chat').checked=true;if(!el('image-queue-path').value.trim())el('image-queue-path').value='docs/agent-work/dot-asset-pilot-jobs.json';}
}
el('image-queue').addEventListener('change',()=>{syncImageQueue();syncPromptTag();});
el('use-figma').addEventListener('change',syncPromptTag);
function fillForm(){
 const c=data.config;
 el('url').value=c?.url??'';el('interval').value=c?.intervalMinutes??10;el('always-text').value=c?.alwaysText??'';el('prompt').value=c?.prompt??'';el('project-name').value=c?.projectName??'';
 el('slack-enabled').checked=!!c?.slack?.enabled;el('slack-user').value=c?.slack?.userId??'';el('summary-time').value=c?.slack?.summaryTime??'';
 el('gh-repo').value=c?.github?.repo??'';el('gh-branch').value=c?.github?.branch??'';el('gh-pr').value=c?.github?.stopOnPr??'';
 el('rollover-auto').checked=c?.rollover?!!c.rollover.auto:true;el('asap').checked=c?!!c.asap:true;el('use-figma').checked=c?.figma!==false;el('fresh-chat').checked=!!c?.freshChat;el('max-effort').checked=!!c?.maxEffort;el('follow-new').checked=c?.followNewChat!==false;el('stop-dead').checked=c?.recovery?.stopDeadStream!==false;
 el('image-queue').checked=!!c?.imageQueuePath;el('image-queue-path').value=c?.imageQueuePath??'';syncImageQueue();syncPromptTag();
 el('rollover-close').checked=c?.rollover?.closeOldTab!==false;{const ip=c?.rollover?.initialPrompt??'';el('initial-prompt').value=ip.trim()===DEFAULT_INITIAL_PROMPT?'':ip;}el('owner').checked=!!c?.exclusiveOwnerConfirmed;
 if(!data.state?.enabled)fillGithubFromText();
}
// Every 案件 at a glance (Human 2026-12-03): a coloured dot, the state and the
// last send. Pressing one switches to it.
// Order of the 案件 list (Human 2026-12-03): running first, newest, oldest,
// or a custom order. A UI preference only, kept in this browser.
let profileView=[];
const RANK={attention:0,on:1,off:2};
function sortProfiles(list){
 const mode=localStorage.getItem('profileSort')||'active';
 const made=list.map((p,i)=>({p,i})); // the worker lists 案件 in creation order
 if(mode==='newest')made.sort((a,b)=>b.i-a.i);
 else if(mode==='custom'){const order=JSON.parse(localStorage.getItem('profileOrder')||'[]');const pos=id=>{const k=order.indexOf(id);return k<0?order.length+list.findIndex(x=>x.id===id):k;};made.sort((a,b)=>pos(a.p.id)-pos(b.p.id));}
 else if(mode==='active')made.sort((a,b)=>(RANK[a.p.status]??3)-(RANK[b.p.status]??3)||(b.p.lastSentAt??0)-(a.p.lastSentAt??0)||a.i-b.i);
 return made.map(x=>x.p);
}
function moveProfile(id,delta){
 const ids=sortProfiles(profileView).map(p=>p.id),i=ids.indexOf(id),j=i+delta;
 if(i<0||j<0||j>=ids.length)return;
 [ids[i],ids[j]]=[ids[j],ids[i]];localStorage.setItem('profileOrder',JSON.stringify(ids));renderProfiles(profileView);
}
function renderProfiles(list){
 profileView=list;
 const hm=t=>t?new Date(t).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'}):null;
 const custom=(localStorage.getItem('profileSort')||'active')==='custom';
 const sorted=sortProfiles(list);
 el('profile-list').replaceChildren(...sorted.map((p,k)=>{
  const li=document.createElement('li'),b=document.createElement('button');b.type='button';
  if(p.id===profile)b.setAttribute('aria-current','true');
  const dot=document.createElement('span');dot.className='dot';dot.dataset.state=p.status??'off';
  const name=document.createElement('span');name.className='name';name.textContent=p.name;
  const sub=document.createElement('span');sub.className='sub';
  const state=!p.configured?'未設定':p.status==='attention'?'対応が必要':p.enabled?'定期送信中':'停止中';
  sub.textContent=[state,p.lastSentAt?`最終送信 ${hm(p.lastSentAt)}`:null,p.enabled&&p.nextDue?`次 ${hm(p.nextDue)}`:null].filter(Boolean).join('・');
  b.append(dot,name,sub);b.title=`${p.name}：${sub.textContent}`;
  b.onclick=()=>{if(p.id===profile)return;el('profile').value=p.id;el('profile').onchange();};
  li.append(b);
  if(custom)for(const [d,label,txt] of [[-1,'上へ','▲'],[1,'下へ','▼']]){const m=document.createElement('button');m.type='button';m.className='move';m.textContent=txt;m.setAttribute('aria-label',`${p.name}を${label}`);m.disabled=d<0?k===0:k===sorted.length-1;m.onclick=()=>moveProfile(p.id,d);li.append(m);}
  return li;
 }));
}
el('profile-sort').value=localStorage.getItem('profileSort')||'active';
el('profile-sort').onchange=()=>{localStorage.setItem('profileSort',el('profile-sort').value);
 // Start a custom order from what is on screen now.
 if(el('profile-sort').value==='custom'&&!localStorage.getItem('profileOrder'))localStorage.setItem('profileOrder',JSON.stringify(profileView.map(p=>p.id)));
 renderProfiles(profileView);};
async function loadProfiles(){
 const r=await chrome.runtime.sendMessage({action:'profiles',profile:'default'});
 const list=r?.profiles??[{id:'default',name:'案件1'}];
 if(pickTop){pickTop=false;const top=sortProfiles(list)[0];if(top){profile=top.id;sessionStorage.setItem('profile',profile);}}
 if(!list.some(p=>p.id===profile))profile='default';
 el('profile').replaceChildren(...list.map(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;o.selected=p.id===profile;return o;}));
 renderProfiles(list);
 el('remove-profile').disabled=profile==='default';
}
el('profile').onchange=async()=>{profile=el('profile').value;sessionStorage.setItem('profile',profile);try{await loadProfiles();await refresh();fillForm();await restoreDraft();controls();}catch(e){showError(e);}};
el('add-profile').onclick=async()=>{const name=el('new-profile').value.trim();if(!name){el('new-profile').focus();return;}el('new-profile').value='';const r=await chrome.runtime.sendMessage({action:'add-profile',profile:'default',name});if(r?.id){profile=r.id;sessionStorage.setItem('profile',profile);}await loadProfiles();await refresh();fillForm();controls();};
el('remove-profile').onclick=async()=>{if(profile==='default')return;const r=await send({action:'remove-profile'});if(r?.event!=='PROFILE_REMOVED'){showError(Error(r?.event==='PROFILE_BUSY'?'定期送信中・未確定の送信・引継ぎ中の案件は削除できません。先に停止して片付けてください。':'削除できませんでした。'));return;}profile='default';sessionStorage.setItem('profile',profile);await loadProfiles();await refresh();fillForm();controls();};
// --- Layout (R6): tabs, theme, "いま必要なこと" ---------------------------------
const TABS=['status','send','rollover','notify','help'];
const TITLES={status:'概要',send:'送信',rollover:'引継ぎ',notify:'通知・GitHub',help:'使い方'};
function showTab(name){
 el('page-title').textContent=TITLES[name];
 for(const t of TABS){const on=t===name;el('tab-'+t).setAttribute('aria-selected',String(on));el('tab-'+t).tabIndex=on?0:-1;el('panel-'+t).hidden=!on;}
 sessionStorage.setItem('tab',name);
}
for(const t of TABS)el('tab-'+t).onclick=()=>showTab(t);
el('tab-status').parentElement.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 const i=TABS.findIndex(t=>el('tab-'+t).getAttribute('aria-selected')==='true');
 const next=TABS[(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:TABS.length-1))%TABS.length];showTab(next);el('tab-'+next).focus();e.preventDefault();
});
showTab(TABS.includes(sessionStorage.getItem('tab'))?sessionStorage.getItem('tab'):'status');
function applyTheme(v){if(v==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.dataset.theme=v;}
el('theme').value=localStorage.getItem('theme')||'auto';applyTheme(el('theme').value);
el('theme').onchange=()=>{localStorage.setItem('theme',el('theme').value);applyTheme(el('theme').value);};
for(const b of document.querySelectorAll('.copy-code'))b.onclick=()=>copy(el(b.dataset.target).textContent);
async function runTodoAction(action){
 if(action.startsWith('tab:'))return showTab(action.slice(4));
 if(action==='recovery'){showTab('status');el('recovery').scrollIntoView({block:'start'});return;}
 if(action==='slack-test'){showTab('notify');el('slack-test').focus();return;}
 if(action==='copy-draft'){copy(data.draftBackup?.text??'');return;}
 if(action==='watch-github'){
  const origins={origins:['https://api.github.com/*']};
  if(!await chrome.permissions.contains(origins)&&!await chrome.permissions.request(origins).catch(()=>false)){el('autosave').textContent='api.github.com の許可が無いため、GitHubの監視は入れていません。';return;}
  const r=await send({action:'watch-github'});
  if(r?.event==='GITHUB_WATCH_SET'){el('gh-repo').value=r.repo;el('gh-branch').value=r.branch;}
  el('autosave').textContent=r?.event==='GITHUB_WATCH_SET'?`GitHubの監視を入れました: ${r.repo} / ${r.branch}（定期送信はそのまま続いています）`:`GitHubの監視を入れられませんでした（${r?.event??'応答なし'}）`;
  await refresh().catch(()=>{});return;
 }
 if(el(action))el(action).click();
}
function renderTodo(){
 const items=todo(data);
 el('todo-card').hidden=!items.length;
 el('todo-list').replaceChildren(...items.map(it=>{
  const li=document.createElement('li');
  const tag=document.createElement('span');tag.className='level'+(it.level==='advice'?' advice':'');tag.textContent=it.level==='advice'?'助言':'必須';
  const strong=document.createElement('strong');strong.textContent=it.title;
  const p=document.createElement('p');p.textContent=it.how;
  li.append(tag,strong,p);
  if(it.action){const b=document.createElement('button');b.type='button';b.textContent={'close-dups':'重複タブを片付ける','slack-test':'Slackテストへ','recovery':'確認カードへ','tab:rollover':'引継ぎタブへ','tab:send':'送信タブへ','copy-draft':'消した下書きをコピー','tab:notify':'通知・GitHubへ','watch-github':'GitHubの監視を入れる'}[it.action]??'開く';b.onclick=()=>runTodoAction(it.action);li.append(b);}
  return li;
 }));
 const hist=data.rolloverHistory??[];
 el('rollover-history').replaceChildren(...(hist.length?[...hist].reverse().map(h=>{const li=document.createElement('li');li.textContent=`#${h.number} ${time(h.at)}（${triggerLabel(h.trigger)}）\n${h.to}`;li.style.whiteSpace='pre-wrap';return li;}):[Object.assign(document.createElement('li'),{textContent:'まだありません。'})]));
}
try{await loadProfiles();await refresh();fillForm();await restoreDraft();formReady=true;await refresh();controls();}catch(e){showError(e);}
// The dashboard stays open in a tab, so follow the worker instead of waiting
// for a click: refresh on any stored change (debounced), when the tab comes
// back into view, and once a minute for relative times. Form fields are only
// filled on load or profile switch, so typing is never overwritten.
let refreshTimer=null;
const softRefresh=()=>{clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(!busy&&!document.hidden)refresh().catch(showError);},400);};
chrome.storage?.onChanged?.addListener((changes,area)=>{if(area==='local')softRefresh();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)softRefresh();});
setInterval(softRefresh,60000);
for(const id of [...SETTINGS_IDS,'not-posted','posted','rollover-url','rollover-none'])el(id).addEventListener('input',controls);
const slackResult=r=>r?.status==='ACCEPTED'?'Slackが受け付けました（端末への通知は未確認）。':`届いていません: ${r?.status??r?.reason??'不明'}${r?.stage?` / ${r.stage}`:''}${r?.error?` / ${r.error}`:''}`;
for(const id of ['slack-test','slack-summary'])el(id).onclick=async()=>{busy=true;controls();try{const r=await send({action:id});el('slack-feedback').textContent=slackResult(r);await refresh();}catch(e){showError(e);}finally{busy=false;controls();}};
// Fill the target from the ChatGPT chat tab used most recently, instead of
// copying its URL by hand. Only chatgpt.com chat pages (/c/<id>) count.
el('use-open-chat').onclick=async()=>{
 const help=el('use-open-chat-help');help.hidden=false;
 const origins={origins:['https://chatgpt.com/*']};
 if(!await chrome.permissions.contains(origins)&&!await chrome.permissions.request(origins).catch(()=>false)){help.textContent='chatgpt.com のサイト権限が必要です。「許可」を選んでください。';return;}
 const isChat=u=>/^https:\/\/chatgpt\.com\/(?:g\/[^/]+\/)?c\/[0-9a-f-]{36}$/.test(normalizeChatUrl(u));
 const tabs=(await chrome.tabs.query({url:'https://chatgpt.com/*'})).filter(t=>t.url&&isChat(t.url));
 if(!tabs.length){help.textContent='ChatGPTのチャットを開いているタブがありません。送信先にしたいチャットをChromeで開いてから押してください。';return;}
 tabs.sort((a,b)=>(b.lastAccessed??0)-(a.lastAccessed??0));
 el('url').value=normalizeChatUrl(tabs[0].url);el('url').removeAttribute('aria-invalid');
 help.textContent=`最後に見ていたチャットを入れました${tabs.length>1?`（ChatGPTのチャットのタブは${tabs.length}枚）`:''}。違う場合は、そのチャットを一度表示してからもう一度押してください。`;
 controls();scheduleAutosave();
};
for(const b of document.querySelectorAll('.preset'))b.onclick=()=>{el('interval').value=b.dataset.minutes;controls();scheduleAutosave();};
for(const id of SETTINGS_IDS)el(id).addEventListener(el(id).type==='checkbox'?'change':'input',scheduleAutosave);
// Show the cleaned text right away, so what is saved is what is visible.
// Fill the GitHub repository to watch from the message, if it says so and the
// field is still empty. The person can change or clear it afterwards.
function fillGithubFromText(){
 if(el('gh-repo').value.trim()||el('gh-repo').disabled)return;
 const g=detectGithub(`${el('always-text').value}\n${el('prompt').value}`);
 if(!g)return;
 el('gh-repo').value=g.repo;if(!el('gh-branch').value.trim())el('gh-branch').value=g.branch;
 el('autosave').textContent=`本文から監視するGitHubを入れました: ${g.repo} / ${el('gh-branch').value}（「通知・GitHub」で変えられます）`;
}
for(const id of ['always-text','prompt'])el(id).addEventListener('input',()=>{fillGithubFromText();});
for(const id of ['always-text','prompt','initial-prompt'])el(id).addEventListener('paste',()=>setTimeout(()=>{const v=cleanPrompt(el(id).value);if(v!==el(id).value){el(id).value=v;el('autosave').textContent='貼り付けた文章から「[$figma](…)」と行末の「\\」を取り除きました（Figmaは毎回、拡張が本物を付けます）';controls();scheduleAutosave();}},0));
el('close-dups').onclick=async()=>{busy=true;controls();try{const r=await send({action:'close-duplicate-tabs'});el('dup-help').textContent=r?.event==='CLOSED_DUPLICATE_TABS'?`重複タブを${r.closed}枚閉じました。`:r?.event==='NO_DUPLICATES'?'重複はありませんでした（何も閉じていません）。':'片付けられませんでした。';await refresh();}catch(e){showError(e);}finally{busy=false;controls();}};
for(const id of ['save','probe','once','start','stop','refresh','resolve','resolve-posted','rollover','rollover-verify','rollover-abandon'])el(id).onclick=async()=>{
 busy=true;controls();
 try{
  if(['save','probe','once','start','rollover'].includes(id))await saveDraft();
  if(id==='resolve'){
   await send({action:'reconcile-not-posted',expectedAttempt:data.state.pending,confirmed:el('not-posted').checked});
   el('not-posted').checked=false;
  }else if(id==='rollover-verify'){
   await send({action:'rollover-verify-url',expectedAttempt:data.rollover.attempt,url:normalizeChatUrl(el('rollover-url').value)});
  }else if(id==='rollover-abandon'){
   await send({action:'rollover-abandon',expectedAttempt:data.rollover.attempt,confirmed:el('rollover-none').checked});
   el('rollover-none').checked=false;
  }else if(id==='resolve-posted'){
   const result=await send({action:'reconcile-posted',expectedAttempt:data.state.pending,confirmed:el('posted').checked});
   el('posted').checked=false;
   if(result?.event!=='HUMAN_CONFIRMED_POSTED'){await refresh();return;}
  }else if(!['save','refresh'].includes(id)){
   el('headline').textContent=id==='once'?'送信を確認しています…':id==='rollover'?'新チャットへ引き継いでいます…（最大1分ほど）':'処理しています…';
   el('guidance').textContent=id==='once'?'完了表示まで再度押さないでください。結果が不明なら停止します。':'';
   await send({action:id});
  }
  await refresh();
 }catch(e){showError(e);}finally{busy=false;controls();}
};
async function copy(text){
 try{await navigator.clipboard.writeText(text);el('copy-feedback').textContent='コピーしました。そのままチャットに貼り付けられます。';}
 catch{el('report').value=text;el('report').focus();el('report').select();el('copy-feedback').textContent='自動コピーできませんでした。選択された文字を⌘C / Ctrl+Cでコピーしてください。';}
}
el('copy-result').onclick=async()=>{try{data={...data,extra:await gatherExtra(data.config)};}catch{}el('report').value=report(data);copy(report(data));};
el('copy-prompt').onclick=()=>copy(composeMessage(draft()));
