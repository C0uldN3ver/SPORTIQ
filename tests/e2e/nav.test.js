// Blueprint p.10: deep links, browser-back/forward, rotatie.
const { chromium } = require('playwright');
const base = require('./base').URL;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); const R = [];
  for (const r of ['match-m01', 'club-t01', 'player-p29', 'agent-a11', 'match-m07', 'dev']) { await p.goto(base + '#' + r); await p.waitForTimeout(200); R.push(['deeplink ' + r, await p.evaluate(() => !!document.querySelector('#main h1') && !document.querySelector('.banner.red'))]); }
  await p.goto(base + '#overview'); await p.waitForTimeout(150); await p.click('.daycard .si-btn--primary'); await p.waitForTimeout(150); await p.click('.utabs [data-val="form"]'); await p.waitForTimeout(100);
  await p.goBack(); await p.waitForTimeout(200); R.push(['browser-back naar home', await p.evaluate(() => location.hash === '#overview' && !!document.querySelector('.daycard'))]);
  await p.goForward(); await p.waitForTimeout(200); R.push(['browser-forward', await p.evaluate(() => location.hash === '#match-m01')]);
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(200); R.push(['rotatie liggend zonder overloop', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)]);
  R.push(['js-fouten', errs.length === 0]); R.forEach(r => console.log(r[1] ? 'PASS' : 'FAIL', r[0])); await b.close();
  process.exit(R.every(r => r[1]) ? 0 : 1);
})();
