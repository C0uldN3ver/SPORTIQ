// Statische broncodescan: geen emoji, geen netwerkverkeer, geen LLM-aanroep, geen sleutels, geen winstclaims, kleurtokens.
const fs = require('fs'), dir = require('./base').DIR;
const files = fs.readdirSync(dir).filter(f => /\.(js|html|css)$/.test(f));
const all = files.map(f => [f, fs.readFileSync(dir + f, 'utf8')]);
const app = all.filter(([f]) => /\.(js|html)$/.test(f));
const R = []; const ok = (id, c, i) => { R.push([id, c ? 'PASS' : 'FAIL', i || '']); console.log(c ? 'PASS' : 'FAIL', id, i || ''); };
const hits = (list, re) => list.flatMap(([f, s]) => (s.match(re) || []).map(m => f + ':' + m.slice(0, 40)));
const emo = hits(all, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/gu); ok('07.07 geen emoji', !emo.length, emo.slice(0, 5).join(' '));
const net = hits(app, /\b(fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|navigator\.sendBeacon|import\s*\()/g); ok('18.04/19.03/20.04/27.03 geen netwerkverkeer vanuit app-code (geen scraper, geen bookmaker, geen betaling)', !net.length, net.join(' '));
const llm = hits(app, /openai|anthropic|\/v1\/messages|completions|gpt-|claude-/gi); ok('17.11 geen taalmodelaanroep (percentages alleen uit wiskunde)', !llm.length, llm.join(' '));
const keys = hits(all, /(api[_-]?key|secret|token)\s*[:=]\s*['"][A-Za-z0-9_\-]{12,}['"]|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}/gi); ok('28.03 geen API-sleutels of geheimen', !keys.length, keys.join(' '));
const claims = hits(app.filter(([f]) => f !== 'spec.js'), /gegarandeerd(e)? (winst|uitslag|rendement)|zekere (winst|tip)|risicovrij|100% zeker|guaranteed/gi); ok('03.01/26.04/30.03 geen garantie- of winstclaims', !claims.length, claims.join(' '));
const css = all.filter(([f]) => f.endsWith('.css')).map(x => x[1]).join('\n').toUpperCase();
const cols = ['#041A13', '#09291D', '#086344', '#E8BC59', '#FFE7A3', '#F7D54A', '#791C38', '#F6F5ED'], miss = cols.filter(c => !css.includes(c)); ok('06.01 acht officiële kleuren als tokens aanwezig', !miss.length, miss.length ? 'ontbreekt: ' + miss.join(',') : cols.join(' '));
const ext = hits(all.filter(([f]) => f.endsWith('.html')), /(src|href)="https?:\/\/[^"]+"/g); ok('info externe bronnen in index.html', true, ext.join(' ') || 'geen');
fs.writeFileSync(require('./base').OUT + '/scan.csv', 'test;resultaat;details\n' + R.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';')).join('\n'));
process.exit(R.every(r => r[1] === 'PASS') ? 0 : 1);
