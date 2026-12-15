import DCLogic from '../../runtime/DCLogic';
export default class Component extends DCLogic {
constructor(props) { super(props); this.state = Object.assign({ active: "how", step: 0 }, {}); }
componentDidMount() {
const ids = ["how", "works", "team", "credentials", "contact"];
try {
this._io = new IntersectionObserver((entries) => { entries.forEach((e) => { if (e.isIntersecting) this.setState({ active: e.target.id }); }); }, { rootMargin: '-35% 0px -60% 0px' });
ids.forEach((id) => { const el = document.getElementById(id); if (el) this._io.observe(el); });
} catch (err) {}

}
componentWillUnmount() { if (this._io) this._io.disconnect(); }
_process() {
const S = [
 { title: 'Define the brief', text: 'We set out what the aircraft has to do and what you need to decide.', ex: 'The routes you fly most, typical passenger numbers, and the airports and runways you need to reach.' },
 { title: 'Evaluate the options', text: 'We test each option against the brief and show the trade-offs plainly.', ex: 'Fixed and variable ownership costs at your expected hours, against chartering the same flying.' },
 { title: 'Work with your advisers and operators', text: 'We bring the aviation view to your legal, tax and technical advisers and your operator. Each specialist stays responsible for their own advice.', ex: 'Reviewing an operator’s performance and reporting before a contract renewal.' } ];
const i = this.state.step;
return {
 stepNo: '0' + (i + 1), stepExample: S[i].ex,
 prevStep: () => this.setState({ step: (this.state.step + 2) % 3 }), nextStep: () => this.setState({ step: (this.state.step + 1) % 3 }),
 steps: S.map((s, k) => ({ n: '0' + (k + 1), title: s.title, text: s.text, open: k === i, expanded: k === i ? 'true' : 'false', color: k === i ? '#FFFFFF' : 'rgba(255,255,255,0.55)', bar: k === i ? '100%' : '0%', pick: () => this.setState({ step: k }) }))
};
}


renderVals() {
const s = this.state;
const ids = ["how", "works", "team", "credentials", "contact"]; const labels = ["How we work", "Our process", "The team", "Credentials", "Get in touch"];
const jumps = ids.map((id, i) => ({ label: labels[i], href: '#' + id, current: s.active === id ? 'location' : 'false', color: s.active === id ? '#FFFFFF' : 'rgba(255,255,255,0.68)', line: s.active === id ? '#D4B668' : 'transparent' }));
return Object.assign({ jumps }, this._process());
}
}
