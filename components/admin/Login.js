'use client';
import { useEffect, useState } from 'react';
import { Icon } from './ui';

const MESSAGES = {
  access: (q) => `The GitHub account ${q.get('user') ? '@' + q.get('user') + ' ' : ''}doesn’t have permission to edit ${q.get('repo') || 'the website'}. Ask the owner to add you as a collaborator with write access, then sign in again.`,
  state: () => 'The sign-in took too long or was interrupted. Please try again.',
  token: () => 'GitHub didn’t confirm the sign-in. Please try again.',
  setup: () => 'Sign-in isn’t set up yet: the GitHub app keys are missing in Vercel. See the setup notes in the repo’s README.',
};

export default function Login({ configured }) {
  const [msg, setMsg] = useState('');
  const [next, setNext] = useState('/admin');
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const e = q.get('error');
    if (e && MESSAGES[e]) setMsg(MESSAGES[e](q));
    else if (q.get('expired')) setMsg('Your session ended. Please sign in again.');
    const p = window.location.pathname;
    if (p.startsWith('/admin') && p !== '/admin') setNext(p);
  }, []);
  return (
    <div className="pa pa-login">
      <div className="pa-login-art">
        <b>Pickajet</b>
        <div>
          <h2>Publish articles, manage case studies and follow up every lead.</h2>
          <p>The Pickajet website dashboard.</p>
        </div>
      </div>
      <div className="pa-login-form">
        <div className="pa-login-box">
          <h1>Sign in</h1>
          <p>Use the GitHub account that has access to the Pickajet website.</p>
          {msg ? <div className="pa-note warn" style={{ marginBottom: 16 }}><Icon name="alert" /><span>{msg}</span></div> : null}
          {configured ? (
            <a className="pa-btn" href={`/api/admin/auth/login?next=${encodeURIComponent(next)}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.3 1.9 1.3 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z" /></svg>
              Sign in with GitHub
            </a>
          ) : <div className="pa-note bad"><Icon name="alert" /><span>{MESSAGES.setup()}</span></div>}
          <p className="pa-small" style={{ marginTop: 20 }}>No account yet? Ask Andrea to add your GitHub account to the website.</p>
        </div>
      </div>
    </div>
  );
}
