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
export function validateConfig(c) {
  if (!c || c.version !== 1) throw Error('CONFIG_INVALID');
  const u = new URL(c.url);
  if (u.origin !== 'https://chatgpt.com' || !CHAT_PATH.test(u.pathname) || u.search || u.hash || u.username || u.password) throw Error('TARGET_INVALID');
  if (c.connector !== CONNECTOR) throw Error('PROMPT_INVALID');
  if (typeof c.prompt !== 'string' || !normalizeText(c.prompt) || c.prompt.length > PROMPT_MAX) throw Error('PROMPT_INVALID');
  if (!Number.isInteger(c.intervalMinutes) || c.intervalMinutes < INTERVAL_MIN || c.intervalMinutes > INTERVAL_MAX) throw Error('INTERVAL_INVALID');
  if (c.owner !== 'this-mac' || typeof c.exclusiveOwnerConfirmed !== 'boolean') throw Error('OWNER_INVALID');
  if (c.projectName !== undefined && (typeof c.projectName !== 'string' || c.projectName.length > 40)) throw Error('PROJECT_NAME_INVALID');
  if (c.github != null) {
    const g = c.github;
    if (typeof g.repo !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(g.repo) ||
      typeof g.branch !== 'string' || !/^[A-Za-z0-9_./-]{1,100}$/.test(g.branch) || g.branch.includes('..') ||
      !(g.stopOnPr === null || Number.isSafeInteger(g.stopOnPr) && g.stopOnPr > 0)) throw Error('GITHUB_INVALID');
  }
  if (c.slack != null) {
    const s = c.slack;
    // The token is not part of config. It is stored separately and never reported.
    if ('token' in s || typeof s.enabled !== 'boolean' || typeof s.userId !== 'string' || !/^[UW][A-Z0-9]{6,20}$/.test(s.userId) ||
      !(s.summaryTime === null || typeof s.summaryTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.summaryTime))) throw Error('SLACK_INVALID');
  }
  return c;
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
export const label = c => [c?.projectName || '案件名なし', c?.targetName].filter(Boolean).join(' / ');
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
