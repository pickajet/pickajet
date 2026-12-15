'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { Icon, api, useData, useUI, Loading, ErrorNote, ago, fmtDate } from './ui';

export const LEAD_TONE = { new: 'info', contacted: 'plain', qualified: 'warn', proposal: 'warn', won: 'ok', lost: 'plain', spam: 'bad' };
const SOURCE = { estimate: 'Charter estimate', quote: 'Flight request', contact: 'Enquiry', whatsapp: 'WhatsApp' };

function NotSetUp() {
  return (
    <div className="pa-card"><div className="pa-card-b">
      <div className="pa-note warn"><Icon name="info" /><div><b style={{ fontWeight: 400 }}>The leads inbox isn’t connected yet.</b> Until it is, enquiries from the website are only sent by email (if email is set up). Connecting takes about two minutes in Vercel: <a href="/admin/settings">see the steps in Settings</a>.</div></div>
    </div></div>
  );
}

export function LeadsList() {
  const { data, error, loading, reload } = useData('/api/admin/leads');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('open');
  const [source, setSource] = useState('all');
  useEffect(() => { const s = new URLSearchParams(window.location.search).get('status'); if (s) setStatus(s); }, []);
  const leads = data?.leads || [];
  const OPEN = ['new', 'contacted', 'qualified', 'proposal'];
  const shown = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    return leads.filter((l) => {
      if (status === 'open' && !OPEN.includes(l.status)) return false;
      if (status !== 'open' && status !== 'all' && l.status !== status) return false;
      if (source !== 'all' && l.source !== source) return false;
      const hay = `${l.name} ${l.email} ${l.phone} ${l.subject} ${l.message} ${Object.values(l.details || {}).join(' ')}`.toLowerCase();
      return w.every((x) => hay.includes(x));
    });
  }, [leads, q, status, source]);
  const count = (s) => (s === 'all' ? leads.length : s === 'open' ? leads.filter((l) => OPEN.includes(l.status)).length : leads.filter((l) => l.status === s).length);
  return (
    <div className="pa-page">
      <div className="pa-head">
        <div><h1>Leads</h1><p>Every enquiry and charter estimate from the website.</p></div>
        {data?.configured ? <div className="pa-actions"><a className="pa-btn ghost" href="/api/admin/leads/export"><Icon name="download" />Export CSV</a></div> : null}
      </div>
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {loading && !data ? <Loading rows={6} /> : null}
      {data && !data.configured ? <NotSetUp /> : null}
      {data?.configured ? (
        <>
          <div className="pa-toolbar">
            <div className="pa-seg" role="group" aria-label="Status">
              {[['open', 'Open'], ['new', 'New'], ['won', 'Won'], ['lost', 'Lost'], ['spam', 'Spam'], ['all', 'All']].map(([v, l]) => (
                <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(v)}>{l} {count(v)}</button>
              ))}
            </div>
          </div>
          <div className="pa-toolbar">
            <label className="pa-search"><Icon name="search" /><input className="pa-input" type="search" placeholder="Search names, emails, routes, messages" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search leads" /></label>
            <select className="pa-select" value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source"><option value="all">All sources</option><option value="quote">Flight requests</option><option value="estimate">Charter estimates</option><option value="contact">Enquiries</option></select>
          </div>
          <div className="pa-card" style={{ overflow: 'hidden' }}>
            {shown.length ? (
              <table className="pa-table">
                <thead><tr><th>Name</th><th>About</th><th>Status</th><th className="pa-hide-m">Received</th></tr></thead>
                <tbody>
                  {shown.map((l) => (
                    <tr key={l.id} onClick={() => { window.location.href = `/admin/leads/${l.id}`; }}>
                      <td><a className="pa-t" href={`/admin/leads/${l.id}`} style={{ textDecoration: 'none', fontWeight: l.status === 'new' ? 800 : 400 }} onClick={(e) => e.stopPropagation()}>{l.name}</a><div className="pa-sub">{l.email}{l.phone ? ` · ${l.phone}` : ''}</div></td>
                      <td><div style={{ fontSize: 14 }}>{(l.source === 'estimate' || l.source === 'quote') ? (l.details?.route || 'Charter estimate') : (l.subject || 'Enquiry')}</div><div className="pa-sub">{SOURCE[l.source] || l.source}{l.details?.estimate ? ` · ${l.details.estimate}` : ''}{l.details?.date ? ` · ${l.details.date}` : ''}</div></td>
                      <td><span className={'pa-badge ' + (LEAD_TONE[l.status] || 'plain')}>{(data.statuses.find((s) => s.value === l.status) || {}).label || l.status}</span>{l.followUp ? <div className="pa-sub" style={{ marginTop: 4 }}>Follow up {fmtDate(l.followUp)}</div> : null}</td>
                      <td className="pa-hide-m pa-muted pa-nowrap">{ago(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div className="pa-empty"><b>{leads.length ? 'Nothing matches' : 'No leads yet'}</b>{leads.length ? 'Try another filter.' : 'New enquiries and estimates will appear here as they arrive.'}</div>}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function LeadDetail({ id }) {
  const { toast, confirm } = useUI();
  const { data, error, loading, setData } = useData(`/api/admin/leads/${id}`);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const patch = async (body, msg) => {
    setBusy(true);
    try { const r = await api(`/api/admin/leads/${id}`, { method: 'PATCH', body }); setData((d) => ({ ...d, lead: r.lead })); if (msg) toast(msg); } catch (e) { toast(e.message, 'bad'); }
    setBusy(false);
  };
  if (loading && !data) return <div className="pa-page"><Loading rows={6} /></div>;
  if (error) return <div className="pa-page"><ErrorNote error={error} /></div>;
  const l = data.lead; const d = l.details || {};
  const first = (l.name || '').split(' ')[0];
  const about = (l.source === 'estimate' || l.source === 'quote') ? `your ${l.source === 'quote' ? 'flight request' : 'charter estimate'}${d.route ? ` for ${d.route}` : ''}` : (l.subject ? `your enquiry about ${l.subject.toLowerCase()}` : 'your enquiry');
  const mail = `mailto:${l.email}?subject=${encodeURIComponent(`Pickajet: ${(l.source === 'estimate' || l.source === 'quote') ? `your flight ${d.route || ''}` : (l.subject || 'your enquiry')}`.trim())}&body=${encodeURIComponent(`Dear ${first},\n\nThank you for ${about}.\n\n\n\nKind regards,\n\nPickajet\n${l.source === 'estimate' || l.subject === 'Charter request' ? 'sales' : 'advisory'}@pickajet.com · +356 7900 1629`)}`;
  const digits = String(l.phone || '').replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/^\+/, '');
  const wa = digits.length >= 8 ? `https://wa.me/${digits}?text=${encodeURIComponent(`Hello ${first}, this is Pickajet, following up on ${about}.`)}` : '';
  const rows = [
    ['Email', l.email ? <a href={`mailto:${l.email}`}>{l.email}</a> : ''], ['Phone', l.phone ? <a href={`tel:${l.phone}`}>{l.phone}</a> : ''],
    ['About', l.subject], ['Route', d.route], ['Date', [d.date, d.time].filter(Boolean).join(', ')], ['Return', [d.returnDate, d.returnTime].filter(Boolean).join(', ')], ['Passengers', d.passengers], ['Aircraft', d.aircraft], ['Flight time', d.flightTime],
    ['Estimate', d.estimate], ['Budget', d.budget], ['Pets', d.pets], ['Client type', d.clientType], ['Lead quality', l.quality ? `${l.quality.rank}: ${(l.quality.why || []).join(', ')}` : ''], ['Page', l.page], ['Accepted policies', l.consent && l.consent.at ? new Date(l.consent.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''], ['Campaign', Object.entries(l.utm || {}).map(([k, v]) => `${k}: ${v}`).join(', ')],
  ].filter(([, v]) => v);
  const timeline = [...(l.history || []).map((h) => ({ ...h, kind: 'event' })), ...(l.notes || []).map((n) => ({ ...n, kind: 'note' }))].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="pa-page">
      <div className="pa-crumb"><a href="/admin/leads">Leads</a> / {l.name}</div>
      <div className="pa-head">
        <div><h1>{l.name}</h1><p>{SOURCE[l.source] || 'Enquiry'} · received {fmtDate(l.createdAt, true)}</p></div>
        <div className="pa-actions">
          <select className="pa-select" value={l.status} disabled={busy} onChange={(e) => patch({ status: e.target.value }, 'Status updated.')} aria-label="Status" style={{ width: 'auto' }}>
            {data.statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>
      <div className="pa-lead-grid">
        <div className="pa-grid" style={{ gap: 20 }}>
          <section className="pa-card">
            <div className="pa-card-h"><h2>Reply</h2></div>
            <div className="pa-card-b">
              <div className="pa-quick">
                <a className="pa-btn" href={mail} onClick={() => { if (l.status === 'new') patch({ status: 'contacted' }); }}><Icon name="mail" />Email</a>
                {wa ? <a className="pa-btn ghost" href={wa} target="_blank" rel="noopener" onClick={() => { if (l.status === 'new') patch({ status: 'contacted' }); }}><Icon name="whatsapp" />WhatsApp</a> : <span className="pa-btn ghost" aria-disabled="true" style={{ opacity: 0.5 }}>No phone</span>}
                {l.phone ? <a className="pa-btn ghost" href={`tel:${l.phone}`}><Icon name="phone" />Call</a> : null}
              </div>
              <p className="pa-small pa-muted" style={{ margin: '10px 0 0' }}>Opens a reply with a greeting filled in. A new lead is marked Contacted when you reply.</p>
            </div>
          </section>
          {l.message ? <section className="pa-card"><div className="pa-card-h"><h2>Message</h2></div><div className="pa-card-b"><div className="pa-msg">{l.message}</div></div></section> : null}
          <section className="pa-card">
            <div className="pa-card-h"><h2>Details</h2></div>
            <div className="pa-card-b"><dl className="pa-kv">{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl></div>
          </section>
        </div>
        <div className="pa-grid" style={{ gap: 20 }}>
          <section className="pa-card">
            <div className="pa-card-h"><h2>Follow-up</h2></div>
            <div className="pa-card-b" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label className="pa-field"><span>Looked after by</span><input className="pa-input" defaultValue={l.owner || ''} placeholder="e.g. Andrea" onBlur={(e) => { if (e.target.value !== (l.owner || '')) patch({ owner: e.target.value }, 'Saved.'); }} /></label>
              <label className="pa-field"><span>Follow up on</span><input className="pa-input" type="date" value={l.followUp || ''} onChange={(e) => patch({ followUp: e.target.value }, e.target.value ? 'Follow-up date set.' : 'Follow-up cleared.')} /></label>
            </div>
          </section>
          <section className="pa-card">
            <div className="pa-card-h"><h2>folk CRM</h2></div>
            <div className="pa-card-b" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p className="pa-small" style={{ margin: 0 }}>{l.folk ? l.folk.message : 'Not sent to folk yet.'}</p>
              {!l.folk || !['created', 'exists'].includes(l.folk.status) || ((l.source === 'quote' || l.source === 'contact') && !l.folk.dealId) ? <button className="pa-btn ghost" type="button" disabled={busy} onClick={() => patch({ folk: 'send' }, 'Sent to folk.')} style={{ alignSelf: 'flex-start' }}>{l.folk && ['created', 'exists'].includes(l.folk.status) ? 'Create the deal in folk' : 'Send to folk'}</button> : null}
              <p className="pa-small pa-muted" style={{ margin: 0 }}>A contact is created once; later requests are added to the same record.</p>
            </div>
          </section>
          <section className="pa-card">
            <div className="pa-card-h"><h2>Notes &amp; history</h2></div>
            <div className="pa-card-b">
              <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) { patch({ note }, 'Note added.'); setNote(''); } }} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
                <textarea className="pa-textarea" rows={3} value={note} placeholder="Add a note: a call, a quote sent, next steps…" onChange={(e) => setNote(e.target.value)} aria-label="New note" />
                <button className="pa-btn" type="submit" disabled={busy || !note.trim()} style={{ alignSelf: 'flex-end' }}>Add note</button>
              </form>
              <ul className="pa-timeline">
                {timeline.map((t, i) => <li key={i} className={t.kind}><div className="m">{t.by} · {fmtDate(t.at, true)}</div><div className="x">{t.text}</div></li>)}
              </ul>
            </div>
          </section>
          <button type="button" className="pa-btn danger" onClick={async () => {
            if (!(await confirm({ title: 'Delete this lead?', text: 'Their details and notes will be removed permanently. Use this when someone asks for their data to be deleted.', ok: 'Delete', danger: true }))) return;
            try { await api(`/api/admin/leads/${id}`, { method: 'DELETE' }); toast('Lead deleted.'); setTimeout(() => { window.location.href = '/admin/leads'; }, 500); } catch (e) { toast(e.message, 'bad'); }
          }}><Icon name="trash" />Delete lead</button>
        </div>
      </div>
    </div>
  );
}

