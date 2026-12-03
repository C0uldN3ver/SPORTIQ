// Tijd tot eerste wedstrijdkaart (mediaan van 5). Faalt boven PERF_BUDGET_MS (standaard 1500 ms).
const { chromium } = require('playwright');
const base = require('./base').URL, budget = +(process.env.PERF_BUDGET_MS || 1500);
(async () => {
  const b = await chromium.launch(); const out = [];
  for (let i = 0; i < 5; i++) { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const t0 = Date.now();
    await p.goto(base + '#overview', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.daycard'); out.push(Date.now() - t0); await p.close(); }
  out.sort((a, c) => a - c); console.log('ms tot eerste wedstrijdkaart', out.join(','), 'mediaan', out[2], 'budget', budget); await b.close();
  process.exit(out[2] <= budget ? 0 : 1);
})();
