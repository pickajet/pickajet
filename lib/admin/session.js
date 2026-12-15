// Signed-in sessions for the dashboard: an encrypted, HTTP-only cookie holding the editor's GitHub
// details and their GitHub token. The token is used to save changes as that person.
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { SESSION_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, LOCAL_MODE, LEADS_USERS } from './config.js';
import { github } from './github.js';

const COOKIE = 'pj_admin';
const MAX_AGE = 60 * 60 * 24 * 14; // two weeks; the GitHub token itself is refreshed as needed
const RECHECK = 60 * 60 * 1000; // how often we ask GitHub whether this person may still edit the site

function key() {
  if (!SESSION_SECRET) throw new Error('ADMIN_SECRET (or KEYSTATIC_SECRET) is not set');
  return crypto.createHash('sha256').update(SESSION_SECRET).digest();
}

export function seal(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url');
}

export function unseal(token) {
  try {
    const buf = Buffer.from(String(token), 'base64url');
    const d = crypto.createDecipheriv('aes-256-gcm', key(), buf.subarray(0, 12));
    d.setAuthTag(buf.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8'));
  } catch {
    return null;
  }
}

const LOCAL_SESSION = { login: 'local', name: 'Local editor', avatar: '', local: true, admin: true };

async function refresh(s) {
  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: s.refreshToken }),
  });
  const j = await res.json().catch(() => ({}));
  if (!j.access_token) return null;
  return { ...s, token: j.access_token, refreshToken: j.refresh_token || s.refreshToken, expires: j.expires_in ? Date.now() + j.expires_in * 1000 : 0 };
}

// The current editor, or null. Refreshes an expired GitHub token when it can.
export async function getSession() {
  if (LOCAL_MODE) return LOCAL_SESSION;
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  let s = unseal(raw);
  if (!s || !s.token) return null;
  if (s.expires && s.expires < Date.now() + 60_000) {
    if (!s.refreshToken) return null;
    s = await refresh(s);
    if (!s) return null;
    try { await setSession(s); } catch { /* cookies can't be set while rendering a page; the API routes will */ }
  }
  // Someone taken off the repository loses the dashboard (and the leads) within the hour, not when their
  // two-week cookie runs out. A sign-in from before this check existed has no time stamp, so it is checked now.
  // A sign-in from before owner rights were recorded has no `admin` flag, so it is checked now as well.
  if (!s.checked || s.admin === undefined || Date.now() - s.checked > RECHECK) {
    let ok = null, acc = null;
    try { acc = await github(s.token).access(); ok = acc.write; }
    catch (e) { ok = e && [401, 403, 404].includes(e.status) ? false : null; } // GitHub unreachable: neither pass nor fail, ask again next time
    if (ok === false) { try { jar.delete(COOKIE); } catch { /* not settable while rendering a page */ } return null; }
    if (ok === true) { s = { ...s, checked: Date.now(), admin: acc.admin }; try { await setSession(s); } catch { /* as above */ } }
  }
  return s;
}

export async function setSession(s) {
  const jar = await cookies();
  jar.set(COOKIE, seal(s), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

// Leads are for the repository owner and the usernames listed in ADMIN_LEADS_USERS. When in doubt, no.
export function canSeeLeads(s) {
  return !!s && (!!s.local || s.admin === true || LEADS_USERS.includes(String(s.login || '').toLowerCase()));
}

export function publicUser(s) {
  return s ? { login: s.login, name: s.name || s.login, avatar: s.avatar || '', local: !!s.local, leads: canSeeLeads(s) } : null;
}
