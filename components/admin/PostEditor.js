'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Markdoc from '@markdoc/markdoc';
import React from 'react';
import RichEditor from './RichEditor';
import { Icon, api, useUI, preparePhoto, token, displayUrl, Loading, ErrorNote, fmtDate } from './ui';
import { CATEGORIES, SERVICES, newPost, slugify } from '../../lib/schema.js';
import { checkPost, wordCount } from '../../lib/seo.js';

const PROXY = '/api/admin/file?path=public/images/insights/';
const toDisplay = (md) => String(md || '').split('](/images/insights/').join(`](${PROXY}`);

// After a save: has the change reached the live website yet?
export function usePublishing() {
  const [pub, setPub] = useState(null); // { state, sha, href }
  const timer = useRef(null);
  const start = useCallback((sha, href, local) => {
    clearInterval(timer.current);
    if (local) { setPub({ state: 'local', href }); return; }
    setPub({ state: 'publishing', sha, href });
    const t0 = Date.now();
    timer.current = setInterval(async () => {
      try {
        const d = await api(`/api/admin/deploy?sha=${sha}`);
        if (d.state === 'success') { setPub({ state: 'live', sha, href }); clearInterval(timer.current); }
        else if (d.state === 'failure' || d.state === 'error') { setPub({ state: 'failed', sha, href, url: d.url }); clearInterval(timer.current); }
      } catch { /* keep waiting */ }
      if (Date.now() - t0 > 6 * 60 * 1000) { setPub((p) => (p && p.state === 'publishing' ? { ...p, state: 'slow' } : p)); clearInterval(timer.current); }
    }, 6000);
  }, []);
  useEffect(() => () => clearInterval(timer.current), []);
  return [pub, start, () => setPub(null)];
}

export function PublishBar({ pub, onClose }) {
  if (!pub) return null;
  const map = {
    saving: ['', <><span className="pa-spin" /> Saving…</>],
    publishing: ['', <><span className="pa-spin" /> Saved. Publishing to the website, usually about a minute…</>],
    live: ['ok', <><Icon name="check" /> Saved and live on the website.</>],
    local: ['ok', <><Icon name="check" /> Saved to the files on this computer (local mode).</>],
    failed: ['bad', <><Icon name="alert" /> Saved, but the website failed to update. Check the deployment in Vercel.</>],
    slow: ['', <><Icon name="clock" /> Saved. The website is taking longer than usual to update.</>],
  };
  const [tone, text] = map[pub.state] || map.saving;
  return (
    <div className={'pa-pub ' + tone} role="status">
      {text}
      {pub.state === 'live' && pub.href ? <a className="pa-btn sm ghost" href={pub.href} target="_blank" rel="noopener">View on the site <Icon name="external" size={14} /></a> : null}
      {pub.state === 'failed' && pub.url ? <a className="pa-btn sm ghost" href={pub.url} target="_blank" rel="noopener">Open in Vercel</a> : null}
      {['live', 'local', 'failed', 'slow'].includes(pub.state) ? <button type="button" className="pa-link" style={{ marginLeft: pub.href || pub.url ? 8 : 'auto' }} onClick={onClose}>Dismiss</button> : null}
    </div>
  );
}

