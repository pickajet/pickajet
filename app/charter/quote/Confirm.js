"use client";
import { useState } from 'react';

// The one button on /charter/quote: sends the flight request for the estimate in the link.
export default function Confirm({ id, token }) {
  const [state, setState] = useState('idle'); // idle | busy | sent | error
  const [msg, setMsg] = useState('');
  async function send() {
    if (state === 'busy') return;
    setState('busy'); setMsg('');
    try {
      const r = await fetch('/api/leads/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, t: token }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) setState('sent'); else { setState('error'); setMsg(j.error || 'We could not send that. Please try again, or message us on WhatsApp.'); }
    } catch (e) { setState('error'); setMsg('We could not send that. Please try again, or message us on WhatsApp.'); }
  }
  if (state === 'sent') {
    return (
      <div role="status" style={{ marginTop: 36, borderTop: '2px solid #D4B668', paddingTop: 22, maxWidth: 620 }}>
        <p style={{ margin: 0, fontSize: 24, lineHeight: 1.3 }}>Flight request sent.</p>
        <p style={{ margin: '10px 0 0', fontSize: 17, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)' }}>We are checking availability with licensed operators and will come back to you with options within 24 hours.</p>
      </div>
    );
  }
  return (
    <div style={{ marginTop: 36 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <button type="button" className="pj-btn-light" onClick={send} disabled={state === 'busy'} style={{ font: 'inherit', fontSize: 16, cursor: state === 'busy' ? 'progress' : 'pointer' }}>{state === 'busy' ? 'Sending…' : 'Request my exact quote'}</button>
        <a href="/charter#estimate" style={{ color: '#FFFFFF', fontSize: 16, textUnderlineOffset: 4 }}>Change the trip</a>
      </div>
      {state === 'error' ? <p role="alert" style={{ margin: '16px 0 0', fontSize: 15, color: '#F3C9C0', maxWidth: 560 }}>{msg} <a href="https://wa.me/35679001629" style={{ color: '#FFFFFF' }}>WhatsApp +356 7900 1629</a></p> : null}
    </div>
  );
}
