export const CONNECTOR = 'app://connector_68df038e0ba48191908c8434991bbac2';
export const PROMPT_MAX = 20000;
export const INTERVAL_MIN = 10;
export const INTERVAL_MAX = 60;
export const INTERVAL_PRESETS = [10, 30, 60];
// Plain chats (/c/<id>) and chats inside a project (/g/g-p-<id>[-slug]/c/<id>).
export const CHAT_PATH = /^(?:\/g\/g-p-[0-9a-f]{32}(?:-[a-z0-9-]+)?)?\/c\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// The composer turns line breaks into <p> elements, so textContent joins
// paragraphs. Compare rendered text with whitespace collapsed instead.
export const normalizeText = s => String(s ?? '').replace(/\s+/g, ' ').trim();
// What people paste from the address bar: missing scheme, a landing query
// (?model=…), a fragment or a trailing slash. Reduce it to the plain chat URL;
// anything that is still not a chat URL is rejected by validateConfig.
export function normalizeChatUrl(raw) {
  let s = String(raw ?? '').trim();
  if (!s) return s;
  // A URL copied together with a label or sentence: take the chatgpt.com URL.
  const found = s.match(/(?:https?:\/\/)?chatgpt\.com\/[^\s<>"'「」）)]+/i);
  if (found) s = found[0];
  if (/^chatgpt\.com\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (u.origin !== 'https://chatgpt.com') return s;
    return u.origin + u.pathname.replace(/\/+$/, '');
  } catch {
    return s;
  }
}
// Text copied from a ChatGPT post carries the Figma mention as markdown
// ("[$figma](app://connector_…)") and a "\" before every line break. Neither
// becomes a real mention when pasted; the extension selects Figma itself on
// every send, so both are removed from the body.
// What is posted every time: the always-included text, then the body.
export function composeMessage(c) {
  return [cleanPrompt(c?.alwaysText), cleanPrompt(c?.prompt)].filter(t => normalizeText(t)).join('\n');
}
export function cleanPrompt(raw) {
  return String(raw ?? '')
    .replace(/\[\$?figma\]\(app:\/\/connector_[0-9a-z]+\)/gi, '')
    .replace(/^[ \t]*@figma\b[ \t]*/i, '')
    .replace(/[ \t]*\\[ \t]*$/gm, '')
    .replace(/^[ \t]+(?=\S)/, '')
    .replace(/^\s*\n/, '');
}
export function validateConfig(c) {
  if (!c || c.version !== 1) throw Error('CONFIG_INVALID');
  const u = new URL(c.url);
  if (u.origin !== 'https://chatgpt.com' || !CHAT_PATH.test(u.pathname) || u.search || u.hash || u.username || u.password) throw Error('TARGET_INVALID');
  if (c.connector !== CONNECTOR) throw Error('PROMPT_INVALID');
  if (typeof c.prompt !== 'string' || c.alwaysText !== undefined && typeof c.alwaysText !== 'string') throw Error('PROMPT_INVALID');
  // The body may be empty when the always-included text carries the message.
  const message = composeMessage(c);
  if (!normalizeText(message) || message.length > PROMPT_MAX) throw Error('PROMPT_INVALID');
  if (!Number.isInteger(c.intervalMinutes) || c.intervalMinutes < INTERVAL_MIN || c.intervalMinutes > INTERVAL_MAX) throw Error('INTERVAL_INVALID');
  if (c.owner !== 'this-mac' || typeof c.exclusiveOwnerConfirmed !== 'boolean') throw Error('OWNER_INVALID');
  if (c.projectName !== undefined && (typeof c.projectName !== 'string' || c.projectName.length > 40)) throw Error('PROJECT_NAME_INVALID');
  if (c.github != null) {
    const g = c.github;
    if (typeof g.repo !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(g.repo) ||
      typeof g.branch !== 'string' || !/^[A-Za-z0-9_./-]{1,100}$/.test(g.branch) || g.branch.includes('..') ||
      !(g.stopOnPr === null || Number.isSafeInteger(g.stopOnPr) && g.stopOnPr > 0)) throw Error('GITHUB_INVALID');
  }
  if (c.imageQueuePath !== undefined && (!c.github || c.figma !== false || c.freshChat !== true ||
      typeof c.imageQueuePath !== 'string' || !/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.json$/.test(c.imageQueuePath))) throw Error('IMAGE_QUEUE_INVALID');
  if (c.slack != null) {
    const s = c.slack;
    // The token is not part of config. It is stored separately and never reported.
    if ('token' in s || typeof s.enabled !== 'boolean' || typeof s.userId !== 'string' || !/^[UW][A-Z0-9]{6,20}$/.test(s.userId) ||
      !(s.summaryTime === null || typeof s.summaryTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.summaryTime))) throw Error('SLACK_INVALID');
  }
  if (c.asap !== undefined && typeof c.asap !== 'boolean') throw Error('CONFIG_INVALID');
  if (c.figma !== undefined && typeof c.figma !== 'boolean') throw Error('CONFIG_INVALID');
  if (c.freshChat !== undefined && typeof c.freshChat !== 'boolean') throw Error('CONFIG_INVALID');
  if (c.maxEffort !== undefined && typeof c.maxEffort !== 'boolean') throw Error('CONFIG_INVALID');
  if (c.followNewChat !== undefined && typeof c.followNewChat !== 'boolean') throw Error('CONFIG_INVALID');
  if (c.recovery != null && (typeof c.recovery.stopDeadStream !== 'boolean' || c.recovery.clearStaleDraft !== undefined && typeof c.recovery.clearStaleDraft !== 'boolean')) throw Error('CONFIG_INVALID');
  if (c.rollover != null) {
    const r = c.rollover;
    if (typeof r.auto !== 'boolean' || typeof r.closeOldTab !== 'boolean' || typeof r.initialPrompt !== 'string' || r.initialPrompt.length > PROMPT_MAX) throw Error('ROLLOVER_INVALID');
  }
  return c;
}
// Rollover is only defined inside a ChatGPT project: the new chat must be
// created in the same project, never as a plain chat.
export function projectPathOf(url) {
  const m = new URL(url).pathname.match(/^\/g\/(g-p-[0-9a-f]{32})(?:-[a-z0-9-]+)?\/c\//);
  return m ? `/g/${m[1]}/project` : null;
}
export const chatIdOf = url => new URL(url).pathname.match(/\/c\/([0-9a-f-]{36})$/)?.[1] ?? null;
// Monotonic per project: deleting history never brings a number back.
export const chatNumberOf = (counter, history) => Math.max(counter ?? 0, (history?.length ?? 0) + 1);
// "GitHub owner/name / branch" written in the message, so the repository to
// watch does not have to be typed again. Returns null when not found.
export function detectGithub(text) {
  const m = String(text ?? '').match(/GitHub[\s:：]+([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\s*\/\s*([A-Za-z0-9_.\-]+(?:\/[A-Za-z0-9_.\-]+)*?)(?=\s|\/\s|$)/);
  if (m) return {repo: m[1], branch: m[2]};
  // A file link: https://github.com/owner/name/blob/<branch>/path
  const u = String(text ?? '').match(/https:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/(?:blob|tree)\/([A-Za-z0-9_.\-]+)\//);
  return u ? {repo: u[1], branch: u[2]} : null;
}
export const DEFAULT_INITIAL_PROMPT = '【新しいチャットへの引継ぎ】\nこのチャットは前の会話の継続先です。以前の会話が自動で引き継がれたとは仮定しないでください。';
export function buildInitialText({number, config, evidence, fromUrl}) {
  const c = config;
  const parts = [[`#${number}`, nameOf(c)].filter(Boolean).join(' '), (c.rollover?.initialPrompt || DEFAULT_INITIAL_PROMPT).trim()];
  // The commit the extension actually observed is a starting point the next
  // chat can act on. Without one, the block is omitted rather than guessed.
  if (c.github && evidence?.sha && evidence.repo === c.github.repo && evidence.branch === c.github.branch)
    parts.push(['【引継ぎ時点で拡張が確認したGit】', `${c.github.repo} / ${c.github.branch} の最新変更: ${evidence.sha.slice(0, 7)}`, evidence.url,
      'このcommitと、そこから辿れるPR・Issueを起点に現状を確認してください。拡張が機械的に観測した事実で、他者の変更も含みます。案件の完成を意味しません。'].join('\n'));
  parts.push(['【前のチャット（記録用）】', fromUrl,
    'このURLの中身は読めません。人間が履歴を辿るための記録です。判断材料はGitの正本と関連PR・Issueから取ってください。そこに無い決定事項は、前のチャットにしか残っていない可能性があります。その場合は推測で補わず、何が確認できないかを明示して人間に確認してください。'].join('\n'));
  parts.push('【今回の実装継続指示】\n' + c.prompt.trim());
  return parts.join('\n');
}
export const ZERO_OUTPUT_THRESHOLD = 3;
// Posts that landed while the watched branch did not move. A moved branch
// resets the streak before this post is counted.
export function nextZeroOutput(prev, head) {
  const changed = !prev?.sha || prev.sha !== head.sha;
  const count = (changed ? 0 : prev.count ?? 0) + 1;
  const notifiedForSha = changed ? null : prev.notifiedForSha ?? null;
  return {sha: head.sha, count, changed, notifiedForSha, notify: count >= ZERO_OUTPUT_THRESHOLD && notifiedForSha !== head.sha};
}
// The ChatGPT project's name from its URL slug (/g/g-p-<id>-figma-ai-project/…).
export const projectSlugOf = url => { const m = String(url ?? '').match(/\/g\/g-p-[0-9a-f]{32}-([a-z0-9-]+)\//i); return m ? m[1] : ''; };
// Human 2026-12-02: no "案件名なし" in posts. Fall back to the project slug.
export const nameOf = c => c?.projectName || projectSlugOf(c?.url);
export const label = c => [nameOf(c) || '案件名なし', c?.targetName].filter(Boolean).join(' / ');
// Next local HH:MM in Asia/Tokyo after `now`.
export function nextSummaryAt(hhmm, now) {
  const [h, m] = hhmm.split(':').map(Number);
  const jst = 9 * 3600000;
  const day = Math.floor((now + jst) / 86400000) * 86400000 - jst;
  let at = day + (h * 60 + m) * 60000;
  if (at <= now) at += 86400000;
  return at;
}
export function initialState() {
  return {version:1, enabled:false, pending:null, nextDue:null, lastAttempt:null, lastOutputAt:null, sent:0, skipped:0, reason:'NOT_STARTED'};
}
export function validState(s) {
  return !!s && s.version === 1 && typeof s.enabled === 'boolean' &&
    [s.nextDue,s.lastAttempt,s.lastOutputAt].every(v => v === null || Number.isSafeInteger(v) && v >= 0) &&
    (s.pending === null || typeof s.pending === 'string' && s.pending.length > 0) &&
    [s.sent,s.skipped].every(v => Number.isSafeInteger(v) && v >= 0) && typeof s.reason === 'string';
}
// A missing alarm is recreated from the saved deadline. Pushing it to
// now + interval on every worker wake-up postponed sends indefinitely.
export function recoveredDue(s, now, intervalMinutes) {
  return s.nextDue ?? now + intervalMinutes * 60000;
}
export function gate(c, s, now, manual) {
  validateConfig(c);
  if (!validState(s)) return 'STATE_INVALID';
  if (s.pending) return 'RESULT_UNKNOWN';
  if (!manual && !s.enabled) return 'DISABLED';
  if (!c.exclusiveOwnerConfirmed) return 'OWNER_UNCONFIRMED';
  if (s.lastAttempt !== null && now < s.lastAttempt) return 'CLOCK_ROLLBACK';
  // Manual run never bypasses the cooldown, including after an uncertain result.
  if (s.nextDue !== null && now < s.nextDue) return 'NOT_DUE';
  return 'READY';
}
