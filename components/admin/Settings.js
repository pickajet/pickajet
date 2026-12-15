'use client';
import { Icon, useData, Loading, ErrorNote, api, useUI } from './ui';

function Item({ on, title, text, steps, optional }) {
  return (
    <div className="pa-int">
      <span className={'dot ' + (on ? 'on' : 'off')} aria-hidden="true" />
      <div style={{ flex: 1 }}>
        <h3>{title} <span className={'pa-badge ' + (on ? 'ok' : optional ? 'plain' : 'warn')} style={{ marginLeft: 6 }}>{on ? 'Connected' : optional ? 'Optional' : 'Not connected'}</span></h3>
        <p>{text}</p>
        {!on && steps ? <ol>{steps.map((s, i) => <li key={i}>{s}</li>)}</ol> : null}
      </div>
    </div>
  );
}

// Which folk pipeline a flight request becomes a deal in.
function FolkDeals({ fd, reload }) {
  const ui = useUI();
  const toast = (ui && ui.toast) || (() => {});
  const val = fd.selected ? fd.selected.groupId + '|' + fd.selected.type : (fd.off ? 'off' : '');
  const save = async (v) => {
    try {
      if (!v) return;
      const [groupId, ...t] = v.split('|');
      await api('/api/admin/settings', { method: 'PATCH', body: { folkDeal: v === 'off' ? 'off' : { groupId, type: t.join('|') } } });
      toast('Saved.'); reload();
    } catch (e) { toast(e.message, 'bad'); }
  };
  return (
    <div className="pa-int">
      <span className={'dot ' + (fd.selected ? 'on' : 'off')} aria-hidden="true" />
      <div style={{ flex: 1 }}>
        <h3>folk deals <span className={'pa-badge ' + (fd.selected ? 'ok' : 'warn')} style={{ marginLeft: 6 }}>{fd.selected ? 'On' : fd.off ? 'Off' : 'Choose a pipeline'}</span></h3>
        <p>Every flight request (“Get an exact quote” and the contact page’s flight form) becomes a deal in the pipeline you choose, named with the route, date and client, with the trip details as a note. Price-only estimates do not create deals.</p>
        {fd.error ? <p className="pa-small" style={{ color: '#A3412F' }}>folk would not list its pipelines: {fd.error}</p> : null}
        {fd.options.length ? (
          <label className="pa-field" style={{ maxWidth: 420, marginTop: 8 }}><span>Create deals in</span>
            <select className="pa-select" value={val} onChange={(e) => save(e.target.value)}>
              <option value="" disabled>Choose a pipeline…</option>
              {fd.options.map((o) => <option key={o.groupId + o.type} value={o.groupId + '|' + o.type}>{o.groupName} · {o.type}</option>)}
              <option value="off">Do not create deals</option>
            </select>
          </label>
        ) : <p className="pa-small pa-muted">No pipeline was found in folk. In folk, open the group that should hold flight requests and add a Deals object to it, then reload this page.</p>}
      </div>
    </div>
  );
}

