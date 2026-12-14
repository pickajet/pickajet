// GitHub sign-in for the dashboard, through the "Pickajet Editor" GitHub App.
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, CALLBACK_PATH, REPO } from './config.js';
import { setSession } from './session.js';
import { github } from './github.js';

const STATE = 'pj_admin_state';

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
  const state = crypto.randomBytes(16).toString('hex');
  const jar = await cookies();
  jar.set(STATE, JSON.stringify({ state, next: next.startsWith('/admin') ? next : '/admin' }), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 600 });
  const u = new URL('https://github.com/login/oauth/authorize');
  u.searchParams.set('client_id', GITHUB_CLIENT_ID);
  u.searchParams.set('redirect_uri', origin(req) + CALLBACK_PATH);
  u.searchParams.set('state', state);
  return NextResponse.redirect(u);
}

export async function finishLogin(req) {
  const url = new URL(req.url);
  const jar = await cookies();
  let saved = {};
  try { saved = JSON.parse(jar.get(STATE)?.value || '{}'); } catch { saved = {}; }
  jar.delete(STATE);
  if (!url.searchParams.get('code') || !saved.state || saved.state !== url.searchParams.get('state')) return back(req, '/admin?error=state');

  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, code: url.searchParams.get('code'), redirect_uri: origin(req) + CALLBACK_PATH }),
  });
  const tok = await res.json().catch(() => ({}));
  if (!tok.access_token) return back(req, '/admin?error=token');

  const gh = github(tok.access_token);
  const me = await fetch('https://api.github.com/user', { headers: { Authorization: `Bearer ${tok.access_token}`, Accept: 'application/vnd.github+json' } }).then((r) => r.json()).catch(() => ({}));
  let ok = false;
  try { ok = await gh.canWrite(); } catch { ok = false; }
  if (!ok) return back(req, `/admin?error=access&repo=${encodeURIComponent(REPO)}&user=${encodeURIComponent(me.login || '')}`);

  await setSession({
    login: me.login, name: me.name || me.login, avatar: me.avatar_url || '',
    token: tok.access_token, refreshToken: tok.refresh_token || '',
    expires: tok.expires_in ? Date.now() + tok.expires_in * 1000 : 0,
  });
  return back(req, saved.next || '/admin');
}
