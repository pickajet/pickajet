'use client';
// Shared pieces of the dashboard: icons, data loading, notices, confirm dialogs, dates and photo resizing.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
const paths = {
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></>,
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></>,
  posts: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  leads: <><path d="M4 4h16v12H8l-4 4z" /><path d="M8 9h8M8 12h5" /></>,
  pages: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /><path d="M9 13h7M9 17h7" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  external: <><path d="M14 4h6v6" /><path d="M10 14 20 4" /><path d="M20 14v6H4V4h6" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  bold: <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />,
  italic: <path d="M14 5h-4M14 19h-4M14 5l-4 14" />,
  ul: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></>,
  ol: <><path d="M10 6h10M10 12h10M10 18h10" /><path d="M4 5h1.5v4M4 9h3M4 15.5c0-1 2.8-1 2.8.2 0 1-2.8 1.8-2.8 3.3h3" /></>,
  quote: <path d="M7 7h4v6H7c0 2 1 3 3 3M14 7h4v6h-4c0 2 1 3 3 3" />,
  undo: <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />,
  redo: <path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  check: <path d="m5 12 4.5 4.5L19 7" />,
  alert: <><path d="M12 3 2 20h20z" /><path d="M12 9v5M12 17.5v.5" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  whatsapp: <><path d="M4 20l1.3-4A8 8 0 1 1 8 19.3z" /><path d="M9 9.5c.5 2 2.5 4 4.5 4.5l1-1.2 2 .8c-.3 1.2-1.4 2-2.6 1.8A7 7 0 0 1 8.2 10c-.2-1.2.6-2.3 1.8-2.6l.8 2z" /></>,
  download: <><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" />,
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />,
  h: <path d="M5 5v14M15 5v14M5 12h10M19 19v-5l-2 1" />,
};
export function Icon({ name, size = 18, ...rest }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" {...P} aria-hidden="true" {...rest}>{paths[name]}</svg>;
}

// Calls the dashboard API. Throws an Error with a readable message on failure.
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) { window.location.href = '/admin?expired=1'; throw new Error('Signed out'); }
  if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status}).`);
  return data;
}

export function useData(path, deps = []) {
  const [state, set] = useState({ data: null, error: '', loading: true });
  const load = useCallback(async () => {
    set((s) => ({ ...s, loading: true, error: '' }));
    try { set({ data: await api(path), error: '', loading: false }); } catch (e) { set({ data: null, error: e.message, loading: false }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load, setData: (d) => set((s) => ({ ...s, data: typeof d === 'function' ? d(s.data) : d })) };
}

// Notices in the corner, and confirm dialogs.
const UICtx = createContext(null);
export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const id = useRef(0);
  const toast = useCallback((text, tone = 'ok', ms = 4500) => {
    const t = { id: ++id.current, text, tone };
    setToasts((l) => [...l, t]);
    if (ms) setTimeout(() => setToasts((l) => l.filter((x) => x.id !== t.id)), ms);
  }, []);
  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve })), []);
  const close = (v) => { dialog?.resolve(v); setDialog(null); };
  return (
    <UICtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="pa-toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={'pa-toast ' + (t.tone === 'bad' ? 'bad' : '')}>
            <Icon name={t.tone === 'bad' ? 'alert' : 'check'} />
            <span>{t.text}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setToasts((l) => l.filter((x) => x.id !== t.id))}>×</button>
          </div>
        ))}
      </div>
      {dialog ? (
        <div className="pa-modal-bg" onClick={() => close(false)}>
          <div className="pa-modal" role="dialog" aria-modal="true" aria-labelledby="pa-dlg-t" onClick={(e) => e.stopPropagation()}>
            <h3 id="pa-dlg-t">{dialog.title}</h3>
            {dialog.text ? <p>{dialog.text}</p> : null}
            <div className="pa-actions">
              <button type="button" className="pa-btn ghost" onClick={() => close(false)} autoFocus>{dialog.cancel || 'Cancel'}</button>
              <button type="button" className={'pa-btn ' + (dialog.danger ? 'danger' : '')} onClick={() => close(true)}>{dialog.ok || 'Confirm'}</button>
            </div>
          </div>
        </div>
      ) : null}
    </UICtx.Provider>
  );
}
export const useUI = () => useContext(UICtx);

export function fmtDate(d, withTime = false) {
  if (!d) return '';
  const date = new Date(String(d).length === 10 ? d + 'T12:00:00Z' : d);
  if (isNaN(date)) return String(d);
  return date.toLocaleString('en-GB', withTime ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
export function ago(d) {
  if (!d) return '';
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24); if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
  return fmtDate(d);
}

export const STATUS_BADGE = { published: ['ok', 'Published'], draft: ['plain', 'Draft'], scheduled: ['info', 'Scheduled'] };
export function StatusBadge({ data, live }) {
  if (data.status === 'scheduled' && live) return <span className="pa-badge ok">Published</span>;
  const [tone, label] = STATUS_BADGE[data.status] || ['plain', data.status];
  return <span className={'pa-badge ' + tone}>{label}</span>;
}

// Shrinks a photo in the browser before upload: longest side 2000px, JPEG (PNG and GIF kept as they are if small).
export async function preparePhoto(file) {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Choose a JPG, PNG, WebP or GIF photo.');
  if (file.size > 25 * 1024 * 1024) throw new Error('That photo is over 25 MB.');
  const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  if (file.type === 'image/gif' || (file.type === 'image/png' && file.size < 600 * 1024)) {
    return { dataUrl, base64: dataUrl.split(',')[1], ext: file.type === 'image/gif' ? 'gif' : 'png' };
  }
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('That photo could not be read.')); i.src = dataUrl; });
  const max = 2000; const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const ctx = c.getContext('2d'); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
  const out = c.toDataURL('image/jpeg', 0.84);
  return { dataUrl: out, base64: out.split(',')[1], ext: 'jpg' };
}

export function token() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }

// Photos already saved in GitHub are shown through the dashboard, so new ones appear before the site rebuilds.
export function displayUrl(src) {
  if (!src) return '';
  if (src.startsWith('/images/insights/')) return `/api/admin/file?path=public${src}`;
  return src;
}

export function Loading({ rows = 4 }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{Array.from({ length: rows }, (_, i) => <div key={i} className="pa-skel" style={{ height: 52 }} />)}</div>;
}

export function ErrorNote({ error, retry }) {
  return <div className="pa-note bad"><Icon name="alert" /><div>{error} {retry ? <button type="button" className="pa-link" onClick={retry}>Try again</button> : null}</div></div>;
}
