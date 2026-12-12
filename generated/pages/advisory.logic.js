import DCLogic from '../../runtime/DCLogic';
export default class Component extends DCLogic {
constructor(props) { super(props); this.state = { active: "role" }; }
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
const ids = ["role", "charter-or-acquire", "buy-and-own", "oversight", "aoc", "mandate", "engagement"];
const labels = ["Where we fit in", "Ownership", "Acquisition", "Owner Oversight", "AOC in Malta", "How we are paid", "Process"];
const jumps = ids.map((id, i) => ({ label: labels[i], href: '#' + id, current: s.active === id ? 'location' : 'false', color: s.active === id ? '#FFFFFF' : 'rgba(255,255,255,0.68)', line: s.active === id ? '#D4B668' : 'transparent' }));
return { jumps };
}
}
