import DCLogic from '../../runtime/DCLogic';
export default class Component extends DCLogic {
_utm() { try { const q = new URLSearchParams(window.location.search); const o = {}; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'].forEach((k) => { if (q.get(k)) o[k] = q.get(k); }); return o; } catch (e) { return {}; } }
_submit(e) {
  if (this.state.sending) return;
  const form = e && e.currentTarget && e.currentTarget.closest ? e.currentTarget.closest('form') : null;
  if (!form) { this.setState({ sent: true }); return; }
  const f = {}; form.querySelectorAll('[name]').forEach((el) => { f[el.name] = (el.value || '').trim(); });
  const adv = this.state.mode === 'advisory';
  let email = f.email || '', phone = f.phone || '';
  if (!adv && f.contact) { if (/@/.test(f.contact)) email = f.contact; else phone = f.contact; }
  if ((f.name || '').length < 2) { this.setState({ sendError: 'Please add your name.' }); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && (adv || phone.replace(/\D/g, '').length < 7)) { this.setState({ sendError: adv ? 'Please add a valid email address.' : 'Please add a valid email address or phone number.' }); return; }
  const body = adv
    ? { source: 'contact', name: f.name, email, phone, subject: this.state.decision, message: f.context || '', details: { clientType: f.clientType || '' } }
    : { source: 'contact', name: f.name, email, phone, subject: 'Charter request', message: f.extras ? 'Luggage or pets: ' + f.extras : '', details: { route: [f.from, f.to].filter(Boolean).join(' → '), passengers: f.pax || '', date: f.date || '', returnDate: f.returnDate || '', pets: f.extras || '' } };
  Object.assign(body, { website: f.website || '', startedAt: this._t0, page: window.location.pathname, utm: this._utm() });
  this.setState({ sending: true, sendError: '' });
  fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
    .then(({ ok, j }) => { if (ok && j.ok) this.setState({ sent: true, sending: false }); else this.setState({ sending: false, sendError: (j && j.error) || 'Sorry, that did not send. Please email advisory@pickajet.com.' }); })
    .catch(() => this.setState({ sending: false, sendError: 'Sorry, that did not send. Please email advisory@pickajet.com or WhatsApp +356 7900 1629.' }));
}

constructor(props) { super(props); this.state = { mode: 'advisory', sent: false, decision: 'Should we own an aircraft?', quiz: 'closed', q: 0, a: [] }; }
renderVals() {
if (!this._t0) this._t0 = Date.now();

const st = this.state;
const QS = [ { t: 'Do you own an aircraft today?', o: ['Yes', 'No'] }, { t: 'Are you considering buying an aircraft?', o: ['Yes', 'Possibly', 'No'] }, { t: 'Do you need a flight in the next few weeks?', o: ['Yes', 'No'] } ];
const answer = (val) => { const a = st.a.concat([val]); if (a.length >= 3) this.setState({ a, quiz: 'done' }); else this.setState({ a, q: a.length }); };
let res = { title: 'Advisory: ownership assessment', body: 'A short assessment of your flying against the cost and commitment of ownership.', mode: 'advisory', decision: 'Should we own an aircraft?', href: 'Advisory.dc.html', page: 'Advisory' };
if (st.quiz === 'done') { const [own, buy, flight] = st.a;
  if (own === 'Yes') res = { title: 'Owner Oversight', body: 'An independent review of costs, operator performance and aircraft care for the aircraft you already own.', mode: 'advisory', decision: 'Reviewing current arrangements', href: 'Oversight.dc.html', page: 'Owner Oversight' };
  else if (buy === 'Yes') res = { title: 'Advisory: acquisition and ownership', body: 'An acquisition and ownership strategy, with independent buyer representation if you want it.', mode: 'advisory', decision: 'How to buy and own an aircraft', href: 'Advisory.dc.html', page: 'Advisory' };
  else if (buy === 'Possibly') res = { title: 'Advisory: ownership assessment', body: 'We compare your expected flying with the full cost of ownership, so you know whether buying makes sense yet.', mode: 'advisory', decision: 'Should we own an aircraft?', href: 'Advisory.dc.html', page: 'Advisory' };
  else if (flight === 'Yes') res = { title: 'Private charter', body: 'Tell us the route, dates and passengers and we will source suitable aircraft from licensed operators.', mode: 'charter', decision: 'Not sure yet', href: 'Charter.dc.html', page: 'Charter' };
  else res = { title: 'A conversation with an adviser', body: 'Tell us a little about your situation and we will suggest where to start.', mode: 'advisory', decision: 'Not sure yet', href: 'Advisory.dc.html', page: 'Advisory' }; }
const quizVals = { quizClosed: st.quiz === 'closed', quizAsking: st.quiz === 'asking', quizDone: st.quiz === 'done', qNum: st.q + 1, qText: QS[Math.min(st.q, 2)].t,
  qOpts: QS[Math.min(st.q, 2)].o.map((label) => ({ label, pick: () => answer(label) })),
  startQuiz: () => this.setState({ quiz: 'asking', q: 0, a: [] }), resTitle: res.title, resBody: res.body, resHref: res.href, resPage: res.page,
  applyResult: () => this.setState({ mode: res.mode, decision: res.decision, sent: false, quiz: 'closed' }),
  decision: st.decision, setDecision: (e) => this.setState({ decision: e.target.value }) };
const adv = this.state.mode === 'advisory';
const sent = !!this.state.sent;
const advSteps = [
{ n: '01', title: 'We reply', body: 'Andrea reads your note and replies within 24 hours.' },
{ n: '02', title: 'A short call', body: 'We talk through the decision, what you have in place and who else is advising you.' },
{ n: '03', title: 'Written scope and fee', body: 'You receive a proposal setting out the work, who we act for and the fee. Nothing starts until you agree it.' }
];
const chSteps = [
{ n: '01', title: 'We check availability', body: 'We source suitable aircraft from licensed operators for your route and dates.' },
{ n: '02', title: 'You receive options', body: 'Aircraft, timings and price for each option, so you can compare them.' },
{ n: '03', title: 'We coordinate the trip', body: 'Once you confirm, we manage the details through to your journey.' }
];
return Object.assign(quizVals, {
advTab: adv, chTab: !adv,
sent: sent, showAdvisoryForm: adv && !sent, showCharterForm: !adv && !sent,
nextTitle: adv ? 'What happens next' : 'What happens with a charter request',
steps: adv ? advSteps : chSteps,
showAdvisory: () => this.setState({ mode: 'advisory', sent: false, sendError: '' }),
showCharter: () => this.setState({ mode: 'charter', sent: false, sendError: '' }),
send: (e) => this._submit(e), sendError: this.state.sendError || '', sending: !!this.state.sending,
reset: () => this.setState({ sent: false })
});
}
}
