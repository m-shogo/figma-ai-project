// Runs in an isolated extension world. Reads only controls and user-turn receipts.
// No cookies, tokens, private API, reply-text collection or remote code. The one
// fetch is mode read-image: the in-page image our own image job produced.
// chrome.scripting serializes this function, so every helper must live inside it.
export async function operate({url,connector,prompt,mode,attempt,projectPath,excludeKey,ns='',pushThrough=false,figma=true,maxEffort=false,imageTool=false,attachment=null}) {
  // imageTool (image queue only): choose "Create image" from "Add files and more"
  // first, so the post goes out with the image chip. Observed 2026-12-04: the
  // same text without the chip got "image tool not available"; with the chip a
  // short instruction produced one image. The posted turn reads "Create image …".
  // figma=false (Human 2026-12-03, image work): post the text alone, no Figma mention.
  // Observed 2026-12-03: "Message delivery timed out. Please try again" stayed
  // in the chat through reloads and the extension skipped 89 slots. With
  // pushThrough the error notices already on screen when we start are ignored
  // (only those exact texts); anything new still counts. Human rule: on an
  // error, send again.
  // Rollover modes run on the project page (/g/<id>/project), whose composer is
  // labelled "New chat in …". Normal sends only accept "Ask ChatGPT".
  const initial = mode === 'send-initial' || mode === 'verify-initial' || mode === 'clear-initial-draft' || mode === 'initial-draft-state';
  const fail = (reason, extra = {}) => ({event:reason,phase:'PREFLIGHT',clickAttempted:false,...detail(),...extra});
  // Diagnostics only: the visible alert wording (capped) and the length of the
  // last reply, used to tell a live stream from a dead one. No reply text kept.
  const detail = () => {
    const alert = [...document.querySelectorAll('[role="alert"], [role="dialog"]')].filter(visible).map(el => norm(el.textContent)).find(Boolean);
    const replies = document.querySelectorAll('[data-message-author-role="assistant"], [data-conversation-role="assistant"]');
    // Observed 2026-12-02: the assistant-role element is only the 20-char
    // screen-reader label ("ChatGPT said:"), so its length never grows. Measure
    // the whole turn that holds it (length only; no text is kept).
    const last = replies[replies.length-1];
    const turn = last ? (last.closest('[data-turn-key]') || last) : null;
    return {alertText: alert ? alert.slice(0,200) : null, assistantLength: turn ? (turn.textContent || '').length : null, tabHidden: document.hidden, replyState: replyState()};
  };
  // How the last reply ended, without reading it: GENERATING (Stop shown),
  // ERROR (a Retry control or a short error notice after our last post),
  // DONE (a reply exists), NONE. Only controls and short notices are read.
  const ERROR_TEXT = /something went wrong|network error|error (while )?generating|an error occurred|message delivery timed out|connection (was )?interrupted|waiting for the complete answer|問題が発生しました|エラーが発生しました/i;
  const replyState = () => {
    if (button('Stop')) return 'GENERATING';
    const turns = userTurns();
    const lastUser = turns[turns.length-1]?.turn ?? null;
    const after = el => !lastUser || !!(lastUser.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    const retry = controls().some(el => !el.closest('form, fieldset') && after(el) && /^(retry|再試行)$/i.test(name(el)));
    const notice = [...document.querySelectorAll('main [class*="text-red"], main [class*="text-token-text-error"], main [class*="border-red"], [role="alert"], [role="status"]')]
      .filter(visible).some(el => after(el) && (el.textContent || '').length < 400 && ERROR_TEXT.test(el.textContent));
    if (retry || notice) return 'ERROR';
    return document.querySelector('[data-message-author-role="assistant"], [data-conversation-role="assistant"]') ? 'DONE' : 'NONE';
  };
  // Observe rendered controls and destinations only. A link is not a receipt
  // from Drive. Scope this to the latest user turn and the reply that follows it.
  const imageDelivery = () => {
    if (figma) return {};
    const userMarkers = [...document.querySelectorAll('[data-conversation-role="user"], [data-message-author-role="user"], .rich-text-user-turn')];
    const lastUser = userMarkers.at(-1)?.closest('[data-turn-key]');
    if (!lastUser) return {};
    const inLatestExchange = el => {
      const turn = el.closest('[data-turn-key]');
      return turn && (turn === lastUser ||
        !!(lastUser.compareDocumentPosition(turn) & Node.DOCUMENT_POSITION_FOLLOWING));
    };
    const image = [...document.querySelectorAll('[data-testid="generated-image-preview"], button[aria-label^="Generated image "]')]
      .some(el => visible(el) && inLatestExchange(el));
    const assistantMarkers = [...document.querySelectorAll('[data-conversation-role="assistant"], [data-message-author-role="assistant"]')].filter(inLatestExchange);
    const driveLink = [...document.querySelectorAll('a[href^="https://drive.google.com/file/d/"]')]
      .some(el => visible(el) && inLatestExchange(el) && assistantMarkers.some(marker =>
        marker.contains(el) || !!(marker.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)));
    return {imageDelivery:{image,driveLink}};
  };
  // A fingerprint of a draft (length + hash), so the worker can tell an
  // abandoned draft from one a person is still typing. The text is not kept.
  const fingerprint = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return `${s.length}:${h.toString(36)}`; };
  const visible = el => !!el && el.getClientRects().length > 0;
  const controls = () => [...document.querySelectorAll('button')].filter(visible);
  // Paragraphs become <p> elements; textContent would join them without a gap.
  const norm = s => String(s ?? '').replace(/\s+/g,' ').trim();
  const rendered = el => norm(el?.innerText ?? el?.textContent);
  // textContent concatenates sibling labels ("FigmaCreate..."). The visible
  // button has a line break between the name and description; use rendered text.
  const name = el => norm(el.getAttribute('aria-label') || el.innerText || el.textContent);
  const button = label => {
    const matches = controls().filter(el => name(el) === label);
    return matches.length === 1 ? matches[0] : null;
  };
  const composer = () => {
    const all = [...document.querySelectorAll('[role="textbox"][contenteditable="true"]')].filter(visible).filter(el => {
      const label = el.getAttribute('aria-label') || '';
      return label === 'Ask ChatGPT' || initial && label.startsWith('New chat in ');
    });
    return all.length === 1 ? all[0] : null;
  };
  // A new chat lands on /g/<project>/c/<uuid>. ChatGPT briefly shows a local
  // placeholder (/c/local-chatgpt:…) that is not a chat id and not a departure.
  const chatIn = href => {
    const u = new URL(href);
    const m = u.pathname.match(/^\/g\/(g-p-[0-9a-f]{32})(?:-[a-z0-9-]+)?\/c\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/);
    return m ? {project:m[1], chat:m[2], url:u.origin+u.pathname} : null;
  };
  const projectId = projectPath ? projectPath.split('/')[2] : null;
  const onProjectPage = () => location.origin+location.pathname === 'https://chatgpt.com'+projectPath;
  // Observed 2026-12-01: the colon arrives percent-encoded (local-chatgpt%3A…).
  const placeholder = () => /\/c\/local-chatgpt(:|%3A)/i.test(location.pathname);
  const IMAGE_CHIP = 'Create image';
  const expected = norm(figma ? `Figma ${prompt}` : imageTool ? `${IMAGE_CHIP} ${prompt}` : prompt);
  const imageChip = box => box?.querySelector('[data-system-hint-type="picture_v2"]') ?? null;
  // Observed 2026-12-04 13:14-13:34: after a post with the chip, ChatGPT keeps
  // "Create image" in the composer. That pill alone is not anyone's draft and
  // does not mean the post failed: it is ignored by receipts and cleared as ours.
  const pillOnly = box => !!imageChip(box) && !norm(String(box.innerText ?? box.textContent ?? '').replace(IMAGE_CHIP, '')) && !box.querySelector('[app-mention-path]');
  const leftover = box => box && !pillOnly(box) ? rendered(box) : '';
  const pluginHref = '/plugins/plugin_'+connector.slice(6);
  // Only read the user's posted messages. Never traverse assistant response text.
  // Long chats virtualize old turns out of the DOM, so counts are not evidence.
  // Observed 2026-12-03 (0.17.6 diagnostics): a posted message with a GitHub
  // link had a turn key and data-conversation-role="user" but no
  // .rich-text-user-turn. Such turns are read from the turn itself, minus the
  // screen-reader label ("You said:").
  const userTurns = () => {
    const rich = [...document.querySelectorAll('.rich-text-user-turn')].map(body => ({
      body,
      turn: body.closest('[data-turn-key]'),
      key: body.closest('[data-turn-key]')?.getAttribute('data-turn-key') ?? null
    }));
    const known = new Set(rich.map(t => t.turn));
    // Observed 2026-12-04 13:34-14:05: one turn key also holds ChatGPT's reply,
    // so the whole turn never matched our post (3 misses, schedule stopped).
    // Read only the block around the "You said:" label when it has no reply.
    const plain = [...document.querySelectorAll('[data-turn-key]')].filter(turn => !known.has(turn) && turn.querySelector('[data-conversation-role="user"]')).map(turn => {
      const label = turn.querySelector('[data-conversation-role="user"]');
      const own = label.parentElement && label.parentElement !== turn && !label.parentElement.querySelector('[data-conversation-role="assistant"], [data-message-author-role="assistant"]') ? label.parentElement : turn;
      const text = String(own.innerText ?? own.textContent ?? '').replace(String(label.innerText || label.textContent || ''), '');
      return {body: {innerText: text, textContent: text, querySelectorAll: sel => turn.querySelectorAll(sel)}, turn, key: turn.getAttribute('data-turn-key')};
    });
    return [...rich, ...plain].sort((a, b) => a.turn && b.turn ? (a.turn.compareDocumentPosition(b.turn) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1) : 0);
  };
  // Observed 2026-12-03: ChatGPT shows a GitHub URL in a posted message as a
  // link (with an icon), so the rendered text can differ around the URL. The
  // rest of the message must still match exactly.
  const withoutUrls = text => norm(text).replace(/https?:\/\/\S+/g,'').replace(/\s+/g,'');
  // The link may also be shown as a chip with the repository or file name
  // instead of the URL. Then the text before the first URL and after the last
  // one must match exactly (each part long enough to be meaningful).
  const urlParts = (() => { const e = norm(expected), m = [...e.matchAll(/https?:\/\/\S+/g)]; if (!m.length) return null;
    const head = e.slice(0, m[0].index).replace(/\s+/g,''), last = m[m.length-1], tail = e.slice(last.index + last[0].length).replace(/\s+/g,'');
    return head.length >= 15 && tail.length >= 15 ? {head, tail} : null; })();
  const sameText = text => { const t = norm(text); if (t === expected || imageTool && t === norm(prompt)) return true;
    if (withoutUrls(t) === withoutUrls(expected) && withoutUrls(expected).length >= 20) return true;
    const c = t.replace(/\s+/g,'');
    // Observed 2026-12-03: the same turn also held "generation failed / Try
    // again" after our text, so the end part only has to appear after the start.
    return !!urlParts && c.startsWith(urlParts.head) && c.indexOf(urlParts.tail, urlParts.head.length) > 0 && c.length <= urlParts.head.length + urlParts.tail.length + 1200; };
  const matchesPayload = t => sameText(t.body.innerText ?? t.body.textContent) &&
    (!figma || [...t.body.querySelectorAll('a')].some(a => a.getAttribute('href') === pluginHref));
  // Only exact, known "conversation is full" wording counts. Anything else stays
  // an unknown alert: a misread here would create new chats in a loop.
  const conversationFull = () => [...document.querySelectorAll('[role="alert"], [role="dialog"], [data-testid*="conversation"], main p, main div')]
    .filter(visible).some(el => el.children.length < 4 && /maximum (conversation )?length for this conversation|conversation (is )?too long\. ?please start a new|この会話は長さの上限に達しました/i.test(el.textContent));
  const noticeText = el => String(el.textContent ?? '').replace(/\s+/g,' ').trim();
  const stuckNotices = new Set(pushThrough ? [...document.querySelectorAll('[role="alert"], [role="status"]')].filter(el => el.getClientRects().length > 0).map(noticeText) : []);
  const fresh = el => !stuckNotices.has(noticeText(el));
  const check = ({allowBusy=false}={}) => {
    if (initial ? !onProjectPage() : location.href !== url) return 'WRONG_CHAT';
    if (!navigator.onLine) return 'OFFLINE';
    if (!allowBusy && button('Stop')) return 'BUSY';
    if (button('Log in') || button('Sign in')) return 'AUTH_REQUIRED';
    const alerts = [...document.querySelectorAll('[role="alert"], [role="dialog"]')].filter(visible).filter(fresh);
    if (alerts.some(el => /limit|上限|too many|try again later/i.test(el.textContent))) return 'LIMIT';
    if (!initial && conversationFull()) return 'CONVERSATION_FULL';
    // Observed transient wording: a reload usually clears it.
    // Observed 2026-12-02: "Connection interrupted. Waiting for the complete
    // answer" is shown in a role=status element, not an alert. Same for a chat
    // that did not load ("Unable to load history" / "Loading ChatGPT
    // conversation"): its composer works but no history is shown, so a
    // receipt could not be checked. A reload fixed it (05:30).
    const statuses = [...document.querySelectorAll('[role="status"]')].filter(visible).filter(fresh);
    // A chat whose history will not load: the worker reloads, and after three
    // slots in a row hands over to a new chat (07:07 on 2026-12-02 it never came back).
    if (statuses.some(el => /unable to load history|loading chatgpt conversation/i.test(el.textContent))) return 'CHAT_UNLOADABLE';
    if (statuses.some(el => /connection (was )?interrupted|waiting for the complete answer/i.test(el.textContent))) return 'TRANSIENT_PAGE_ERROR';
    if (alerts.some(el => /message delivery timed out|something went wrong|connection (was )?interrupted|network error|an error occurred|hmm\.\.\.something seems to have gone wrong/i.test(el.textContent))) return 'TRANSIENT_PAGE_ERROR';
    if (alerts.length) return 'ALERT_OR_DIALOG';
    return composer() ? null : 'UI_UNRECOGNIZED';
  };
  if (mode === 'verify-initial') {
    // Read-only re-check of a rollover post on its own chat page.
    const here = chatIn(location.href);
    if (!here || here.project !== projectId) return {event:'INITIAL_NOT_FOUND',phase:'VERIFY_INITIAL',clickAttempted:false,reason:'NOT_ON_PROJECT_CHAT'};
    // Observed 2026-12-03: read right after the tab loaded, the chat showed no
    // turns at all (history still loading). Wait up to 20s for a keyed turn.
    for (const end = Date.now() + 20000; Date.now() < end && !userTurns().some(t => t.key); ) await new Promise(r => setTimeout(r, 500));
    const turns = userTurns();
    const hit = turns.find(t => t.key && matchesPayload(t));
    // A posted turn (it has a key) is proof; text ChatGPT kept in the box does not undo it.
    if (!hit) {
      // Diagnostics only (our own posted text, never a reply): why no match.
      const first = turns[0], t = first ? norm(first.body.innerText ?? first.body.textContent).replace(/\s+/g,'') : '';
      const look = {userTurns: turns.length, keyed: turns.filter(x => x.key).length, hidden: document.hidden, placeholder: placeholder(),
        length: t.length, expectedLength: norm(expected).replace(/\s+/g,'').length, headOk: urlParts ? t.startsWith(urlParts.head) : null, tailOk: urlParts ? t.endsWith(urlParts.tail) : null,
        start: t.slice(0, 24), end: t.slice(-24),
        turnKeys: document.querySelectorAll('[data-turn-key]').length,
        authorUser: document.querySelectorAll('[data-message-author-role="user"]').length,
        conversationUser: document.querySelectorAll('[data-conversation-role="user"]').length,
        composer: !!composer(), notices: [...document.querySelectorAll('[role="alert"], [role="status"]')].filter(visible).map(el => norm(el.textContent).slice(0,60)).filter(Boolean).slice(0,3),
        path: location.pathname.slice(0,80)};
      return {event:'INITIAL_NOT_FOUND',phase:'VERIFY_INITIAL',clickAttempted:false,newUrl:here.url,look};
    }
    return {event:'INITIAL_VERIFIED',phase:'VERIFY_INITIAL',clickAttempted:false,newUrl:here.url,turnKey:hit.key};
  }
  if (mode === 'verify-posted') {
    // Human says the uncertain attempt landed. Confirm only the newest user
    // turn: our payload, a real Figma mention link, a turn key, empty composer.
    for (const end = Date.now() + 15000; Date.now() < end && !userTurns().some(t => t.key); ) await new Promise(r => setTimeout(r, 500));
    const issue = check({allowBusy:true});
    // "Message delivery timed out" can be stale. Only when our newest post has
    // no reply at all (none running, none finished) is it "not delivered".
    const timedOut = issue === 'TRANSIENT_PAGE_ERROR' && [...document.querySelectorAll('[role="alert"]')].filter(visible).some(el => /message delivery timed out/i.test(el.textContent));
    const lastTurn = [...document.querySelectorAll('[data-turn-key]')].pop();
    const replied = !!button('Stop') || !!lastTurn && [...lastTurn.querySelectorAll('button')].some(b => /^(Copy|Read aloud)$/.test(b.getAttribute('aria-label') || ''));
    if (timedOut && !replied) return {event:'DELIVERY_FAILED',phase:'VERIFY_POSTED',clickAttempted:false,...detail()};
    if (issue && !(timedOut && replied)) return fail(issue);
    const turns = userTurns();
    const last = turns[turns.length-1];
    // excludeKey: the previous confirmed post. An automatic check must find a
    // different turn than the one we already counted.
    if (!last || !last.key || last.key === excludeKey || !matchesPayload(last) || leftover(composer())) return {event:'POSTED_NOT_FOUND',phase:'VERIFY_POSTED',clickAttempted:false};
    return {event:'POSTED_VERIFIED',phase:'VERIFY_POSTED',clickAttempted:false,turnKey:last.key};
  }
  // Our own leftover draft: a prefix of exactly what we send, or the mention
  // chip restored as plain text. Anything else belongs to a person.
  // (A Figma chip may carry a logo <img>; that is not an attachment.)
  function draftInfo(box) {
    const draft = rendered(box);
    const mentionOk = [...box.querySelectorAll('[app-mention-path]')].every(m => figma && m.getAttribute('app-mention-path') === connector);
    const foreignImage = [...box.querySelectorAll('img')].some(img => !img.closest('[app-mention-path]'));
    return {draft, foreignImage, ownDraft: !!draft && !foreignImage && (pillOnly(box) || mentionOk && expected.startsWith(draft.replace(/^@/,'')))};
  }
  if (mode === 'initial-draft-state') {
    // Read-only, project page: is the text left in "New chat in …" our own
    // unsent post? Used to find our handover tab again after a browser restart
    // (tab ids change). A prefix of at least 20 characters of our text counts.
    const box = composer();
    if (!onProjectPage() || !box) return {event:'DRAFT_STATE', composer:false, ownText:false};
    const info = draftInfo(box);
    const typed = norm(String(box.innerText ?? box.textContent ?? '').replace(IMAGE_CHIP, ''));
    return {event:'DRAFT_STATE', composer:true, empty:!info.draft, ownText: typed.length >= 20 && norm(prompt).startsWith(typed), attachment: info.foreignImage};
  }
  if (mode === 'draft-state') {
    // Read before any reload: a reload would discard whatever is typed.
    const box = composer();
    if (!box) return {event:'DRAFT_STATE', composer:false, empty:false, ownDraft:false};
    const info = draftInfo(box);
    const empty = !info.draft && !box.querySelector('[app-mention-path]') && !info.foreignImage;
    return {event:'DRAFT_STATE', composer:true, empty, ownDraft:info.ownDraft};
  }
  if (mode === 'read-image') {
    // Human 2026-12-07 (image queue only): the Drive save fails (account full),
    // so the generated image itself is read in the page. Only the one image in
    // the exchange that follows our latest post; no reply text is read. The
    // blob behind <img> was checked 2026-12-07 to be the exact PNG original.
    if (location.href !== url) return {event:'WRONG_CHAT'};
    const state = imageDelivery().imageDelivery;
    if (!state?.image) return {event:'IMAGE_NOT_FOUND'};
    const lastUser = [...document.querySelectorAll('[data-conversation-role="user"], [data-message-author-role="user"], .rich-text-user-turn')].at(-1)?.closest('[data-turn-key]');
    const later = el => { const t = el.closest('[data-turn-key]'); return t && (t === lastUser || !!(lastUser.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)); };
    const srcs = [...new Set([...document.querySelectorAll('[data-testid="generated-image-preview"] img, button[aria-label^="Generated image "] img, img[alt^="Generated image"]')]
      .filter(img => visible(img) && later(img) && img.complete && img.naturalWidth > 0).map(img => img.currentSrc || img.src).filter(Boolean))];
    if (srcs.length !== 1) return {event: srcs.length ? 'IMAGE_AMBIGUOUS' : 'IMAGE_NOT_LOADED', count: srcs.length};
    let bytes;
    try { const r = await fetch(srcs[0]); if (!r.ok) return {event:'IMAGE_READ_FAILED', status: r.status}; bytes = new Uint8Array(await r.arrayBuffer()); }
    catch { return {event:'IMAGE_READ_FAILED'}; }
    const PNG = [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a];
    if (bytes.length < 33 || PNG.some((b, i) => bytes[i] !== b)) return {event:'IMAGE_NOT_PNG', size: bytes.length};
    const width = new DataView(bytes.buffer).getUint32(16), height = new DataView(bytes.buffer).getUint32(20);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return {event:'IMAGE_READ', size: bytes.length, width, height, base64: btoa(bin)};
  }
  if (mode === 'stop-generation') {
    // Only for a stream that has not grown for a long time and survived a reload.
    const stopButton = button('Stop');
    if (!stopButton) return {event:'NOT_GENERATING'};
    stopButton.click();
    return {event:'STOP_CLICKED'};
  }
  // Observed 2026-12-02: shortly after a load the chat can show no Stop and a
  // shorter reply, then Stop appears seconds later. Before judging or sending,
  // wait until the last turn and Stop read the same twice, 1.5s apart (max 15s).
  if (mode === 'probe' || mode === 'send') {
    let prev = '', same = 0;
    const end = Date.now() + 15000;
    while (Date.now() < end && same < 2) {
      const t = [...document.querySelectorAll('[data-turn-key]')].pop();
      const sig = `${t?.getAttribute('data-turn-key') ?? ''}:${(t?.textContent || '').length}:${!!button('Stop')}`;
      same = sig === prev ? same + 1 : 0; prev = sig;
      if (same < 2) await new Promise(r => setTimeout(r, 1500));
    }
    // A reply still growing is a live stream; it is reported as BUSY below.
  }
  // clear-draft runs over an error notice too ("error + draft: clear and resend").
  // clear-initial-draft: text left in the project page's "New chat in …" box
  // (ChatGPT keeps it across visits) would otherwise block every handover.
  const clearing = mode === 'clear-own-draft' || mode === 'clear-draft' || mode === 'clear-initial-draft';
  const issue = mode === 'clear-draft' ? (location.href !== url ? 'WRONG_CHAT' : composer() ? null : 'UI_UNRECOGNIZED') :
    mode === 'clear-initial-draft' ? (!onProjectPage() ? 'WRONG_CHAT' : composer() ? null : 'UI_UNRECOGNIZED') : check();
  if (issue) return fail(issue);
  const input = composer();
  const {draft, foreignImage, ownDraft} = draftInfo(input);
  if (draft || input.querySelector('[app-mention-path]') || foreignImage) {
    if (!clearing) return fail('DRAFT_EXISTS', {ownDraft, draftHash: fingerprint(draft)});
    if (mode === 'clear-own-draft' && !ownDraft) return fail('DRAFT_NOT_OWN', {ownDraft});
    // Attachments are not guessed away; only typed text and mention chips.
    if (foreignImage) return fail('DRAFT_HAS_ATTACHMENT', {ownDraft});
    input.focus();
    const range = document.createRange(); range.selectNodeContents(input);
    const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
    document.execCommand('delete');
    if (rendered(input) || input.querySelector('[app-mention-path]')) return fail('DRAFT_NOT_CLEARED', {ownDraft});
    // A person's text is handed back so the worker can keep a local copy.
    return mode !== 'clear-own-draft' ? {event:'CLEARED_DRAFT', ownDraft, backup: ownDraft ? null : draft.slice(0,4000)} : {event:'CLEARED_OWN_DRAFT'};
  }
  if (clearing) return {event:'IDLE_EMPTY'};
  // Unknown attachment controls are not guessed away. The composer must contain
  // no attachment remove buttons before we touch it.
  const region = input.closest('fieldset');
  const allowed = ['Add files and more','Select ChatGPT model','Dictate','Start Voice'];
  if (!region || [...region.querySelectorAll('button')].some(el => !allowed.includes(name(el)))) return fail('ATTACHMENT_OR_UNKNOWN');
  // Observed 2026-12-02: without this the dashboard showed the raw code "IDLE_EMPTY".
  if (mode === 'probe') return {event:'IDLE_EMPTY', replyState: replyState(), ...imageDelivery()};
  if (mode !== 'send' && mode !== 'send-initial') return fail('MODE_INVALID');
  // Human 2026-12-03: every post runs at the highest thinking effort. The model
  // button opens a menu with a slider (observed: role=slider, 0..2, Instant /
  // Medium / High); End moves it to the top. Never blocks the send: the result
  // is only reported.
  let effort = null;
  if (maxEffort) {
    const pause = ms => new Promise(r => setTimeout(r, ms));
    const modelButton = () => [...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Select ChatGPT model');
    try {
      const b = modelButton();
      const before = b ? b.innerText.trim().slice(0,20) : null;
      let slider = null;
      if (b) { b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerType:'mouse'})); await pause(600); slider = document.querySelector('[role="menu"] [role="slider"]'); }
      if (slider) {
        if (slider.getAttribute('aria-valuenow') !== slider.getAttribute('aria-valuemax')) {
          slider.focus(); slider.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true})); await pause(400);
        }
        const top = slider.getAttribute('aria-valuenow') === slider.getAttribute('aria-valuemax');
        (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await pause(400);
        effort = {before, after: modelButton()?.innerText.trim().slice(0,20) ?? null, ok: top};
      } else effort = {before, after: before, ok: false};
      composer()?.focus();
    } catch { effort = {ok: false}; }
  }
  let interrupted = false;
  const intervene = e => { if (e.isTrusted) interrupted = true; };
  document.addEventListener('keydown',intervene,true);
  document.addEventListener('pointerdown',intervene,true);
  let navigationAllowed = false;
  // The target tab usually runs in the background. Chrome throttles chained
  // timers there (after ~5 minutes hidden, to about once a minute), which would
  // turn an 8-second poll into a timeout. DOM mutations are not throttled: check
  // on every change, keep one plain timer for the deadline, and a slow backup
  // poll. Checks are coalesced so a streaming reply cannot flood them.
  const watch = (predicate, ms, onTimeout) => new Promise((resolve, reject) => {
    let done = false, queued = false;
    const finish = (fn, v) => { if (done) return; done = true; observer.disconnect(); clearTimeout(timer); clearInterval(poll); fn(v); };
    const tick = () => {
      queued = false;
      if (done) return;
      try {
        if (interrupted) throw Error('USER_OR_NAVIGATION');
        if (!navigationAllowed && (initial ? !onProjectPage() : location.href !== url)) throw Error('USER_OR_NAVIGATION');
        const result = predicate();
        if (result) finish(resolve, result);
      } catch (e) { finish(reject, e); }
    };
    const schedule = () => { if (!queued) { queued = true; queueMicrotask(tick); } };
    const observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, {subtree:true, childList:true, attributes:true, characterData:true});
    const timer = setTimeout(() => { tick(); if (!done) onTimeout(v => finish(resolve, v), e => finish(reject, e)); }, ms);
    const poll = setInterval(schedule, 250);
    tick();
  });
  const wait = (predicate, ms = 8000) => watch(predicate, ms, (_ok, fail) => fail(Error('UI_TIMEOUT')));
  // Resolves with the predicate's value, or null when nothing happened in time.
  const settle = (predicate, ms) => watch(predicate, ms, ok => ok(null));
  const insert = text => {
    if (!/\n/.test(text)) return document.execCommand('insertText',false,text);
    // A synthetic paste lets the editor split lines into its own paragraphs.
    const data = new DataTransfer();
    data.setData('text/plain',text);
    const event = new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true});
    input.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const before = userTurns();
  const beforeKeys = new Set(before.map(t => t.key).filter(Boolean));
  const lastBefore = before[before.length-1]?.turn ?? null;
  // A receipt is a NEW turn key, placed after the previous user turn, with our
  // exact payload and a real Figma link, and the composer is empty again.
  // A re-render of an older identical message never satisfies this.
  const receipt = () => {
    if (leftover(composer())) return null;
    return userTurns().find(t => t.key && !beforeKeys.has(t.key) && matchesPayload(t) &&
      (!lastBefore || (t.turn && !!(lastBefore.compareDocumentPosition(t.turn) & Node.DOCUMENT_POSITION_FOLLOWING)))) ?? null;
  };
  let clicked = false;
  let phase = 'PASTE_MESSAGE';
  const toEnd = () => {
    input.focus();
    const selection = getSelection();
    const range = document.createRange(); range.selectNodeContents(input); range.collapse(false);
    selection.removeAllRanges(); selection.addRange(range);
  };
  const clearOwn = () => {
    input.focus();
    const range = document.createRange(); range.selectNodeContents(input);
    const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
    document.execCommand('delete');
  };
  // One paste: the Figma mention and the whole message together, as rich
  // clipboard data. ChatGPT turns the mention markup into its real app mention
  // (checked on the live page 2026-12-01; the icon URL is not needed).
  // Observed 2026-12-04: pasting this span makes the editor build the same
  // "Create image" pill as choosing it from the menu (same attributes, its own
  // classes added), with no menu, which also works in a background tab.
  const imagePill = '<span data-inline-selection-pill="" data-system-hint-type="picture_v2" data-system-hint-label="Create image" data-prompt-link-href="chatgpt-system-hint://picture_v2" data-prompt-link-label="Create image" contenteditable="false">Create image</span>';
  const pasteWithMention = (withPill = imageTool) => {
    const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const lines = String(prompt).split('\n');
    const chip = `<span app-mention-name="figma" app-mention-display-name="Figma" app-mention-path="${esc(connector)}" contenteditable="false">Figma</span>`;
    const html = `<p>${figma ? chip+' ' : withPill ? imagePill+' ' : ''}${esc(lines[0])}</p>` + lines.slice(1).map(l => `<p>${l ? esc(l) : '<br>'}</p>`).join('');
    const data = new DataTransfer();
    data.setData('text/html', html);
    data.setData('text/plain', figma ? `Figma ${prompt}` : withPill ? `${IMAGE_CHIP} ${prompt}` : prompt);
    const event = new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true});
    input.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const mentionOk = () => {
    const mentions = input.querySelectorAll('[app-mention-path]');
    if (!figma) return mentions.length === 0;
    return mentions.length === 1 && mentions[0].getAttribute('app-mention-path') === connector && mentions[0].getAttribute('contenteditable') === 'false';
  };
  // Observed 2026-12-04 (chatgpt.com, no send): a file pasted into the box
  // becomes a tile with "Uploading <name>" (a progressbar) and a "Remove <name>"
  // button; when the upload ends only the Remove button is left (the name may
  // turn into .webp). The tiles sit in the composer's form, outside the text.
  const tileRoot = () => input.closest('form') ?? input.parentElement;
  const tiles = () => [...(tileRoot()?.querySelectorAll('button[aria-label^="Remove "]') ?? [])];
  const uploading = () => !!tileRoot()?.querySelector('[aria-label^="Uploading "]');
  let attached = false;
  let method = 'PASTE';
  try {
    if (attachment) {
      phase = 'ATTACH_IMAGE';
      if (tiles().length || uploading()) throw Error('INPUT_CHANGED');
      const bytes = Uint8Array.from(atob(attachment.base64), ch => ch.charCodeAt(0));
      const data = new DataTransfer();
      data.items.add(new File([bytes], attachment.name, {type: attachment.type}));
      toEnd();
      input.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
      attached = true;
      if (!await settle(() => tiles().length === 1 && !uploading(), 30000)) throw Error('ATTACHMENT_UNAVAILABLE');
      if (rendered(input) || composer() !== input) throw Error('INPUT_CHANGED');
      phase = 'PASTE_MESSAGE';
    }
    // Menu fallback only. Observed 2026-12-04 12:59: in the extension's
    // background tab the menu path failed (IMAGE_TOOL_UNAVAILABLE), so the chip
    // is normally pasted together with the text (below).
    const selectViaMenu = async () => {
      phase = 'SELECT_IMAGE_TOOL';
      const add = button('Add files and more');
      if (!add) throw Error('IMAGE_TOOL_UNAVAILABLE');
      add.click();
      const item = await settle(() => controls().filter(el => /^Create image\b/.test(norm(el.innerText))).length === 1 ? controls().find(el => /^Create image\b/.test(norm(el.innerText))) : null, 3000);
      if (!item) { (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); throw Error('IMAGE_TOOL_UNAVAILABLE'); }
      item.click();
      if (!await settle(() => imageChip(composer()), 3000)) throw Error('IMAGE_TOOL_UNAVAILABLE');
      if (composer() !== input) throw Error('PRE_SEND_CHANGED');
      phase = 'PASTE_MESSAGE';
    };
    toEnd();
    if (!pasteWithMention()) throw Error('INPUT_UNSUPPORTED');
    // Give the editor a moment to build the mention; then check text and app.
    let pasted = await settle(() => rendered(input) === expected && mentionOk() && (!imageTool || imageChip(input)), 2000);
    if (!pasted && imageTool) {
      // The pasted chip did not take: clear our own text and use the menu.
      clearOwn();
      if (rendered(input) || imageChip(input)) throw Error('INPUT_CHANGED');
      await selectViaMenu();
      toEnd();
      if (!pasteWithMention(false)) throw Error('INPUT_UNSUPPORTED');
      pasted = await settle(() => rendered(input) === expected && mentionOk() && imageChip(input), 2000);
      method = 'MENU_IMAGE';
    }
    if (!pasted && !figma) throw Error('INPUT_CHANGED');
    if (!pasted) {
      // Fallback only if ChatGPT stops converting pasted mentions: clear our
      // own text and select Figma from the @ menu, then add the text.
      method = 'MENU';
      clearOwn();
      if (rendered(input) || input.querySelector('[app-mention-path]')) throw Error('INPUT_CHANGED');
      phase = 'SELECT_FIGMA';
      input.focus();
      if (!document.execCommand('insertText',false,'@Figma')) throw Error('INPUT_UNSUPPORTED');
      if (rendered(input) !== '@Figma') throw Error('INPUT_CHANGED');
      const candidate = await wait(() => button('Figma Create designs, ship to code'));
      candidate.click();
      await wait(() => input.querySelector('[app-mention-path]'));
      if (!mentionOk()) throw Error('MENTION_UNVERIFIED');
      phase = 'ADD_PROMPT';
      toEnd();
      if (!insert(' '+prompt)) throw Error('INPUT_UNSUPPORTED');
    }
    const mentions = input.querySelectorAll('[app-mention-path]');
    if (!mentionOk()) throw Error('MENTION_UNVERIFIED');
    // Real character differences are still rejected; only whitespace is folded.
    if (rendered(input) !== expected) throw Error('INPUT_CHANGED');
    phase = 'FIND_SEND';
    const send = await wait(() => { const b=button('Send'); return b && !b.disabled && b; });
    if (interrupted || check() || composer() !== input || figma && mentions[0].getAttribute('app-mention-path') !== connector || imageTool && !imageChip(input) || attachment && (tiles().length !== 1 || uploading())) throw Error('PRE_SEND_CHANGED');
    // ns: the profile's key prefix ('' for the first profile).
    const stored = await chrome.storage.local.get([ns+'state', ns+'cancelledAttempt']);
    const state = stored[ns+'state'], cancelledAttempt = stored[ns+'cancelledAttempt'];
    if (!attempt || cancelledAttempt===attempt || state?.pending !== attempt || state.reason !== 'ATTEMPTING') throw Error('CANCELLED');
    if (interrupted || check()) throw Error('PRE_SEND_CHANGED');
    phase = 'CLICK_SEND';
    clicked = true; send.click();
    phase = 'VERIFY_RECEIPT';
    if (initial) {
      // The page leaves /project for the new chat. Wait longer (30s) and only
      // accept a real chat id in the same project with our post on it.
      navigationAllowed = true;
      const landed = await wait(() => {
        if (placeholder()) return null;
        const here = chatIn(location.href);
        if (!here) return onProjectPage() ? null : {left:true};
        if (here.project !== projectId) return {left:true};
        const posted = receipt();
        return posted ? {here, posted} : null;
      }, 30000);
      if (landed.left) throw Error('NEW_CHAT_URL_UNCONFIRMED');
      return {event:'CONFIRMED',figmaSelected:true,phase:'VERIFY_RECEIPT',clickAttempted:true,turnKey:landed.posted.key,newUrl:landed.here.url,method,effort};
    }
    const posted = await wait(receipt);
    // The post is drawn before the server accepts it. Observed 2026-12-01: in a
    // full chat the message rendered, then "You've reached the maximum length
    // for this conversation" appeared and no reply started. Settle briefly and
    // only then call it confirmed.
    phase = 'SETTLE_RECEIPT';
    // Wait the full 10s for a "maximum length" refusal; note any error notice
    // on the way, but judge it only at the end (see below).
    let notice = null;
    const full = await settle(() => {
      if (conversationFull()) return 'CONVERSATION_FULL';
      const after = check({allowBusy:true});
      if (after === 'TRANSIENT_PAGE_ERROR' || after === 'ALERT_OR_DIALOG') notice = after;
      return null;
    }, 10000);
    const after = check({allowBusy:true});
    const noticeNow = after === 'TRANSIENT_PAGE_ERROR' || after === 'ALERT_OR_DIALOG' ? after : null;
    // Observed 2026-12-03 10:36-10:40: a stale "Message delivery timed out"
    // came back right after our send, yet the post was delivered and work
    // resumed (PR #912). A reply that is running proves delivery, so a notice
    // with Stop shown is ignored. Without a reply the result stays unknown and
    // the worker re-checks it (verify-posted) instead of resending.
    const refusal = full ?? (noticeNow && !button('Stop') ? noticeNow : null);
    // Observed 2026-12-02: on a full chat the post is drawn and Stop flashes
    // (~0.3s), then the "maximum length" alert arrives 3-6s later and the post
    // is gone after a reload. Wait 10s; a Stop flash is not a delivery.
    if (refusal === 'CONVERSATION_FULL') return {event:'CONVERSATION_FULL',afterSend:true,phase,clickAttempted:true,turnKey:posted.key,...detail()};
    if (refusal) return {event:'RESULT_UNKNOWN',cause:refusal,phase,clickAttempted:true,turnKey:posted.key,...detail()};
    return {event:'CONFIRMED',figmaSelected:true,phase:'VERIFY_RECEIPT',clickAttempted:true,turnKey:posted.key,method,effort};
  } catch(e) {
    // Keep partial draft for inspection. Never automatically clear/retry it.
    // Keep the cause (UI_TIMEOUT / USER_OR_NAVIGATION / NEW_CHAT_URL_UNCONFIRMED) for the human.
    const here = initial ? chatIn(location.href) : null;
    // Not posted: take our own attachment back out so the box is left empty.
    if (!clicked && attached) { try { tiles().forEach(b => b.click()); } catch {} }
    return {event:clicked ? 'RESULT_UNKNOWN' : String(e.message),cause:clicked ? String(e.message) : undefined,phase,clickAttempted:clicked,newUrl:here?.url};
  } finally {
    document.removeEventListener('keydown',intervene,true);
    document.removeEventListener('pointerdown',intervene,true);
  }
}
