"use client";
// The dashboard's Analytics page: visitors, page views and leads, from the site's own cookieless counter.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, useData, Loading, ErrorNote } from './ui';

const nf = (n) => Number(n || 0).toLocaleString('en-GB');
const dayLabel = (d, long) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' });
const METRICS = [['visitors', 'Visitors'], ['views', 'Page views'], ['leads', 'Leads']];
const SOURCE_NAMES = { direct: 'Direct or typed in', 'google.com': 'Google search', 'google-ads': 'Google Ads', 'bing.com': 'Bing', 'duckduckgo.com': 'DuckDuckGo', 'linkedin.com': 'LinkedIn', 'lnkd.in': 'LinkedIn', 'instagram.com': 'Instagram', 'l.instagram.com': 'Instagram', 'facebook.com': 'Facebook', 'm.facebook.com': 'Facebook', 'l.facebook.com': 'Facebook', 't.co': 'X (Twitter)', 'chatgpt.com': 'ChatGPT', 'claude.ai': 'Claude', 'perplexity.ai': 'Perplexity' };
const DEVICE_NAMES = { mobile: 'Phone', desktop: 'Computer', tablet: 'Tablet' };
const PAGE_NAMES = { '/': 'Homepage', '/advisory': 'Advisory', '/owner-oversight': 'Owner Oversight', '/charter': 'Charter', '/insights': 'Insights', '/about': 'About', '/contact': 'Contact' };
const pageName = (p) => p === '(other)' ? 'Addresses that are not pages' : PAGE_NAMES[p] || p.replace(/^\/charter\/destinations\//, 'Charter to ').replace(/^\/insights\//, 'Article: ').replace(/-/g, ' ');
let regions = null;
const countryName = (c) => { try { regions = regions || new Intl.DisplayNames(['en-GB'], { type: 'region' }); return regions.of(c) || c; } catch { return c; } };

function niceMax(v) {
  // The top of the scale: a round number that divides into four whole steps.
  if (v <= 4) return 4;
  if (v <= 8) return 8;
  const p = Math.pow(10, Math.floor(Math.log10(v))); const m = v / p;
  return Math.round((m <= 1.2 ? 1.2 : m <= 1.6 ? 1.6 : m <= 2 ? 2 : m <= 4 ? 4 : m <= 6 ? 6 : m <= 8 ? 8 : 10) * p);
}

// One measure over time. A single series, so no legend: the tabs above name it. Hover or focus shows each day.
function LineChart({ series, metric, label }) {
  const box = useRef(null);
  const [hover, setHover] = useState(-1);
  const vals = series.map((d) => d[metric]);
  const max = niceMax(Math.max(...vals, 1));
  const n = series.length;
  const x = (i) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v) => 100 - (v / max) * 100;
  const path = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(' ');
  const ticks = [0, max / 4, max / 2, (max * 3) / 4, max];
  const at = (clientX) => { const r = box.current.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1)))); };
  const h = hover >= 0 ? series[hover] : null;
  const marks = n <= 8 ? series.map((_, i) => i) : [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1];
  return (
    <div className="pa-chart">
      <div className="pa-chart-y" aria-hidden="true">{ticks.slice().reverse().map((t) => <span key={t}>{nf(Math.round(t))}</span>)}</div>
      <div className="pa-chart-plot" ref={box} tabIndex={0} role="img" aria-label={`${label} per day. Use the left and right arrow keys to read each day.`}
        onMouseMove={(e) => setHover(at(e.clientX))} onMouseLeave={() => setHover(-1)}
        onTouchStart={(e) => setHover(at(e.touches[0].clientX))} onTouchMove={(e) => setHover(at(e.touches[0].clientX))}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); setHover((i) => Math.min(n - 1, i + 1)); } if (e.key === 'ArrowLeft') { e.preventDefault(); setHover((i) => Math.max(0, (i < 0 ? n : i) - 1)); } }} onBlur={() => setHover(-1)}>
        {ticks.map((t) => <i key={t} className="pa-chart-grid" style={{ top: `${y(t)}%` }} />)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={path} fill="none" stroke="var(--navy)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
        {n === 1 ? <i className="pa-chart-dot" style={{ left: '50%', top: `${y(vals[0])}%` }} /> : null}
        {h ? <><i className="pa-chart-cross" style={{ left: `${x(hover)}%` }} /><i className="pa-chart-dot" style={{ left: `${x(hover)}%`, top: `${y(h[metric])}%` }} />
          <div className="pa-chart-tip" role="status" style={{ left: `${x(hover)}%`, transform: `translateX(${x(hover) > 70 ? '-100%' : x(hover) < 30 ? '0' : '-50%'})` }}><small>{dayLabel(h.day, true)}</small><b>{nf(h[metric])}</b> {label.toLowerCase()}</div></> : null}
      </div>
      <div className="pa-chart-x" aria-hidden="true">{marks.map((i) => <span key={i} style={{ left: `${x(i)}%`, transform: `translateX(${i === 0 ? '0' : i === n - 1 ? '-100%' : '-50%'})` }}>{dayLabel(series[i].day)}</span>)}</div>
    </div>
  );
}