export default function Settings() {
  const { data, error, loading, reload } = useData('/api/admin/settings');
  if (error) return <div className="pa-page"><ErrorNote error={error} retry={reload} /></div>;
  if (loading && !data) return <div className="pa-page"><Loading rows={5} /></div>;
  const i = data.integrations;
  return (
    <div className="pa-page">
      <div className="pa-head"><div><h1>Settings</h1><p>What the dashboard is connected to, and who can use it.</p></div></div>
      {i.local ? <div className="pa-note" style={{ marginBottom: 20 }}><Icon name="info" /><span>Local mode: the dashboard is editing the files on this computer, and sign-in is switched off. This never happens on the live site.</span></div> : null}
      <div className="pa-grid pa-g-main">
        <section className="pa-card">
          <div className="pa-card-h"><h2>Connections</h2></div>
          <Item on={i.github || i.local} title="Website content (GitHub)" text={`Posts and pages are saved to ${data.repo} (${data.branch}). Every save republishes the site through Vercel.`} />
          <Item on={i.leads} title="Leads inbox" text="Stores every enquiry and charter estimate from the website so you can follow them up here."
            steps={[<>In Vercel, open the Pickajet project, then <b>Storage</b> → <b>Create database</b> (or Marketplace) → <b>Upstash for Redis</b>.</>, 'Choose the free plan and a European region (e.g. Frankfurt), then connect it to the Pickajet project.', <>This adds <code>KV_REST_API_URL</code> and <code>KV_REST_API_TOKEN</code> automatically.</>, <>Go to <b>Deployments</b> and <b>Redeploy</b> the latest one.</>]} />
          <Item on={i.email} title="Email" text={i.email ? `Charter requests and estimates are emailed to ${data.salesTo}, and advisory enquiries to ${data.notifyTo}. Clients get their estimate copy from ${data.salesTo}.` : 'Emails the team about every new lead, and sends clients the copy of their charter estimate the website promises.'}
            steps={[<>Create a free account at <a href="https://resend.com" target="_blank" rel="noopener">resend.com</a> and add the domain <b>pickajet.com</b>.</>, 'Add the DNS records Resend shows at your domain provider, and wait for it to say Verified.', <>Create an API key. In Vercel → Settings → Environment Variables, add <code>RESEND_API_KEY</code>.</>, <>Charter leads go to sales@pickajet.com and advisory enquiries to advisory@pickajet.com. To change them, set <code>SALES_NOTIFY_TO</code> or <code>LEAD_NOTIFY_TO</code>.</>, 'Redeploy.']} />
          <Item on={!!(data.folk && data.folk.ok)} title="folk CRM" text={(data.folk && data.folk.message ? data.folk.message + ' ' : '') + 'New website contacts are added to folk in “Website: Charter” or “Website: Advisory”, with their enquiry as a note. People already in folk are never changed.'}
            steps={[<>In folk, open <b>Settings</b> → <b>API</b> and create an API key.</>, <>In Vercel → Settings → Environment Variables, add it as <code>FOLK_API_KEY</code> for <b>Production</b>.</>, 'Redeploy, then reload this page.']} />
          {data.folkDeals ? <FolkDeals fd={data.folkDeals} reload={reload} /> : null}
          <Item on={i.scheduling} title="Scheduled publishing" text="Publishes scheduled posts automatically. The site checks once a day, early in the morning Malta time, and again whenever someone opens this dashboard."
            steps={[<>In Vercel → Settings → <b>Git</b> → <b>Deploy Hooks</b>, create a hook named “Scheduled posts” for the <code>main</code> branch.</>, <>Copy its address and add it as <code>VERCEL_DEPLOY_HOOK_URL</code> in Environment Variables.</>, <>Also add <code>CRON_SECRET</code>: any long random password. Vercel uses it to protect the check.</>, 'Redeploy.']} />
          <Item on optional title="Visitor analytics" text="Privacy-friendly page view counts, without cookies. Turn it on in Vercel → Analytics → Enable; the site is already set up for it." />
        </section>
        <div className="pa-grid" style={{ gap: 20 }}>
          <section className="pa-card">
            <div className="pa-card-h"><h2>Who can sign in</h2></div>
            {data.editors && data.editors.length ? (
              <ul className="pa-list">
                {data.editors.map((e) => <li key={e.login}>{e.avatar ? <img className="pa-avatar" src={e.avatar} alt="" style={{ width: 28, height: 28 }} /> : <span className="pa-avatar" style={{ width: 28, height: 28, background: '#E3E7EB' }}>{e.login[0]}</span>}<div className="pa-grow"><div className="pa-t">@{e.login}</div><div className="pa-small pa-muted">{e.role}</div></div></li>)}
              </ul>
            ) : <div className="pa-card-b pa-small pa-muted">Anyone with write access to the GitHub repo {data.repo}.</div>}
            <div className="pa-card-b pa-small pa-muted" style={{ borderTop: '1px solid #EBEEF1' }}>
              To add someone, the repo owner opens <a href={`https://github.com/${data.repo}/settings/access`} target="_blank" rel="noopener">GitHub → {data.repo} → Settings → Collaborators</a>, invites their GitHub account with <b>Write</b> access, and they sign in here once they’ve accepted.
            </div>
          </section>
          <section className="pa-card">
            <div className="pa-card-h"><h2>Useful links</h2></div>
            <ul className="pa-list">
              <li><a className="pa-grow" href={data.site} target="_blank" rel="noopener"><div className="pa-t">The website</div></a><Icon name="external" /></li>
              <li><a className="pa-grow" href={`https://github.com/${data.repo}/commits/${data.branch}`} target="_blank" rel="noopener"><div className="pa-t">Full change history (GitHub)</div></a><Icon name="external" /></li>
              <li><a className="pa-grow" href="https://vercel.com/dashboard" target="_blank" rel="noopener"><div className="pa-t">Hosting and analytics (Vercel)</div></a><Icon name="external" /></li>
            </ul>
          </section>
          <div className="pa-note warn"><Icon name="info" /><span>Leads contain personal data. Only invite people who need access, and delete a lead if the person asks you to. The privacy policy should mention the enquiry and estimate forms.</span></div>
        </div>
      </div>
    </div>
  );
}
