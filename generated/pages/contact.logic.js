import DCLogic from '../../runtime/DCLogic';
export default class Component extends DCLogic {
_utm() { try { const q = new URLSearchParams(window.location.search); const o = {}; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'].forEach((k) => { if (q.get(k)) o[k] = q.get(k); }); return o; } catch (e) { return {}; } }
_today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
_focus(id) { setTimeout(() => { try { const el = document.getElementById(id); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } } catch (e) {} }, 30); }
_submit(e) {
  e && e.preventDefault && e.preventDefault();
  const st = this.state; if (st.sending) return;
  const adv = st.mode === 'advisory';
  const t = (v) => String(v || '').trim();
  const name = t(st.name), email = t(st.email), phone = t(st.phone), msg = t(st.msg), from = t(st.from), to = t(st.to);
  const err = {};
  if (!adv) { if (from.length < 2) err.from = 1; if (to.length < 2) err.to = 1; if (!st.dep || st.dep < this._today()) err.dep = 1; if (st.ret && st.dep && st.ret < st.dep) err.ret = 1; }
  if (name.length < 2) err.name = 1;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) err.email = 1;
  if (!/^\+\d[\d\s().-]{6,}$/.test(phone) || phone.replace(/\D/g, '').length < 8) err.phone = 1;
  if (adv && msg.length < 10) err.msg = 1;
  const order = adv ? ['name', 'email', 'phone', 'msg'] : ['from', 'to', 'dep', 'ret', 'name', 'email', 'phone'];
  const first = order.find((k) => err[k]);
  if (first) { this.setState({ err, sendError: '' }); this._focus('ct-' + first); return; }
  const TOPIC = this._topics().find((x) => x.id === st.topic) || this._topics()[0];
  const body = adv
    ? { source: 'contact', name, email, phone, subject: TOPIC.subject, message: msg, details: {} }
    : { source: 'quote', subject: 'Flight request', name, email, phone, message: msg, details: { route: from + ' → ' + to, trip: st.ret ? 'Return' : 'One way', date: st.dep, returnDate: st.ret || '', passengers: String(st.pax) } };
  Object.assign(body, { website: st.website || '', startedAt: this._t0, page: window.location.pathname, utm: this._utm() });
  this.setState({ sending: true, sendError: '', err: {} });
  fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
    .then(({ ok, j }) => { if (ok && j.ok) { this.setState({ sent: true, sending: false, copySent: !!j.copySent, sentMode: st.mode }); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (x) {} } else this.setState({ sending: false, sendError: (j && j.error) || 'Sorry, that did not send. Please try again, or email ' + (adv ? 'advisory' : 'sales') + '@pickajet.com.' }); })
    .catch(() => this.setState({ sending: false, sendError: 'Sorry, that did not send. Please try again, or message us on WhatsApp at +356 7900 1629.' }));
}
_loadAirports() { if (this._ap) return; this._ap = true; fetch('/assets/86ded3cc83007894a088b945724ae7fd.json').then((r) => r.json()).then((rows) => this.setState({ airports: rows })).catch(() => { this._ap = false; }); }
_search(q) {
  const rows = this.state.airports; if (!rows) return [];
  const t = String(q || '').trim().toLowerCase(); if (t.length < 2) return [];
  const scored = [];
  for (const row of rows) {
    const iata = (row[1] || '').toLowerCase(), icao = row[0].toLowerCase(), name = row[2].toLowerCase(), city = (row[3] || '').toLowerCase(), country = (row[4] || '').toLowerCase();
    let sc = -1;
    if (iata === t || icao === t) sc = 100; else if (city.startsWith(t)) sc = 60; else if (name.startsWith(t)) sc = 50; else if (city.includes(t) || name.includes(t)) sc = 30; else if (country.startsWith(t)) sc = 10;
    if (sc >= 0) scored.push([sc + (row[7] ? 5 : 0), row]);
  }
  scored.sort((x, y) => y[0] - x[0]);
  return scored.slice(0, 6).map((x) => x[1]);
}
_topics() { return [
  { id: 'acquisition', label: 'Acquisition', subject: 'Acquisition' },
  { id: 'oversight', label: 'Owner oversight', subject: 'Owner oversight' },
  { id: 'aoc', label: 'AOC certification in Malta', subject: 'AOC certification in Malta' },
  { id: 'other', label: 'Other', subject: 'Other' } ]; }

constructor(props) { super(props); this.state = { mode: 'advisory', topic: 'acquisition', name: '', email: '', phone: '', msg: '', from: '', to: '', dep: '', ret: '', pax: 2, website: '', err: {}, sent: false, sending: false, sendError: '' }; }
componentDidMount() {
  try { const h = (window.location.hash || '').replace('#', '').toLowerCase(); const q = new URLSearchParams(window.location.search); const k = h || (q.get('type') || q.get('topic') || '').toLowerCase();
    if (k === 'flight' || k === 'charter') this.setState({ mode: 'charter' });
    else { const map = { own: 'acquisition', buy: 'acquisition', acquisition: 'acquisition', oversight: 'oversight', aoc: 'aoc', other: 'other', unsure: 'other' }; if (map[k]) this.setState({ mode: 'advisory', topic: map[k] }); } } catch (e) {}
}
renderVals() {
if (!this._t0) this._t0 = Date.now();
const st = this.state, adv = st.mode === 'advisory', E = st.err || {};
const setv = (k) => (e) => { const v = e.target.value; const err = Object.assign({}, this.state.err); delete err[k]; this.setState(k === 'from' || k === 'to' ? { [k]: v, err, open: k } : { [k]: v, err }); };
const out = {
  notSent: !st.sent, sent: !!st.sent, advOn: adv ? 'true' : 'false', chOn: adv ? 'false' : 'true', showAdv: adv, showCh: !adv,
  showAdvisory: () => this.setState({ mode: 'advisory', sendError: '', err: {} }), showCharter: () => this.setState({ mode: 'charter', sendError: '', err: {} }),
  topics: this._topics().map((x) => ({ label: x.label, on: st.topic === x.id ? 'true' : 'false', pick: () => this.setState({ topic: x.id }) })),
  today: this._today(), retMin: st.dep || this._today(),
  pax: st.pax, paxDown: () => this.setState({ pax: Math.max(1, this.state.pax - 1) }), paxUp: () => this.setState({ pax: Math.min(19, this.state.pax + 1) }),
  submit: (e) => this._submit(e), sending: !!st.sending, sendError: st.sendError || '',
  advBtn: st.sending ? 'Sending…' : 'Send enquiry', chBtn: st.sending ? 'Sending…' : 'Request flight options',
  website: st.website, on_website: setv('website'),
  nextTitle: adv ? 'What happens next' : 'What happens with a flight request',
  steps: adv ? [
    { n: '01', title: 'We reply', body: 'An adviser reads your note and replies within 24 hours.' },
    { n: '02', title: 'A short call', body: 'We talk through the decision, what you have in place and who else is advising you.' },
    { n: '03', title: 'Written scope and fee', body: 'You receive a proposal setting out the work, who we act for and the fee. Nothing starts until you agree it.' } ] : [
    { n: '01', title: 'We check availability', body: 'We source suitable aircraft from licensed operators for your route and dates.' },
    { n: '02', title: 'You receive options', body: 'Aircraft, timings and price for each option, so you can compare them.' },
    { n: '03', title: 'We coordinate the trip', body: 'Once you confirm, we manage the details through to your journey.' } ],
  doneEyebrow: st.sentMode === 'charter' ? 'Flight request sent' : 'Enquiry sent',
  doneTitle: 'Thank you' + (String(st.name || '').trim() ? ', ' + String(st.name).trim().split(/\s+/)[0] : '') + '. ' + (st.sentMode === 'charter' ? 'Our charter team has your request.' : 'Your enquiry is with us.'),
  doneBody: (st.sentMode === 'charter' ? 'We will come back to you with aircraft options within 24 hours.' : 'An adviser will reply within 24 hours to arrange a short call.') + (st.copySent ? ' A copy of your request is on its way to ' + st.email + '.' : ''),
  reset: () => this.setState({ sent: false, msg: '', sendError: '' })
};
const short = (n) => String(n).replace(/\s+International Airport$/i, '').replace(/\s+Airport$/i, '');
['from', 'to'].forEach((k) => {
  const open = st.open === k;
  const sugs = open ? this._search(st[k]).map((row) => ({ code: row[1] || row[0], name: short(row[2]), place: [row[3], row[4]].filter(Boolean).join(', '), pick: (e) => { e && e.preventDefault && e.preventDefault(); const err = Object.assign({}, this.state.err); delete err[k]; this.setState({ [k]: short(row[2]) + ' (' + (row[1] || row[0]) + ')', open: '', err }); } })) : [];
  out[k + 'Sugs'] = sugs; out[k + 'Open'] = open && sugs.length > 0; out[k + 'Exp'] = open && sugs.length > 0 ? 'true' : 'false';
  out['focus_' + k] = () => { this._loadAirports(); this.setState({ open: k }); };
  out['blur_' + k] = () => setTimeout(() => { if (this.state.open === k) this.setState({ open: '' }); }, 150);
});
const dl = (v) => { try { return v ? new Date(v + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; } catch (e) { return v; } };
Object.assign(out, { depLabel: dl(st.dep) || 'Add date', retLabel: dl(st.ret) || 'Add date', depEmpty: st.dep ? 'false' : 'true', retEmpty: st.ret ? 'false' : 'true', hasRet: !!st.ret,
  clearRet: () => { const err = Object.assign({}, this.state.err); delete err.ret; this.setState({ ret: '', err }); },
  pickDate: (e) => { try { e.currentTarget.showPicker && e.currentTarget.showPicker(); } catch (x) {} } });
['name', 'email', 'phone', 'msg', 'from', 'to', 'dep', 'ret'].forEach((k) => { out[k] = st[k]; out['on_' + k] = setv(k); out['err_' + k] = !!E[k]; out['inv_' + k] = E[k] ? 'true' : 'false'; });
return out;
}
}