// A ranked list with a thin bar for each row. Values are written out, so the bar is never the only cue.
function BarList({ rows, name = (x) => x, empty = 'Nothing yet.', unit = '' }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (!rows.length) return <p className="pa-small pa-muted" style={{ margin: 0 }}>{empty}</p>;
  return (
    <ul className="pa-rank">
      {rows.map((r) => (
        <li key={r.name} title={`${name(r.name)}: ${nf(r.value)}${unit}`}>
          <span className="n">{name(r.name)}</span><span className="v">{nf(r.value)}</span>
          <span className="b" aria-hidden="true"><i style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} /></span>
        </li>
      ))}
    </ul>
  );
}

function Stat({ label, value, prev, now, suffix = '', note, accent }) {
  let delta = null;
  if (prev > 0) { const pct = Math.round(((now - prev) / prev) * 100); delta = `${pct > 0 ? 'Up' : pct < 0 ? 'Down' : 'No change'}${pct ? ` ${Math.abs(pct)}%` : ''} on the period before`; }
  else if (now > 0) delta = 'No earlier figures to compare';
  return <div className={'pa-card pa-stat' + (accent ? ' pa-accent' : '')}><small>{label}</small><b>{value}{suffix}</b><span>{note || delta || 'No visits counted yet'}</span></div>;
}

