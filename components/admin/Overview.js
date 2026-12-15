'use client';
import { Icon, useData, Loading, ErrorNote, ago, fmtDate } from './ui';

const LEAD_TONE = { new: 'info', contacted: 'plain', qualified: 'warn', proposal: 'warn', won: 'ok', lost: 'plain', spam: 'bad' };
const DEPLOY = {
  success: ['ok', 'The website is up to date'],
  pending: ['warn', 'Publishing the latest changes…'], in_progress: ['warn', 'Publishing the latest changes…'], queued: ['warn', 'Publishing the latest changes…'],
  failure: ['bad', 'The last publish failed'], error: ['bad', 'The last publish failed'],
  local: ['info', 'Local mode: changes are saved to files on this computer'],
};

export default function Overview({ user }) {
  const { data, error, loading, reload } = useData('/api/admin/overview');
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const first = (user?.name || '').split(' ')[0];
  return (
    <div className="pa-page">
      <div className="pa-head">
        <div><h1>{hello}{first && first !== 'Local' ? `, ${first}` : ''}</h1><p>Here’s what’s happening on pickajet.com.</p></div>
        <div className="pa-actions">
          <a className="pa-btn ghost" href="/admin/posts/new?kind=case-study"><Icon name="plus" />New case study</a>
          <a className="pa-btn" href="/admin/posts/new"><Icon name="plus" />New article</a>
        </div>
      </div>
      {error ? <ErrorNote error={error} retry={reload} /> : null}
      {loading && !data ? <Loading rows={5} /> : null}
      {data ? <Body d={data} /> : null}
    </div>
  );
}

