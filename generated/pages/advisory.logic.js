import DCLogic from '../../runtime/DCLogic';
export default class Component extends DCLogic {
constructor(props) { super(props); this.state = Object.assign({ active: "role" }, { hours: 150, calcCat: 'mid' }); }
componentDidMount() {
const ids = ["role", "charter-or-acquire", "buy-and-own", "oversight", "aoc", "mandate", "engagement"];
try {
this._io = new IntersectionObserver((entries) => { entries.forEach((e) => { if (e.isIntersecting) this.setState({ active: e.target.id }); }); }, { rootMargin: '-35% 0px -60% 0px' });
ids.forEach((id) => { const el = document.getElementById(id); if (el) this._io.observe(el); });
} catch (err) {}

}
componentWillUnmount() { if (this._io) this._io.disconnect(); }

renderVals() {
const s = this.state;
const ids = ["role", "charter-or-acquire", "buy-and-own", "oversight", "aoc", "mandate", "engagement"]; const labels = ["Our role", "Ownership", "Acquisition", "Owner Oversight", "AOC in Malta", "How we are paid", "Process"];
const jumps = ids.map((id, i) => ({ label: labels[i], href: '#' + id, current: s.active === id ? 'location' : 'false', color: s.active === id ? '#FFFFFF' : 'rgba(255,255,255,0.68)', line: s.active === id ? '#D4B668' : 'transparent' }));
return Object.assign({ jumps }, (() => { 
const C = { light: { label: 'light jet', rate: 4500, fixed: 650000, v: 1800 }, mid: { label: 'midsize jet', rate: 6250, fixed: 1000000, v: 2600 }, super: { label: 'super-midsize jet', rate: 7750, fixed: 1500000, v: 3200 }, heavy: { label: 'heavy jet', rate: 11750, fixed: 2600000, v: 4800 } };
const c = C[s.calcCat] || C.mid, h = s.hours;
const charter = h * c.rate, own = c.fixed + h * c.v, be = Math.round(c.fixed / (c.rate - c.v) / 5) * 5;
const mx = Math.max(charter, own);
const eur = (x) => x >= 1e6 ? '€' + (x / 1e6).toFixed(2) + 'm' : '€' + Math.round(x / 1000) + 'k';
const diff = Math.abs(own - charter);
const verdict = charter < own ? 'At ' + h + ' hours, charter is about ' + eur(diff) + ' a year cheaper.' : 'At ' + h + ' hours, ownership is about ' + eur(diff) + ' a year cheaper.';
const hoursHint = h < 80 ? 'a few trips a month in season.' : h < 200 ? 'regular business travel, two or three flights most weeks.' : h < 350 ? 'frequent travel, several flights every week.' : 'very intensive use, close to full-time.';
return { hours: h, calcCat: s.calcCat, setHours: (e) => this.setState({ hours: Number(e.target.value) }), setCalcCat: (e) => this.setState({ calcCat: e.target.value }),
 verdict, breakEven: be, catLabel: c.label, charterCost: eur(charter), ownCost: eur(own), charterPct: (charter / mx * 100).toFixed(1), ownPct: (own / mx * 100).toFixed(1),
 rateTxt: '€' + c.rate.toLocaleString('en-GB'), fixedTxt: eur(c.fixed), varTxt: '€' + c.v.toLocaleString('en-GB'), hoursHint }; })() || {});
}
}
