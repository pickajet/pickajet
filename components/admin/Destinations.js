'use client';
// Destinations: choose which ones show on the charter page and change their photos (for example, summer photos
// in summer, and ski resorts hidden until winter). Saved to content/destinations.json; the site rebuilds itself.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, api, useData, useUI, preparePhoto, Loading, ErrorNote } from './ui';
import { usePublishing, PublishBar } from './PostEditor';

const SHOW = [['card', 'Photo card'], ['list', 'Text link'], ['hidden', 'Hidden']];
const proxied = (src) => (src && src.startsWith('/images/destinations/') ? `/api/admin/file?path=public${src}` : src);

function Row({ d, edit, onChange, onPhoto, onReset }) {
  const input = useRef(null);
  const show = edit.show || d.show;
  const pic = edit.preview || proxied(edit.photo === '' ? d.image : (d.photo || d.image));
  const own = edit.preview || (d.photo && edit.photo !== '');
  return (
    <li className="pa-dest">
      <img src={pic} alt="" loading="lazy" />
      <div className="pa-grow">
        <div className="pa-t">{d.name} <span className="pa-small pa-muted">· {d.country}</span></div>
        {show === 'card'
          ? <input className="pa-input" aria-label={`Line under ${d.name} on the charter page`} maxLength={160} value={edit.blurb == null ? d.blurb : edit.blurb} onChange={(e) => onChange({ blurb: e.target.value })} />
          : <div className="pa-small pa-muted">{show === 'list' ? 'Listed by name under “More destinations”.' : 'Not listed on the charter page. Its own page still works.'}</div>}
      </div>
      <div className="pa-dest-a">
        <select className="pa-select" aria-label={`How ${d.name} shows`} value={show} onChange={(e) => onChange({ show: e.target.value })}>
          {SHOW.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) onPhoto(f); }} />
        <button type="button" className="pa-btn sm ghost" onClick={() => input.current && input.current.click()}><Icon name="image" size={14} /> Change photo</button>
        {own ? <button type="button" className="pa-btn sm ghost" onClick={onReset}>Use original</button> : null}
      </div>
    </li>
  );
}

export default function Destinations() {
  const { data, error, loading, reload } = useData('/api/admin/destinations');
  const { toast } = useUI();
  const [edits, setEdits] = useState({});
  const [saving, setSaving] = useState(false);
  const [pub, startPub, clearPub] = usePublishing();
  const [q, setQ] = useState('');
  const dirty = Object.keys(edits).length > 0;
  useEffect(() => { const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [dirty]);
  const items = useMemo(() => (data ? data.items.filter((d) => !q || (d.name + ' ' + d.country).toLowerCase().includes(q.toLowerCase())) : []), [data, q]);
  const counts = useMemo(() => { const c = { card: 0, list: 0, hidden: 0 }; for (const d of (data ? data.items : [])) c[(edits[d.slug] && edits[d.slug].show) || d.show]++; return c; }, [data, edits]);
  const change = (slug, patch) => setEdits((e) => ({ ...e, [slug]: { ...(e[slug] || {}), ...patch } }));
  async function photo(slug, file) {
    try { const p = await preparePhoto(file); change(slug, { preview: p.dataUrl, base64: p.base64, ext: p.ext, photo: undefined }); }
    catch (e) { toast(e.message, 'bad'); }
  }
  async function save() {
    setSaving(true);
    try {
      const body = { items: [], photos: [] };
      for (const [slug, e] of Object.entries(edits)) {
        body.items.push({ slug, show: e.show, blurb: e.blurb, photo: e.photo });
        if (e.base64) body.photos.push({ slug, base64: e.base64, ext: e.ext });
      }
      const r = await api('/api/admin/destinations', { method: 'PUT', body });
      setEdits({}); await reload();
      if (r.sha) startPub(r.sha, '/charter#destinations', false); else toast('Nothing had changed.');
    } catch (e) { toast(e.message, 'bad'); }
    setSaving(false);
  }
  return (
    <div className="pa-page">
      <div className="pa-head">
        <div><h1>Destinations</h1><p>Choose which destinations show on the charter page, and change their photos with the season.</p></div>
        <button type="button" className="pa-btn" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : 'Save changes'}</button>
      </div>
      {pub ? <PublishBar pub={pub} onClose={clearPub} /> : null}
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {loading && !data ? <Loading rows={6} /> : null}
      {data ? (
        <>
          <div className="pa-note" style={{ marginBottom: 16 }}><Icon name="info" /><span>{counts.card} photo cards, {counts.list} text links, {counts.hidden} hidden. Photo cards work best in a multiple of four, less one: 3, 7 or 11. A new photo also replaces the picture on that destination’s own page. Landscape photos, at least 1,600 pixels wide, look best.</span></div>
          <input className="pa-input" type="search" placeholder="Find a destination" aria-label="Find a destination" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12, maxWidth: 320 }} />
          <div className="pa-card"><ul className="pa-list">
            {items.map((d) => <Row key={d.slug} d={d} edit={edits[d.slug] || {}} onChange={(p) => change(d.slug, p)} onPhoto={(f) => photo(d.slug, f)} onReset={() => change(d.slug, { preview: undefined, base64: undefined, ext: undefined, photo: '' })} />)}
          </ul></div>
        </>
      ) : null}
    </div>
  );
}