export default function Analytics() {
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState('visitors');
  const [table, setTable] = useState(false);
  const [skip, setSkip] = useState(true);
  const { data, error, loading, reload } = useData(`/api/admin/analytics?days=${days}`, [days]);
  useEffect(() => { try { setSkip(window.localStorage.getItem('pj-no-track') !== '0'); } catch (e) {} }, []);
  const toggleSkip = (on) => { setSkip(on); try { window.localStorage.setItem('pj-no-track', on ? '1' : '0'); } catch (e) {} };
  const label = useMemo(() => (METRICS.find((m) => m[0] === metric) || METRICS[0])[1], [metric]);
  if (error) return <div className="pa-page"><ErrorNote error={error} retry={reload} /></div>;
  if (loading && !data) return <div className="pa-page"><Loading rows={6} /></div>;
  const t = data.totals, p = data.previous;
  const rate = t.visitors ? (t.leads / t.visitors) * 100 : 0, prate = p.visitors ? (p.leads / p.visitors) * 100 : 0;
  const ev = data.events || {};
  const none = !data.firstDay;
  return (
    <div className="pa-page">
      <div className="pa-head">
        <div><h1>Analytics</h1><p>Who is visiting the website, where they come from, and what turns into an enquiry.</p></div>
        <div className="pa-actions">
          <select className="pa-select" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period" style={{ width: 'auto' }}>
            <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>
      {!data.configured ? <div className="pa-note" style={{ marginBottom: 20 }}><Icon name="info" /><span>Analytics needs the leads database. Connect it under Settings, then visits are counted from that moment.</span></div> : null}
      {data.configured && none ? <div className="pa-note" style={{ marginBottom: 20 }}><Icon name="info" /><span>Counting has just been switched on. Figures appear here as people visit the site; visits from this dashboard’s users are left out.</span></div> : null}
      <div className="pa-grid pa-g-4">
        <Stat label="Visitors" value={nf(t.visitors)} now={t.visitors} prev={p.visitors} accent />
        <Stat label="Page views" value={nf(t.views)} now={t.views} prev={p.views} />
        <Stat label="Leads" value={nf(t.leads)} now={t.leads} prev={p.leads} />
        <Stat label="Visitors who enquire" value={rate.toFixed(rate < 10 ? 1 : 0)} suffix="%" now={rate} prev={prate} note={t.visitors ? `${nf(t.leads)} of ${nf(t.visitors)} visitors` : ''} />
      </div>

      <section className="pa-card" style={{ marginTop: 20 }}>
        <div className="pa-card-h">
          <div className="pa-seg" role="tablist" aria-label="Measure">{METRICS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={metric === k} className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>{l}</button>)}</div>
          <button type="button" className="pa-linkbtn" onClick={() => setTable(!table)}>{table ? 'Show the chart' : 'Show as a table'}</button>
        </div>
        <div className="pa-card-b">
          {table ? (
            <div className="pa-tablewrap"><table className="pa-table"><thead><tr><th>Day</th><th>Visitors</th><th>Page views</th><th>Leads</th></tr></thead>
              <tbody>{data.series.slice().reverse().map((d) => <tr key={d.day}><td>{dayLabel(d.day, true)}</td><td>{nf(d.visitors)}</td><td>{nf(d.views)}</td><td>{nf(d.leads)}</td></tr>)}</tbody></table></div>
          ) : <LineChart series={data.series} metric={metric} label={label} />}
        </div>
      </section>

      <div className="pa-grid pa-g-2" style={{ marginTop: 20 }}>
        <section className="pa-card"><div className="pa-card-h"><h2>Most viewed pages</h2></div><div className="pa-card-b"><BarList rows={data.pages} name={pageName} unit=" views" empty="No page views counted yet." /></div></section>
        <section className="pa-card"><div className="pa-card-h"><h2>Where visitors come from</h2></div><div className="pa-card-b"><BarList rows={data.sources} name={(s) => SOURCE_NAMES[s] || s} unit=" visits" empty="No visits counted yet." /></div></section>
        <section className="pa-card"><div className="pa-card-h"><h2>First page people land on</h2></div><div className="pa-card-b"><BarList rows={data.landings} name={pageName} unit=" visits" empty="No visits counted yet." /></div></section>
        <section className="pa-card"><div className="pa-card-h"><h2>Countries</h2></div><div className="pa-card-b"><BarList rows={data.countries} name={countryName} unit=" views" empty="No visits counted yet." /></div></section>
        <section className="pa-card"><div className="pa-card-h"><h2>Enquiries</h2><a href="/admin/leads">Open leads</a></div><div className="pa-card-b">
          <BarList rows={[{ name: 'Flight requests', value: data.leadKinds.flight }, { name: 'Price estimates', value: data.leadKinds.estimate }, { name: 'Advisory enquiries', value: data.leadKinds.advisory }]} />
          {data.leadPages.length ? <><p className="pa-sub">Pages they were sent from</p><BarList rows={data.leadPages} name={pageName} /></> : null}
        </div></section>
        <section className="pa-card"><div className="pa-card-h"><h2>Clicks and devices</h2></div><div className="pa-card-b">
          <BarList rows={[{ name: 'WhatsApp', value: ev.whatsapp || 0 }, { name: 'Phone number', value: ev.call || 0 }, { name: 'Email address', value: ev.email || 0 }, { name: 'Buttons inside articles', value: ev.article_cta || 0 }]} unit=" clicks" />
          <p className="pa-sub">Devices</p><BarList rows={data.devices} name={(d) => DEVICE_NAMES[d] || d} unit=" views" empty="No visits counted yet." />
        </div></section>
      </div>

      <section className="pa-card" style={{ marginTop: 20 }}>
        <div className="pa-card-b pa-small" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 28px', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="pa-muted" style={{ maxWidth: 640 }}>Counted by the website itself, without cookies. A visitor is one person on one day, so someone who returns on another day is counted again. Search-engine robots and anyone signed in to this dashboard are left out.{data.firstDay ? ` Counting started on ${dayLabel(data.firstDay, true)}.` : ''}</span>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={skip} onChange={(e) => toggleSkip(e.target.checked)} /> Do not count visits from this browser</label>
        </div>
      </section>
    </div>
  );
}
