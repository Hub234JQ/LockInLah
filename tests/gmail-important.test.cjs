const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const load = () => { const window = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../frontend/js/gmail-reader.js'), 'utf8'))(window); return window.gmailBox.important; };
const m = (sub, from, lb = []) => ({ sub, from, addr: (/<([^>]+)>/.exec(from) || [, from])[1], s: '', lb });
test('only important mail shows: no codes, receipts, account notices or newsletters', () => {
  const I = load();
  for (const x of [m('855900 is your sign-in code', 'App <no-reply@a.com>'), m('PayNow transfer made', 'Notifications@ocbc.com', ['IMPORTANT']), m('iBanking Alerts', 'ibanking.alert@dbs.com'), m('Your account is ready', 'App <hello@a.com>'), m('Weekly digest', 'Site <news@x.com>'), m('Hi there', 'Shop <a@b.com>', ['CATEGORY_PROMOTIONS'])]) assert.equal(I(x), false, x.sub);
  for (const x of [m('ST0502 test moved to Friday', 'Mr Tan <tan@nyp.edu.sg>', ['IMPORTANT']), m('Can we meet tomorrow?', 'Alex <alex@gmail.com>'), m('Project 2027 plan', 'Mr Tan <tan@nyp.edu.sg>', ['IMPORTANT'])]) assert.equal(I(x), true, x.sub);
});
