// GitHub sign-in for the dashboard, through the "Pickajet Editor" GitHub App.
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, REPO, SESSION_SECRET } from './config.js';
import { setSession } from './session.js';
import { github } from './github.js';

const STATE = 'pj_admin_state';

// The sign-in "state" is signed, so it can be checked even if GitHub returns to a different address of the site
// (GitHub uses the callback URL saved in the GitHub App; we don't send one, so the two can never disagree).
const sign = (v) => crypto.createHmac('sha256', String(SESSION_SECRET || '')).update(v).digest('base64url');
function makeState(next) {
  const v = Buffer.from(JSON.stringify({ n: crypto.randomBytes(12).toString('hex'), t: Date.now(), next })).toString('base64url');
  return `${v}.${sign(v)}`;
}
function readState(state) {
  const [v, mac] = String(state || '').split('.');
  if (!v || !mac || !SESSION_SECRET) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(v));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const d = JSON.parse(Buffer.from(v, 'base64url').toString('utf8')); return Date.now() - d.t < 15 * 60 * 1000 ? d : null; } catch { return null; }
}

function origin(req) {
  const h = req.headers;
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || (host && host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

function back(req, path) { return NextResponse.redirect(new URL(path, origin(req))); }

export async function startLogin(req) {
  if (!GITHUB_CLIENT_ID) return back(req, '/admin?error=setup');
  const next = new URL(req.url).searchParams.get('next') || '/admin';
  if (!SESSION_SECRET) return back(req, '/admin?error=setup');
  const state = makeState(next.startsWith('/admin') ? next : '/admin');
  const jar = await cookies();
  jar.set(STATE, state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 900 });
  const u = new URL('https://github.com/login/oauth/authorize');
  u.searchParams.set('client_id', GITHUB_CLIENT_ID);
  u.searchParams.set('state', state);
  return NextResponse.redirect(u);
}

export async function finishLogin(req) {
  const url = new URL(req.url);
  const jar = await cookies();
  const cookieState = jar.get(STATE)?.value;
  jar.delete(STATE);
  const state = url.searchParams.get('state');
  const saved = readState(state);
  // Signed and recent; and if this browser started the sign-in here, it must be the same one.
  if (!url.searchParams.get('code') || !saved || (cookieState && cookieState !== state)) return back(req, '/admin?error=state');

  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, code: url.searchParams.get('code') }),
  });
  const tok = await res.json().catch(() => ({}));
  if (!tok.access_token) return back(req, '/admin?error=token');

  const gh = github(tok.access_token);
  const me = await fetch('https://api.github.com/user', { headers: { Authorization: `Bearer ${tok.access_token}`, Accept: 'application/vnd.github+json' } }).then((r) => r.json()).catch(() => ({}));
  let ok = false, isAdmin = false;
  try { const acc = await gh.access(); ok = acc.write; isAdmin = acc.admin; } catch { ok = false; }
  if (!ok) return back(req, `/admin?error=access&repo=${encodeURIComponent(REPO)}&user=${encodeURIComponent(me.login || '')}`);

  await setSession({
    login: me.login, name: me.name || me.login, avatar: me.avatar_url || '',
    token: tok.access_token, refreshToken: tok.refresh_token || '',
    expires: tok.expires_in ? Date.now() + tok.expires_in * 1000 : 0,
    checked: Date.now(), admin: isAdmin,
  });
  return back(req, saved.next || '/admin');
}
