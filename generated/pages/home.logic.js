import DCLogic from '../../runtime/DCLogic';
export default class Component extends DCLogic {
constructor(props) { super(props); this.state = { step: 0 }; }
renderVals() {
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
}