function localInput(iso) {
  if (!iso) return '';
  const d = new Date(iso); if (isNaN(d)) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function PostEditor({ slug: initialSlug }) {
  const create = !initialSlug;
  const { toast, confirm } = useUI();
  const [loaded, setLoaded] = useState(create);
  const [loadError, setLoadError] = useState('');
  const [orig, setOrig] = useState(initialSlug || '');
  const [live, setLive] = useState(false);
  const [data, setData] = useState(newPost());
  const [body, setBody] = useState('');
  const [slug, setSlug] = useState(initialSlug || '');
  const [slugTouched, setSlugTouched] = useState(!create);
  const [tab, setTab] = useState('write');
  const [editorKey, setEditorKey] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pub, startPub, clearPub] = usePublishing();
  const [local, setLocal] = useState(false);
  const pending = useRef(new Map()); // token -> { dataUrl, base64, ext }
  const titleRef = useRef(null);
  const coverRef = useRef(null);
  const [drag, setDrag] = useState(false);

  useEffect(() => {
    api('/api/admin/me').then((d) => setLocal(!!d.user?.local)).catch(() => {});
    if (create) {
      const k = new URLSearchParams(window.location.search).get('kind');
      if (k === 'case-study') setData((d) => ({ ...d, kind: 'case-study', category: 'charter-guides' }));
      setTimeout(() => titleRef.current?.focus(), 50);
      return;
    }
    api(`/api/admin/posts/${initialSlug}`).then((p) => {
      setData(p.data); setBody(toDisplay(p.body)); setLive(p.live); setLoaded(true); setEditorKey((k) => k + 1);
    }).catch((e) => { setLoadError(e.message); setLoaded(true); });
  }, [create, initialSlug]);

  useEffect(() => {
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  useEffect(() => {
    const el = titleRef.current; if (!el) return;
    el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px';
  }, [data.title, loaded]);

  const set = (k, v) => { setData((d) => ({ ...d, [k]: v })); setDirty(true); };
  const setTitle = (v) => {
    setData((d) => ({ ...d, title: v })); setDirty(true);
    if (!slugTouched) setSlug(slugify(v));
  };

  // What gets stored: photo addresses swapped back from the dashboard's preview addresses.
  const storeBody = useMemo(() => {
    let b = String(body || '').split(PROXY).join('/images/insights/');
    for (const [t, img] of pending.current) b = b.split(img.dataUrl).join(`pending:${t}`);
    return b;
  }, [body]);
  const checks = useMemo(() => checkPost({ slug, data, body: storeBody }), [slug, data, storeBody]);

  const addPhoto = async (file) => {
    const img = await preparePhoto(file);
    const t = token(); pending.current.set(t, img);
    return { src: img.dataUrl, token: t };
  };
  const setCoverFile = async (file) => {
    if (!file) return;
    try { const { token: t } = await addPhoto(file); set('cover', `pending:${t}`); } catch (e) { toast(e.message, 'bad'); }
  };
  const coverSrc = data.cover?.startsWith('pending:') ? pending.current.get(data.cover.slice(8))?.dataUrl : displayUrl(data.cover);

  const save = async (overrides = {}) => {
    if (saving) return;
    const d = { ...data, ...overrides };
    if (!d.title.trim()) { toast('Add a title first.', 'bad'); titleRef.current?.focus(); return; }
    if (d.status === 'scheduled' && !d.publishAt) { toast('Choose when to publish.', 'bad'); return; }
    const s = slug || slugify(d.title);
    const used = [...pending.current.entries()].filter(([t]) => storeBody.includes(`pending:${t}`) || d.cover === `pending:${t}`);
    const images = used.map(([t, img]) => ({ token: t, base64: img.base64, ext: img.ext }));
    const size = images.reduce((n, i) => n + i.base64.length, 0);
    if (size > 3.6 * 1024 * 1024) { toast('Too many new photos to save at once. Remove a few, save, then add the rest.', 'bad', 8000); return; }
    setSaving(true);
    try {
      const res = create && !orig
        ? await api('/api/admin/posts', { method: 'POST', body: { slug: s, data: d, body: storeBody, images } })
        : await api(`/api/admin/posts/${orig}`, { method: 'PUT', body: { slug: s, data: d, body: storeBody, images } });
      pending.current = new Map();
      setData(res.data); setBody(toDisplay(res.body)); setSlug(res.slug); setOrig(res.slug); setSlugTouched(true); setDirty(false); setEditorKey((k) => k + 1);
      const isLive = res.data.status === 'published' || (res.data.status === 'scheduled' && new Date(res.data.publishAt) <= new Date());
      setLive(isLive);
      if (window.location.pathname !== `/admin/posts/${res.slug}`) window.history.replaceState(null, '', `/admin/posts/${res.slug}`);
      const href = isLive ? `/insights/${res.slug}` : '';
      startPub(res.sha, href, local);
      toast(res.data.status === 'draft' ? 'Draft saved.' : res.data.status === 'scheduled' ? `Scheduled for ${fmtDate(res.data.publishAt, true)}.` : 'Saved. Publishing now.');
    } catch (e) { toast(e.message, 'bad', 8000); }
    setSaving(false);
  };

  useEffect(() => {
    const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const remove = async () => {
    const ok = await confirm({ title: 'Delete this post?', text: live ? 'It will be removed from the website. Its address will redirect to the Insights page. This can be undone from GitHub history only.' : 'The draft will be deleted.', ok: 'Delete', danger: true });
    if (!ok) return;
    try { await api(`/api/admin/posts/${orig}`, { method: 'DELETE' }); setDirty(false); toast('Deleted.'); setTimeout(() => { window.location.href = '/admin/posts'; }, 600); } catch (e) { toast(e.message, 'bad'); }
  };

  if (!loaded) return <div className="pa-page"><Loading rows={6} /></div>;
  if (loadError) return <div className="pa-page"><ErrorNote error={loadError} /></div>;

  const caseStudy = data.kind === 'case-study';
  const primary = data.status === 'draft' ? 'Save draft' : data.status === 'scheduled' ? 'Schedule' : live ? 'Update' : 'Publish';
  const errors = checks.filter((c) => c.level === 'error').length;
  const seoTitle = `${(data.seoTitle || data.title || 'Untitled').trim()} | Pickajet`;

  return (
    <>
      <PublishBar pub={saving ? { state: 'saving' } : pub} onClose={clearPub} />
      <div className="pa-page">
        <div className="pa-crumb"><a href="/admin/posts">Articles &amp; case studies</a> / {create && !orig ? `New ${caseStudy ? 'case study' : 'article'}` : 'Edit'}</div>
        <div className="pa-editor">
          <div className="pa-editor-main">
            <textarea ref={titleRef} className="pa-title-input" rows={1} placeholder={caseStudy ? 'Case study title' : 'Article title'} value={data.title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
            <div className="pa-slug">
              <span>pickajet.com/insights/</span>
              <input value={slug} size={Math.max(12, slug.length)} onChange={(e) => { setSlug(slugify(e.target.value) || e.target.value.toLowerCase()); setSlugTouched(true); setDirty(true); }} onBlur={() => setSlug(slugify(slug))} aria-label="Web address" />
              {live && orig && slug !== orig ? <span className="pa-badge warn plain">The old address will redirect to the new one</span> : null}
            </div>
            <div className="pa-tabs" role="tablist">
              {[['write', 'Write'], ['markdown', 'Markdown'], ['preview', 'Preview']].map(([v, l]) => (
                <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => { if (v === 'write' && tab === 'markdown') setEditorKey((k) => k + 1); setTab(v); }}>{l}</button>
              ))}
              <span className="pa-small pa-muted pa-wc" style={{ marginLeft: 'auto', alignSelf: 'center' }}>{(() => { const w = wordCount(storeBody); return w ? `${w} words · ${Math.max(1, Math.round(w / 220))} min read` : 'No text yet'; })()}</span>
            </div>
            {tab === 'write' ? (
              <RichEditor key={editorKey} value={body} onChange={(v) => { setBody(v); setDirty(true); }} onPhoto={addPhoto}
                placeholder={caseStudy ? 'Client brief, operational challenges, our approach, the outcome…' : 'Start writing. Use headings to break the article into sections.'} />
            ) : null}
            {tab === 'markdown' ? (
              <div className="pa-rte"><textarea className="pa-md" value={body} onChange={(e) => { setBody(e.target.value); setDirty(true); }} spellCheck aria-label="Article text in Markdown" /></div>
            ) : null}
            {tab === 'preview' ? <Preview data={data} body={body} coverSrc={coverSrc} /> : null}
          </div>

          <div className="pa-panel">
            <section className="pa-card">
              <div className="pa-card-b">
                <div className="pa-field"><span>Status</span>
                  <div className="pa-seg" role="group" aria-label="Status">
                    {[['draft', 'Draft'], ['scheduled', 'Scheduled'], ['published', 'Published']].map(([v, l]) => (
                      <button key={v} type="button" aria-pressed={data.status === v} onClick={() => set('status', v)}>{l}</button>
                    ))}
                  </div>
                </div>
                {data.status === 'scheduled' ? (
                  <label className="pa-field"><span>Publish on</span>
                    <input className="pa-input" type="datetime-local" value={localInput(data.publishAt)} min={localInput(new Date().toISOString())} onChange={(e) => set('publishAt', e.target.value ? new Date(e.target.value).toISOString() : '')} />
                    <span className="pa-hint">Your local time. Goes live at the next daily check after this time (early morning), or sooner if someone opens the dashboard after it.</span>
                  </label>
                ) : (
                  <label className="pa-field"><span>Date shown</span><input className="pa-input" type="date" value={data.date || ''} onChange={(e) => set('date', e.target.value)} /></label>
                )}
                <div className="pa-sticky-actions">
                  <button type="button" className="pa-btn gold" onClick={() => save()} disabled={saving}>{saving ? <span className="pa-spin" /> : null}{primary}</button>
                  {live && data.status === 'published' ? <button type="button" className="pa-btn ghost" onClick={() => save({ status: 'draft' })} disabled={saving} title="Take it off the website and keep it as a draft">Unpublish</button> : null}
                </div>
                {dirty ? <div className="pa-dirty"><Icon name="info" size={14} />Unsaved changes · press {typeof navigator !== 'undefined' && /Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'}+S to save</div> : null}
                {live && orig ? <a className="pa-small" href={`/insights/${orig}`} target="_blank" rel="noopener">View on the website ↗</a> : null}
              </div>
            </section>

            <section className="pa-card">
              <div className="pa-card-b">
                <h3>Details</h3>
                <div className="pa-field"><span>Type</span>
                  <div className="pa-seg" role="group" aria-label="Type">
                    <button type="button" aria-pressed={!caseStudy} onClick={() => set('kind', 'article')}>Article</button>
                    <button type="button" aria-pressed={caseStudy} onClick={() => set('kind', 'case-study')}>Case study</button>
                  </div>
                </div>
                {caseStudy ? (
                  <label className="pa-field"><span>Service</span><select className="pa-select" value={data.service} onChange={(e) => set('service', e.target.value)}>{SERVICES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
                ) : null}
                <label className="pa-field"><span>Topic</span><select className="pa-select" value={data.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select><span className="pa-hint">Used by the filters on the Insights page.</span></label>
                <label className="pa-check"><input type="checkbox" checked={!!data.featured} onChange={(e) => set('featured', e.target.checked)} /><span>Feature this post<br /><span className="pa-small pa-muted">Shown first on the Insights page and the homepage.</span></span></label>
              </div>
            </section>

            <section className="pa-card">
              <div className="pa-card-b">
                <h3>Cover photo</h3>
                <div className={'pa-cover' + (drag ? ' drag' : '')} role="button" tabIndex={0} onClick={() => coverRef.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter') coverRef.current?.click(); }}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); setCoverFile(e.dataTransfer.files?.[0]); }}>
                  {coverSrc ? <img src={coverSrc} alt="" /> : <span><Icon name="image" size={24} /><br />Drop a photo here or click to choose</span>}
                </div>
                <input ref={coverRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { setCoverFile(e.target.files?.[0]); e.target.value = ''; }} />
                {data.cover ? <div className="pa-cover-tools"><button type="button" className="pa-btn sm ghost" onClick={() => coverRef.current?.click()}>Replace</button><button type="button" className="pa-btn sm ghost" onClick={() => set('cover', '')}>Remove</button></div> : null}
                <label className="pa-field"><span>Photo description</span><input className="pa-input" value={data.coverAlt || ''} placeholder="e.g. Business jet on a snowy ramp" onChange={(e) => set('coverAlt', e.target.value)} /></label>
              </div>
            </section>

            <section className="pa-card">
              <div className="pa-card-b">
                <h3>Search &amp; sharing</h3>
                <label className="pa-field"><span>Summary</span>
                  <textarea className="pa-textarea" rows={4} value={data.summary || ''} placeholder="One or two sentences. Shown on cards and in Google." onChange={(e) => set('summary', e.target.value)} />
                  <span className={'pa-counter' + ((data.summary || '').length > 160 ? ' over' : '')}>{(data.summary || '').length} / 160</span>
                </label>
                <label className="pa-field"><span>Search title <span className="pa-muted">(optional)</span></span>
                  <input className="pa-input" value={data.seoTitle || ''} placeholder={data.title || 'Uses the title if empty'} onChange={(e) => set('seoTitle', e.target.value)} />
                </label>
                <div>
                  <div className="pa-label" style={{ marginBottom: 8 }}>Google preview</div>
                  <div className="pa-serp">
                    <div className="u">pickajet.com › insights › {slug || 'new-post'}</div>
                    <div className="t">{seoTitle.length > 62 ? seoTitle.slice(0, 60) + '…' : seoTitle}</div>
                    <div className="d">{(data.summary || 'Add a summary to control this text.').slice(0, 158)}{(data.summary || '').length > 158 ? '…' : ''}</div>
                  </div>
                </div>
                <div>
                  <div className="pa-label" style={{ marginBottom: 8 }}>When shared (LinkedIn, WhatsApp)</div>
                  <div className="pa-og">
                    <div className="pa-og-img">{coverSrc ? <img src={coverSrc} alt="" /> : null}</div>
                    <div className="b"><div className="h">pickajet.com</div><div className="t">{data.title || 'Untitled'}</div></div>
                  </div>
                </div>
              </div>
            </section>

            <section className="pa-card">
              <div className="pa-card-b">
                <h3>Checks {errors ? <span className="pa-badge bad" style={{ marginLeft: 6 }}>{errors} to fix</span> : null}</h3>
                <ul className="pa-checks">
                  {checks.map((c, i) => (
                    <li key={i} className={c.level}><i>{c.level === 'ok' ? '✓' : '!'}</i><span>{c.label}{c.detail ? <small>{c.detail}</small> : null}</span></li>
                  ))}
                </ul>
              </div>
            </section>

            {!create || orig ? <button type="button" className="pa-btn danger" onClick={remove}><Icon name="trash" />Delete post</button> : null}
          </div>
        </div>
      </div>
    </>
  );
}

function Preview({ data, body, coverSrc }) {
  const content = useMemo(() => { try { return Markdoc.renderers.react(Markdoc.transform(Markdoc.parse(body || '')), React); } catch { return <p>Preview unavailable.</p>; } }, [body]);
  const label = data.kind === 'case-study' ? `Case study · ${SERVICES.find((s) => s.value === data.service)?.label || ''}` : CATEGORIES.find((c) => c.value === data.category)?.label;
  return (
    <div className="pa-preview">
      <div className="pa-preview-hero">
        <small>{label}</small>
        <h1>{data.title || 'Untitled'}</h1>
        {data.summary ? <p>{data.summary}</p> : null}
      </div>
      {coverSrc ? <div className="pa-preview-cover"><img src={coverSrc} alt="" /></div> : null}
      <article className="pj-prose">{content}</article>
    </div>
  );
}
