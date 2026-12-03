// Alle routes × breedtes (blueprint p.13: 320/390/430/1440) × Simple/Advanced: geen overloop, h1 aanwezig, geen JS-fouten.
const { chromium } = require('playwright');
const base = require('./base').URL;
const routes = ['overview','matches','match-m01','match-f01','lab','journal','players','player-p29','clubs','club-t01','managers','tactics','cohesion','form','rolefit','style','scanner','context','external','sources','backtest','forward','forensics','learning','agents','agent-a7','warehouse','system','profile','research','blueprint','dev','match-m07','match-p01'];
const widths = (process.env.WIDTHS || '320,390,430,768,1440').split(',').map(Number);
(async () => {
  const b = await chromium.launch(); let fails = 0, n = 0;
  for (const mode of ['simple', 'advanced']) for (const w of widths) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
    await ctx.addInitScript(m => { localStorage.setItem('sportiq-mode', JSON.stringify(m)); }, mode);
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_/.test(m.text())) errs.push('console ' + m.text()); });
    await p.goto(base + '#overview'); await p.waitForTimeout(200);
    for (const r of routes) {
      await p.evaluate(h => { location.hash = h; }, '#' + r); await p.waitForTimeout(90); n++;
      const info = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1: !!document.querySelector('h1'), bad: (document.querySelector('.banner.red') || {}).textContent || '' }));
      if (info.sw > info.cw + 1 || /Fout/.test(info.bad) || !info.h1) { fails++; console.log('FAIL', mode, w, r, JSON.stringify(info)); }
    }
    if (errs.length) { fails++; console.log('FAIL', mode, w, 'js-fouten', errs.slice(0, 6)); }
    await ctx.close();
  }
  await b.close();
  console.log(`${n - fails}/${n} route-renders zonder problemen`);
  process.exit(fails ? 1 : 0);
})();