function Body({ d }) {
  const s = d.summary; const L = d.leads;
  const dep = DEPLOY[d.deployment?.state] || ['plain', 'Publishing status unavailable'];
  return (
    <div className="pa-grid" style={{ gap: 20 }}>
      <div className={'pa-note ' + (dep[0] === 'ok' ? 'ok' : dep[0] === 'bad' ? 'bad' : dep[0] === 'warn' ? 'warn' : '')}>
        <Icon name={dep[0] === 'bad' ? 'alert' : dep[0] === 'warn' ? 'clock' : 'check'} />
        <div style={{ flex: 1 }}>{dep[1]}{d.deployment?.at ? <span className="pa-muted"> · {ago(d.deployment.at)}</span> : null}</div>
        {d.deployment?.url ? <a href={d.deployment.url} target="_blank" rel="noopener" className="pa-small">Open</a> : null}
      </div>

      <div className="pa-grid pa-g4">
        <a className="pa-card pa-stat pa-accent" href="/admin/posts?status=live"><small>Live on the site</small><b>{s.live}</b><span>{s.articles} articles · {s.caseStudies} case studies</span></a>
        <a className="pa-card pa-stat" href="/admin/posts?status=draft"><small>Drafts</small><b>{s.drafts}</b><span>{s.scheduled} scheduled</span></a>
        {L && !L.error ? (
          <>
            <a className="pa-card pa-stat" href="/admin/leads?status=new"><small>New leads</small><b>{L.new}</b><span>{L.open} open in total</span></a>
            <a className="pa-card pa-stat" href="/admin/leads"><small>Leads this week</small><b>{L.thisWeek}</b><span>{L.estimates} from the estimator overall</span></a>
          </>
        ) : d.leadsHidden ? (
          <>
            <a className="pa-card pa-stat" href="/admin/posts"><small>Scheduled</small><b>{s.scheduled}</b><span>waiting for their publish time</span></a>
            <a className="pa-card pa-stat" href="/admin/posts"><small>Needs attention</small><b>{s.needsAttention}</b><span>posts with details missing</span></a>
          </>
        ) : (
          <a className="pa-card pa-stat" href="/admin/settings" style={{ gridColumn: 'span 2' }}><small>Leads inbox</small><b style={{ fontSize: 20, fontWeight: 400, marginTop: 14 }}>Not set up yet</b><span>Connect the free database so every enquiry and estimate lands here. See Settings.</span></a>
        )}
      </div>

      <div className="pa-grid pa-g-main">
        <div className="pa-grid" style={{ gap: 20 }}>
          {L && !L.error ? (
            <section className="pa-card">
              <div className="pa-card-h"><h2>Latest leads</h2><a href="/admin/leads">All leads</a></div>
              <div className="pa-card-b" style={{ paddingBottom: 6 }}>
                <div className="pa-bars" aria-label="Leads in the last 14 days">
                  {L.byDay.map((b) => { const max = Math.max(1, ...L.byDay.map((x) => x.count)); return <span key={b.day} style={{ height: `${(b.count / max) * 100}%` }} data-tip={`${fmtDate(b.day)}: ${b.count}`} />; })}
                </div>
                <p className="pa-small pa-muted" style={{ margin: '8px 0 0' }}>Leads per day, last 14 days</p>
              </div>
              {L.recent.length ? (
                <ul className="pa-list">
                  {L.recent.map((l) => (
                    <li key={l.id}>
                      <a className="pa-grow" href={`/admin/leads/${l.id}`}><div className="pa-t">{l.name}</div><div className="pa-small pa-muted">{l.source === 'estimate' ? 'Charter estimate' : 'Enquiry'}{l.summary ? ` · ${l.summary}` : ''}</div></a>
                      <span className={'pa-badge ' + (LEAD_TONE[l.status] || 'plain')}>{l.status}</span>
                      <span className="pa-small pa-muted pa-nowrap">{ago(l.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : <div className="pa-empty"><b>No leads yet</b>Enquiries from the contact form and the charter estimator will appear here.</div>}
            </section>
          ) : null}

          <section className="pa-card">
            <div className="pa-card-h"><h2>Needs attention</h2><a href="/admin/posts">All posts</a></div>
            {d.attention.length ? (
              <ul className="pa-list">
                {d.attention.map((p) => (
                  <li key={p.slug}><a className="pa-grow" href={`/admin/posts/${p.slug}`}><div className="pa-t">{p.title}</div><div className="pa-small pa-muted">{p.issues.join(' · ')}</div></a><Icon name="alert" style={{ color: '#8A5A00' }} /></li>
                ))}
              </ul>
            ) : <div className="pa-empty"><b>All posts look good</b>No missing summaries, titles or photos.</div>}
          </section>

          <section className="pa-card">
            <div className="pa-card-h"><h2>Recent changes</h2></div>
            {d.changes.length ? (
              <ul className="pa-list">
                {d.changes.map((c) => (
                  <li key={c.sha}>
                    {c.avatar ? <img src={c.avatar} alt="" className="pa-avatar" style={{ width: 28, height: 28 }} /> : <span className="pa-avatar" style={{ width: 28, height: 28, background: '#E3E7EB' }}>{(c.author || '?')[0]}</span>}
                    <div className="pa-grow"><div className="pa-t" style={{ fontSize: 14 }}>{String(c.message || '').split('\n')[0]}</div><div className="pa-small pa-muted">{c.author} · {ago(c.date)}</div></div>
                  </li>
                ))}
              </ul>
            ) : <div className="pa-empty">No changes yet.</div>}
          </section>
        </div>

        <div className="pa-grid" style={{ gap: 20 }}>
          {L && !L.error && L.followUps.length ? (
            <section className="pa-card">
              <div className="pa-card-h"><h2>Follow-ups due</h2></div>
              <ul className="pa-list">{L.followUps.map((f) => <li key={f.id}><a className="pa-grow" href={`/admin/leads/${f.id}`}><div className="pa-t">{f.name}</div></a><span className="pa-badge warn">{fmtDate(f.followUp)}</span></li>)}</ul>
            </section>
          ) : null}
          <section className="pa-card">
            <div className="pa-card-h"><h2>Scheduled</h2></div>
            {d.upcoming.length ? (
              <ul className="pa-list">{d.upcoming.map((p) => <li key={p.slug}><a className="pa-grow" href={`/admin/posts/${p.slug}`}><div className="pa-t">{p.title}</div><div className="pa-small pa-muted">{fmtDate(p.publishAt, true)}</div></a></li>)}</ul>
            ) : <div className="pa-empty pa-small">Nothing scheduled. Set a post to Scheduled to publish it at a set time.</div>}
          </section>
          <section className="pa-card">
            <div className="pa-card-h"><h2>Drafts</h2><a href="/admin/posts?status=draft">All drafts</a></div>
            {d.drafts.length ? (
              <ul className="pa-list">{d.drafts.map((p) => <li key={p.slug}><a className="pa-grow" href={`/admin/posts/${p.slug}`}><div className="pa-t">{p.title}</div><div className="pa-small pa-muted">{fmtDate(p.date)}</div></a></li>)}</ul>
            ) : <div className="pa-empty pa-small">No drafts.</div>}
          </section>
          <section className="pa-card">
            <div className="pa-card-h"><h2>Shortcuts</h2></div>
            <ul className="pa-list">
              <li><a className="pa-grow" href="/insights" target="_blank" rel="noopener"><div className="pa-t">Insights page on the website</div></a><Icon name="external" /></li>
              {d.leadsHidden ? null : <li><a className="pa-grow" href="/admin/leads/export.csv" onClick={(e) => { e.preventDefault(); window.location.href = '/api/admin/leads/export'; }}><div className="pa-t">Download all leads (CSV)</div></a><Icon name="download" /></li>}
              <li><a className="pa-grow" href="https://vercel.com/dashboard" target="_blank" rel="noopener"><div className="pa-t">Visitor analytics in Vercel</div></a><Icon name="external" /></li>
              <li><a className="pa-grow" href="/admin/settings"><div className="pa-t">Settings and connections</div></a></li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
