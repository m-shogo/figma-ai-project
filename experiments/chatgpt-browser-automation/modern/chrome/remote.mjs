// Outbound calls are limited to Slack (stop / summary notices) and the public
// GitHub API (observed commit evidence). The Slack token is read from
// storage.local by the caller and is never returned, logged or reported.
export const SLACK_ORIGIN = 'https://slack.com/*';
export const GITHUB_ORIGIN = 'https://api.github.com/*';
const TIMEOUT_MS = 10000;

async function call(url, init = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {...init, signal: controller.signal});
    let body = null;
    try { body = await response.json(); } catch { body = null; }
    return {status: response.status, body};
  } finally {
    clearTimeout(timer);
  }
}

// Separate "no permission" from "network" from "Slack said no": each needs a
// different human action, and a missing permission looks like a network error.
export async function postSlack({token, userId, text}) {
  if (!token || !userId) return {status: 'NOT_CONFIGURED', stage: 'SETTINGS'};
  if (!await chrome.permissions.contains({origins: [SLACK_ORIGIN]})) return {status: 'PERMISSION_MISSING', stage: 'SETTINGS'};
  const headers = {'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json; charset=utf-8'};
  let stage = 'OPEN_DM';
  try {
    const opened = await call('https://slack.com/api/conversations.open', {method: 'POST', headers, body: JSON.stringify({users: userId})});
    if (!opened.body?.ok || !opened.body.channel?.id) return {status: 'SLACK_ERROR', stage, error: String(opened.body?.error ?? `HTTP_${opened.status}`).slice(0, 60)};
    stage = 'POST_MESSAGE';
    const posted = await call('https://slack.com/api/chat.postMessage', {method: 'POST', headers, body: JSON.stringify({channel: opened.body.channel.id, text, unfurl_links: false})});
    if (!posted.body?.ok) return {status: 'SLACK_ERROR', stage, error: String(posted.body?.error ?? `HTTP_${posted.status}`).slice(0, 60)};
    // Accepted by Slack. Push delivery to the phone is not observable here.
    return {status: 'ACCEPTED', stage};
  } catch {
    return {status: 'NETWORK_OR_RESPONSE_ERROR', stage};
  }
}

const gh = path => call(`https://api.github.com${path}`, {headers: {'Accept': 'application/vnd.github+json'}});
const segment = s => s.split('/').map(encodeURIComponent).join('/');

export async function fetchBranchHead({repo, branch}) {
  if (!await chrome.permissions.contains({origins: [GITHUB_ORIGIN]})) return {status: 'PERMISSION_MISSING'};
  try {
    const r = await gh(`/repos/${segment(repo)}/commits/${segment(branch)}`);
    if (r.status !== 200 || typeof r.body?.sha !== 'string') return {status: 'GITHUB_ERROR', error: `HTTP_${r.status}`};
    return {status: 'OK', sha: r.body.sha, url: r.body.html_url ?? `https://github.com/${repo}/commit/${r.body.sha}`, committedAt: r.body.commit?.committer?.date ?? null};
  } catch {
    return {status: 'NETWORK_OR_RESPONSE_ERROR'};
  }
}

export async function fetchImageQueue({repo, branch}, path) {
  if (!await chrome.permissions.contains({origins: [GITHUB_ORIGIN]})) return null;
  try {
    const {status, body} = await gh(`/repos/${segment(repo)}/contents/${segment(path)}?ref=${encodeURIComponent(branch)}`);
    // The contents API inlines files up to 1 MB. The old 150000-character cap on
    // the base64 text silently turned a grown queue into "unavailable" (2026-12-09).
    if (status !== 200 || body?.encoding !== 'base64' || typeof body.content !== 'string' || !(body.size > 0) || body.size > 1000000) return null;
    const bytes = Uint8Array.from(atob(body.content.replace(/\s/g, '')), char => char.charCodeAt(0));
    const queue = JSON.parse(new TextDecoder().decode(bytes));
    return queue.executionScope === 'candidate-only' && Array.isArray(queue.assets) ? queue.assets : null;
  } catch {
    return null;
  }
}

// A small binary file from the same repository (a reference image for the
// image queue). Only the contents API's inline base64 (files up to 1 MB).
export async function fetchRepoFile({repo, branch}, path, maxBytes = 1000000) {
  if (!await chrome.permissions.contains({origins: [GITHUB_ORIGIN]})) return null;
  try {
    const {status, body} = await gh(`/repos/${segment(repo)}/contents/${segment(path)}?ref=${encodeURIComponent(branch)}`);
    if (status !== 200 || body?.type !== 'file' || body.encoding !== 'base64' || typeof body.content !== 'string' || !(body.size > 0) || body.size > maxBytes) return null;
    return {base64: body.content.replace(/\s/g, ''), size: body.size};
  } catch {
    return null;
  }
}

export async function fetchPullState({repo, number}) {
  if (!await chrome.permissions.contains({origins: [GITHUB_ORIGIN]})) return {status: 'PERMISSION_MISSING'};
  try {
    const r = await gh(`/repos/${segment(repo)}/pulls/${number}`);
    if (r.status !== 200 || typeof r.body?.state !== 'string') return {status: 'GITHUB_ERROR', error: `HTTP_${r.status}`};
    return {status: 'OK', merged: r.body.merged === true, state: r.body.state, url: r.body.html_url ?? null};
  } catch {
    return {status: 'NETWORK_OR_RESPONSE_ERROR'};
  }
}

// Latest update among pull requests into the watched branch. Work often shows
// up as PR updates long before the branch moves (observed 2026-12-02/03).
export async function fetchLatestPullActivity({repo, branch}) {
  if (!await chrome.permissions.contains({origins: [GITHUB_ORIGIN]})) return {status: 'PERMISSION_MISSING'};
  try {
    const r = await gh(`/repos/${segment(repo)}/pulls?state=all&base=${encodeURIComponent(branch)}&sort=updated&direction=desc&per_page=1`);
    if (r.status !== 200 || !Array.isArray(r.body)) return {status: 'GITHUB_ERROR', error: `HTTP_${r.status}`};
    return {status: 'OK', updatedAt: r.body[0]?.updated_at ?? null, number: r.body[0]?.number ?? null};
  } catch {
    return {status: 'NETWORK_OR_RESPONSE_ERROR'};
  }
}
