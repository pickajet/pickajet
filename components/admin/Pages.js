'use client';
import { useEffect, useState } from 'react';
import RichEditor from './RichEditor';
import { Icon, api, useData, useUI, Loading, ErrorNote } from './ui';
import { usePublishing, PublishBar } from './PostEditor';

export function PagesList() {
  const { data, error, loading, reload } = useData('/api/admin/pages');
  return (
    <div className="pa-page">
      <div className="pa-head"><div><h1>Legal pages</h1><p>The privacy policy, terms and regulatory disclosures linked in every footer.</p></div></div>
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {loading && !data ? <Loading rows={3} /> : null}
      {data ? (
        <div className="pa-card">
          <ul className="pa-list">
            {data.pages.map((p) => (
              <li key={p.slug}>
                <a className="pa-grow" href={`/admin/pages/${p.slug}`}><div className="pa-t">{p.data.title}</div><div className="pa-small pa-muted">pickajet.com/{p.slug}{p.data.updated ? ` · last updated ${p.data.updated}` : ''}</div></a>
                <a className="pa-btn sm ghost" href={`/${p.slug}`} target="_blank" rel="noopener">View <Icon name="external" size={14} /></a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="pa-note" style={{ marginTop: 20 }}><Icon name="info" /><span>Legal wording should be checked by Pickajet’s lawyer before it’s changed. Remember to update “Last updated” when you do.</span></div>
    </div>
  );
}

export function PageEditor({ slug }) {
  const { toast } = useUI();
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [key, setKey] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pub, startPub, clearPub] = usePublishing();
  const [local, setLocal] = useState(false);
  useEffect(() => {
    api('/api/admin/me').then((d) => setLocal(!!d.user?.local)).catch(() => {});
    api(`/api/admin/pages/${slug}`).then((p) => { setState(p); setKey((k) => k + 1); }).catch((e) => setError(e.message));
  }, [slug]);
  useEffect(() => {
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);
  if (error) return <div className="pa-page"><ErrorNote error={error} /></div>;
  if (!state) return <div className="pa-page"><Loading rows={5} /></div>;
  const set = (k, v) => { setState((s) => ({ ...s, data: { ...s.data, [k]: v } })); setDirty(true); };
  const save = async () => {
    setSaving(true);
    try { const r = await api(`/api/admin/pages/${slug}`, { method: 'PUT', body: { data: state.data, body: state.body } }); setDirty(false); startPub(r.sha, `/${slug}`, local); toast('Saved. Publishing now.'); }
    catch (e) { toast(e.message, 'bad'); }
    setSaving(false);
  };
  return (
    <>
      <PublishBar pub={saving ? { state: 'saving' } : pub} onClose={clearPub} />
      <div className="pa-page">
        <div className="pa-crumb"><a href="/admin/pages">Legal pages</a> / {state.data.title}</div>
        <div className="pa-editor">
          <div className="pa-editor-main">
            <input className="pa-title-input" value={state.data.title || ''} onChange={(e) => set('title', e.target.value)} aria-label="Title" />
            <div className="pa-slug"><span>pickajet.com/{slug}</span></div>
            <div className="pa-tabs"><button type="button" aria-selected="true">Text</button></div>
            <RichEditor key={key} minimal value={state.body} onChange={(v) => { setState((s) => ({ ...s, body: v })); setDirty(true); }} onPhoto={async () => { throw new Error('Photos are not used on legal pages.'); }} />
          </div>
          <div className="pa-panel">
            <section className="pa-card"><div className="pa-card-b">
              <label className="pa-field"><span>Last updated</span><input className="pa-input" value={state.data.updated || ''} placeholder="e.g. 15 January 2026" onChange={(e) => set('updated', e.target.value)} /></label>
              <label className="pa-field"><span>Summary for search results</span><textarea className="pa-textarea" rows={3} value={state.data.summary || ''} onChange={(e) => set('summary', e.target.value)} /></label>
              <button type="button" className="pa-btn gold" onClick={save} disabled={saving}>{saving ? <span className="pa-spin" /> : null}Save and publish</button>
              {dirty ? <div className="pa-dirty"><Icon name="info" size={14} />Unsaved changes</div> : null}
              <a className="pa-small" href={`/${slug}`} target="_blank" rel="noopener">View on the website ↗</a>
            </div></section>
            <div className="pa-note warn"><Icon name="alert" /><span>Check legal changes with Pickajet’s lawyer, and update “Last updated”.</span></div>
          </div>
        </div>
      </div>
    </>
  );
}
