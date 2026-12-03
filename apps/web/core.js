/* SPORTIQ core: helpers, state, journal, charts, router, events */
window.C = (function () {
  'use strict';
  const D = window.SQ, M = D.math, VIS = window.VIS, ic = VIS.ic;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pc = (p, d) => (p * 100).toFixed(d == null ? 1 : d).replace('.', ',') + '%';
  const dc = (x, d) => Number(x).toFixed(d == null ? 2 : d).replace('.', ',');
  const nl = n => Number(n).toLocaleString('nl-NL');
  const DAYS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], MON = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  /* Tijdzones (Blueprint V4 p.8/p.15): demotijden zijn opgeslagen als Europe/Amsterdam-wandtijd, intern omgerekend naar UTC
     en getoond in de tijdzone van de gebruiker (standaard Europe/Amsterdam) — onafhankelijk van de tijdzone van de browser. */
  const TZS = ['Europe/Amsterdam', 'Europe/London', 'Europe/Madrid', 'America/New_York', 'UTC'];
  const lastSun = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return d.getUTCDate() - d.getUTCDay(); };
  const utcMs = s => { const m = String(s).match(/(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d))?/); const y = +m[1], mo = +m[2] - 1, g = Date.UTC(y, mo, +m[3], m[4] == null ? 12 : +m[4], m[5] == null ? 0 : +m[5]) - 3600000; return g >= Date.UTC(y, 2, lastSun(y, 2), 1) && g < Date.UTC(y, 9, lastSun(y, 9), 1) ? g - 3600000 : g; };
  const utcIso = s => new Date(utcMs(s)).toISOString().slice(0, 16) + 'Z';
  const tzParts = (ms, tz) => { const o = {}; new Intl.DateTimeFormat('nl-NL', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23', timeZoneName: 'short' }).formatToParts(ms).forEach(x => { o[x.type] = x.value; }); return o; };
  const ko = s => { const p = tzParts(utcMs(s), S.tz); return `${p.weekday.replace('.', '')} ${+p.day} ${MON[+p.month - 1]} • ${p.hour}:${p.minute}`; };
  const localDay = s => { const p = tzParts(utcMs(s), S.tz); return `${p.year}-${p.month}-${p.day}`; };
  const tzAbbr = s => tzParts(utcMs(s), S.tz).timeZoneName;
  const day = s => s.slice(0, 10);
  const tn = id => D.team(id).name;
  const sc = (h, a) => `${h}–${a}`;
  const fixName = f => `${tn(f.home)} – ${tn(f.away)}`;
  const now = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const minus = (s, h) => { const p = tzParts(utcMs(s) - h * 3600000, 'Europe/Amsterdam'); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`; };

  /* ---------- state ---------- */
  const S = {
    route: 'overview', param: null,
    filters: { comp: 'all', day: 'all', q: '', type: 'score', cov: 0 },
    lab: { h: 1.6, a: 1.1, rho: -0.08, w: 0.5, model: 'poisson', n: 5, sel: null, fx: '' },
    matchTab: 'overview', scen: 'A',
    pf: { q: '', team: 'all', pos: 'all', sort: 'minutes', dir: -1 },
    clubComp: 'all', mgr: 'c02', club: null,
    tac: { a: '4-3-3', b: '4-2-3-1', phase: 'base' },
    coh: 't01', form: { team: 't01', win: 5, hl: 4 }, role: { p: null, opp: 't02', scen: 'A' }, style: { a: 't01', b: 't02' },
    scan: { fx: 'm01', w: [1, 1, 1, 1, 1], k: 137, regime: false },
    ctx: 'm01', ext: 'A', extComp: null, ev: { p: 0.55, o: 1.8 }, sub: { n: 100, price: 39.99 }, be: { fixed: 600, vari: 5, net: 30 },
    ag: { group: 'all', status: 'all', sel: null, log: [] },
    sys: { state: 'normal', step: 2 },
    gate: { unseen: false, regress: false, cover: false, repro: false, leak: false, human: false }, champion: 'V1', relLog: [],
    fsel: 'f01', ftags: {}, outcomes: {}, journal: [], audit: [], conflict: null, entryForm: null, apiOut: null,
    home: { day: 'today', comp: 'all', fav: false, sort: 'time' }, dev: { st: 'all', sec: 'all', q: '', ak: 'all' }
  };
  const LS = { get(k, d) { try { const v = localStorage.getItem('sportiq-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('sportiq-' + k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
  S.mode = LS.get('mode', 'simple') === 'advanced' ? 'advanced' : 'simple';
  S.favs = LS.get('favs', []);
  S.tz = TZS.includes(LS.get('tz', '')) ? LS.get('tz', '') : 'Europe/Amsterdam';
  const adv = () => S.mode === 'advanced';

  /* ---------- journal (immutable) ---------- */
  let seq = 0;
  function lock(fxId, lh, la, label, created, model) {
    const p = M.predict(lh, la), s = p.s, t = s.top[0];
    const body = { fixture_id: fxId, lh, la, p: [s.home, s.draw, s.away].map(x => +x.toFixed(6)), created };
    const e = Object.freeze({
      id: 'demo-' + String(++seq).padStart(3, '0'), fx: fxId, label, created, model: model || 'poisson-demo-v1', dataset: 'synthetic-seed-01',
      hash: 'fnv1a-' + M.fnv(JSON.stringify(body)).toString(16).padStart(8, '0'), lh, la,
      probs: Object.freeze([s.home, s.draw, s.away]), top: Object.freeze([t.h, t.a]), topP: t.p, eh: s.eh, ea: s.ea, locked: true
    });
    S.journal.push(e);
    S.audit.unshift({ at: created, what: `${e.id} vastgelegd (${label})`, who: 'Exact Score Engine' });
    return e;
  }
  D.fixtures.forEach(f => {
    f.snaps.forEach(sn => { if (sn.status === 'locked' && D.gateOk(f)) sn.entry = lock(f.id, sn.lh, sn.la, sn.label, minus(f.ko, sn.label === 'T-24h' ? 24 : sn.label === 'T-6h' ? 6 : 1)).id; });
    if (f.status === 'finished') S.outcomes[latest(f.id).id] = { gh: f.result[0], ga: f.result[1], at: f.ko.replace('T', ' '), src: 'demo-uitslag' };
  });
  function latest(fxId) { const l = S.journal.filter(e => e.fx === fxId); return l[l.length - 1]; }
  function entry(id) { return S.journal.find(e => e.id === id); }
  function evalEntry(e) {
    const o = S.outcomes[e.id]; if (!o) return null;
    const Mx = M.matrix(e.lh, e.la, 15), s = M.summary(Mx);
    const k = o.gh > o.ga ? 0 : o.gh === o.ga ? 1 : 2;
    const pAct = o.gh <= 15 && o.ga <= 15 ? Mx[o.gh][o.ga] : 0;
    const rank = s.list.findIndex(x => x.h === o.gh && x.a === o.ga) + 1;
    const brier = e.probs.reduce((acc, p, i) => acc + (p - (i === k ? 1 : 0)) ** 2, 0);
    return { o, k, pAct, rank, ll: -Math.log(e.probs[k]), llScore: -Math.log(Math.max(pAct, 1e-12)), brier, top1: rank === 1, top5: rank > 0 && rank <= 5, winner: [0, 1, 2].reduce((b, i) => e.probs[i] > e.probs[b] ? i : b, 0) === k };
  }

  /* synthetisch kalibratiejournaal */
  const synthEval = (function () {
    let ll = 0, br = 0, t1 = 0, t5 = 0, llBase = 0, llUni = 0; const bins = Array.from({ length: 10 }, () => ({ n: 0, p: 0, o: 0 }));
    let fh = 0, fd = 0;
    D.synth.forEach(r => { if (r.gh > r.ga) fh++; else if (r.gh === r.ga) fd++; });
    const base = [fh / D.synth.length, fd / D.synth.length, 1 - (fh + fd) / D.synth.length];
    D.synth.forEach(r => {
      const Mx = M.matrix(r.lh, r.la, 15), s = M.summary(Mx), p = [s.home, s.draw, s.away], k = r.gh > r.ga ? 0 : r.gh === r.ga ? 1 : 2;
      ll += -Math.log(p[k]); llBase += -Math.log(base[k]); llUni += -Math.log(1 / 3);
      br += p.reduce((a, x, i) => a + (x - (i === k ? 1 : 0)) ** 2, 0);
      const rank = s.list.findIndex(x => x.h === r.gh && x.a === r.ga) + 1; if (rank === 1) t1++; if (rank > 0 && rank <= 5) t5++;
      p.forEach((x, i) => { const b = Math.min(9, Math.floor(x * 10)); bins[b].n++; bins[b].p += x; bins[b].o += i === k ? 1 : 0; });
    });
    const n = D.synth.length;
    return { n, ll: ll / n, llBase: llBase / n, llUni: llUni / n, brier: br / n, top1: t1 / n, top5: t5 / n, bins: bins.map(b => ({ n: b.n, p: b.n ? b.p / b.n : 0, o: b.n ? b.o / b.n : 0 })), base };
  })();

  /* ---------- UI helpers ---------- */
  const tag = (t, c) => `<span class="tag ${c || ''}">${t}</span>`;
  const card = (title, sub, body, o) => { o = o || {}; return `<section class="si-panel card ${o.cls || ''}"${o.id ? ` id="${o.id}"` : ''}><header class="ch"><div><h3>${title}</h3>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${o.tag === false ? '' : tag(o.tag || 'DEMO', o.tagc)}</header>${body}</section>`; };
  const kpi = (l, v, s, c, icon) => `<article class="si-panel si-kpi kpi">${icon ? ic(icon) : ''}<div class="v ${c || ''}">${v}</div><div class="l">${l}</div>${s ? `<div class="s">${s}</div>` : ''}</article>`;
  const meter = (l, v, right, color) => `<div class="meter"><span>${l}</span><b>${right == null ? Math.round(v) + '%' : right}</b><div class="t"><i style="width:${Math.max(0, Math.min(100, v))}%;${color ? 'background:' + color : ''}"></i></div></div>`;
  const pair = (l, a, b, right) => `<div class="meter pair"><span>${l}</span><b>${right || a + ' / ' + b}</b><div class="t"><i style="width:${a}%"></i></div><div class="t b"><i style="width:${b}%"></i></div></div>`;
  const kv = rows => `<div class="kv">${rows.map(r => `<span>${r[0]}</span><span${r[2] ? ` class="${r[2]}"` : ''}>${r[1]}</span>`).join('')}</div>`;
  const box = (h, p) => `<div class="box"><h4>${h}</h4><p>${p}</p></div>`;
  const STL = { completed: 'completed', running: 'running', queued: 'queued', blocked: 'blocked', error: 'error', planned: 'gepland' };
  const LINEUP = { PENDING: ['verwacht', 'q'], BEVESTIGD: ['bevestigd', 'ok'], ONBEKEND: ['onbekend', 'warn'] };
  const lu = f => LINEUP[f.lineup] || ['onbekend', 'warn'];
  const chip = s => `<span class="chip s-${s}">${STL[s] || s}</span>`;
  const seg = (path, opts, cur, full) => `<div class="seg" role="group">${opts.map(o => `<button type="button" class="si-tab ${String(o[0]) === String(cur) ? 'on' : ''}" data-set="${path}" data-val="${esc(o[0])}"${full ? ' data-full' : ''} aria-pressed="${String(o[0]) === String(cur)}">${o[1]}</button>`).join('')}</div>`;
  const sel = (path, label, opts, cur, full) => `<label class="fld">${label}<select id="i-${path.replace(/\W/g, '-')}" data-in="${path}"${full ? ' data-full' : ''}>${opts.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(cur) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
  const rng = (path, label, min, max, step, val, fmt) => `<label class="rng"><span>${label}</span><output>${FMT[fmt || 'd2'](val)}</output><input type="range" id="i-${path.replace(/\W/g, '-')}" data-in="${path}" data-fmt="${fmt || 'd2'}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  const FMT = { d2: v => dc(v, 2), d1: v => dc(v, 1), d0: v => String(Math.round(v)), pct: v => pc(v, 0), eur: v => '€' + dc(v, 2), x: v => '×' + dc(v, 1) };
  const teamOpts = () => D.teams.map(t => [t.id, t.name]);
  const fxOpts = (list) => (list || D.fixtures.filter(f => latest(f.id))).map(f => [f.id, `${f.id.toUpperCase()} • ${fixName(f)}`]);

  function heat(p, max) { const t = Math.pow(Math.min(1, p / max), 0.8); const a = [11, 42, 29], b = [38, 150, 94]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`; }
  function matrixHtml(Mx, n, selc, meta) {
    let max = 0; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) max = Math.max(max, Mx[i][j]);
    let h = `<div class="mxwrap"><div class="mxaxis">${meta.home} doelpunten ↓</div><div><div class="note" style="text-align:center;margin-bottom:4px">${meta.away} doelpunten →</div><div class="mx" style="grid-template-columns:18px repeat(${n + 1},minmax(0,1fr))"><span></span>`;
    for (let j = 0; j <= n; j++) h += `<span class="hd">${j}</span>`;
    for (let i = 0; i <= n; i++) {
      h += `<span class="hd">${i}</span>`;
      for (let j = 0; j <= n; j++) {
        const p = Mx[i][j], on = selc && selc[0] === i && selc[1] === j;
        h += `<button type="button" class="cell${on ? ' sel' : ''}" style="background:${heat(p, max)}" data-act="cell" data-h="${i}" data-a="${j}" data-tip="<b>${meta.home} ${i} – ${j} ${meta.away}</b><br>Kans: ${pc(p, 2)}<br>Model: ${meta.model}<br>Methode: ${meta.method}" aria-label="${i}-${j}: ${pc(p, 1)}">${(p * 100).toFixed(1).replace('.', ',')}</button>`;
      }
    }
    return h + '</div></div></div>';
  }

  /* ---------- charts ---------- */
  const MOUNTS = [], ROS = [];
  let CH = 0;
  const later = f => MOUNTS.push(f);
  function observe(el, fn) { const ro = new ResizeObserver(() => fn()); ro.observe(el); ROS.push(ro); }
  const legend = series => `<div class="legend">${series.map(s => `<span><i class="${s.dash ? 'd' : ''}" style="background:${s.color};color:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`;
  function line(cfg) {
    const id = 'ch' + (++CH);
    later(() => mountLine(id, cfg));
    return `<div class="fig ${cfg.cls || ''}" id="${id}" role="img" aria-label="${esc(cfg.aria || '')}"><svg></svg></div>${cfg.noLegend ? '' : legend(cfg.series)}`;
  }
  function mountLine(id, cfg) {
    const box = document.getElementById(id); if (!box) return; const s = box.querySelector('svg');
    const draw = () => {
      const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      const m = { l: 42, r: 16, t: 14, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b, n = cfg.labels.length;
      const x = i => m.l + (n === 1 ? iw / 2 : i * iw / (n - 1)), y = v => m.t + ih - (v - cfg.min) / (cfg.max - cfg.min) * ih;
      const f = cfg.fmt || (v => dc(v, 2));
      let g = '';
      (cfg.ticks || []).forEach(t => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="#ffffff12" stroke-width="1"/><text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#A5BCAD">${f(t)}</text>`; });
      const step = Math.max(1, Math.ceil(n / (W < 520 ? 5 : 10)));
      cfg.labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#A5BCAD">${esc(l)}</text>`; });
      if (cfg.band) g += `<rect x="${x(cfg.band[0]) - 6}" y="${m.t}" width="${x(cfg.band[1]) - x(cfg.band[0]) + 12}" height="${ih}" fill="#68E5A0" opacity=".07" rx="6"/>`;
      cfg.series.forEach((se, si) => {
        const pts = se.data.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
        if (si === 0 && cfg.area !== false && pts.length > 1) g += `<path d="M${pts[0][0]},${m.t + ih} L${pts.map(p => p.join(',')).join(' L')} L${pts[pts.length - 1][0]},${m.t + ih}Z" fill="url(#gold-area)" opacity="${se.color.includes('mint') ? .45 : .8}"/>`;
        g += `<polyline fill="none" stroke="${se.color}" stroke-width="${si === 0 ? 2.6 : 2}" stroke-linejoin="round" stroke-linecap="round" ${se.dash ? 'stroke-dasharray="6 4"' : ''} points="${pts.map(p => p.join(',')).join(' ')}" style="filter:drop-shadow(0 0 3px #e8bc5940)"/>`;
        if (n <= 24) pts.forEach(p => { g += `<circle cx="${p[0]}" cy="${p[1]}" r="3.6" fill="${se.color}" stroke="#041A13" stroke-width="1.6"/>`; });
      });
      g += `<line class="xh" y1="${m.t}" y2="${m.t + ih}" stroke="#F6F5ED" stroke-opacity=".35" visibility="hidden"/><rect x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="transparent" class="hit"/>`;
      s.innerHTML = g;
      const xh = s.querySelector('.xh'), hit = s.querySelector('.hit');
      hit.onpointermove = e => {
        const r = s.getBoundingClientRect(), px = e.clientX - r.left, i = Math.max(0, Math.min(n - 1, Math.round((px - m.l) / (n === 1 ? 1 : iw / (n - 1)))));
        xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.setAttribute('visibility', 'visible');
        showTip(`<b>${esc(cfg.labels[i])}</b>${cfg.series.map(se => `<br><span class="dot" style="background:${se.color}"></span>${esc(se.name)}: ${se.data[i] == null ? 'n.v.t.' : f(se.data[i])}`).join('')}${cfg.extra ? '<br>' + cfg.extra(i) : ''}`, e.clientX, e.clientY);
      };
      hit.onpointerleave = () => { xh.setAttribute('visibility', 'hidden'); hideTip(); };
    };
    draw(); observe(box, draw);
  }
  function reliability(bins) {
    const id = 'ch' + (++CH);
    later(() => {
      const box = document.getElementById(id); if (!box) return; const s = box.querySelector('svg');
      const draw = () => {
        const W = box.clientWidth, H = box.clientHeight; if (!W) return;
        const m = { l: 42, r: 16, t: 12, b: 34 }, iw = W - m.l - m.r, ih = H - m.t - m.b, x = v => m.l + v * iw, y = v => m.t + ih - v * ih;
        let g = '';
        [0, 0.25, 0.5, 0.75, 1].forEach(t => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="#ffffff12"/><line x1="${x(t)}" x2="${x(t)}" y1="${m.t}" y2="${m.t + ih}" stroke="#ffffff0c"/><text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#A5BCAD">${Math.round(t * 100)}%</text><text x="${x(t)}" y="${H - 16}" text-anchor="middle" font-size="11" fill="#A5BCAD">${Math.round(t * 100)}%</text>`; });
        g += `<text x="${m.l + iw / 2}" y="${H - 2}" text-anchor="middle" font-size="11" fill="#A5BCAD">voorspelde kans</text>`;
        g += `<line x1="${x(0)}" y1="${y(0)}" x2="${x(1)}" y2="${y(1)}" stroke="#93B5A2" stroke-dasharray="4 4"/>`;
        const pts = bins.filter(b => b.n);
        if (pts.length > 1) g += `<path d="M${x(pts[0].p)},${y(0)} L${pts.map(b => x(b.p) + ',' + y(b.o)).join(' L')} L${x(pts[pts.length - 1].p)},${y(0)}Z" fill="url(#gold-area)"/>`;
        g += `<polyline fill="none" stroke="#F3CB66" stroke-width="2.6" stroke-linejoin="round" points="${pts.map(b => x(b.p) + ',' + y(b.o)).join(' ')}" style="filter:drop-shadow(0 0 3px #e8bc5950)"/>`;
        pts.forEach(b => { g += `<circle cx="${x(b.p)}" cy="${y(b.o)}" r="${Math.min(7, 3 + Math.sqrt(b.n) / 3)}" fill="#FFE7A3" stroke="#041A13" stroke-width="1.6" data-tip="Bin ${pc(b.p, 0)}: n=${b.n}<br>waargenomen ${pc(b.o, 1)}"/>`; });
        s.innerHTML = g;
      };
      draw(); observe(box, draw);
    });
    return `<div class="fig" id="${id}" role="img" aria-label="Reliability diagram"><svg></svg></div>`;
  }
  const vbars = (items, fmt) => { const max = Math.max(1e-9, ...items.map(i => i.v)); return `<div class="vbars">${items.map(i => `<div class="b" data-tip="${esc(i.tip || i.l + ': ' + (fmt ? fmt(i.v) : i.v))}"><em>${fmt ? fmt(i.v) : i.v}</em><i class="${i.c || ''}" style="height:${Math.max(1, i.v / max * 100)}%"></i><span>${esc(i.l)}</span></div>`).join('')}</div>`; };

  /* ---------- pitch ---------- */
  const FORM = {
    '4-3-3': [[50, 94], [14, 76], [37, 80], [63, 80], [86, 76], [28, 57], [50, 62], [72, 57], [18, 30], [50, 24], [82, 30]],
    '4-2-3-1': [[50, 94], [14, 76], [37, 80], [63, 80], [86, 76], [38, 63], [62, 63], [18, 42], [50, 44], [82, 42], [50, 22]],
    '4-4-2': [[50, 94], [14, 76], [37, 80], [63, 80], [86, 76], [14, 54], [38, 58], [62, 58], [86, 54], [38, 26], [62, 26]],
    '3-5-2': [[50, 94], [28, 79], [50, 81], [72, 79], [8, 54], [32, 59], [50, 64], [68, 59], [92, 54], [38, 26], [62, 26]],
    '3-4-3': [[50, 94], [28, 79], [50, 81], [72, 79], [12, 55], [38, 59], [62, 59], [88, 55], [18, 30], [50, 24], [82, 30]]
  };
  const POSS433 = [[50, 92], [40, 58], [30, 77], [70, 77], [60, 58], [32, 30], [50, 79], [68, 30], [8, 28], [50, 20], [92, 28]];
  function shape(f, phase) {
    const b = FORM[f] || FORM['4-3-3'];
    if (phase === 'base') return b;
    if (phase === 'possession') return f === '4-3-3' ? POSS433 : b.map((p, i) => i === 0 ? p : [p[0] < 25 ? p[0] - 5 : p[0] > 75 ? p[0] + 5 : p[0], p[1] - (p[1] > 70 ? 8 : 12)]);
    return b.map((p, i) => i === 0 ? p : [50 + (p[0] - 50) * 0.8, p[1] + (p[1] < 40 ? 16 : 7)]);
  }
  function pitch(pts, o) {
    o = o || {}; const X = v => (v * 0.68).toFixed(2), Y = v => (v * 1.05).toFixed(2);
    let s = `<svg class="pitch" viewBox="0 0 68 105" role="img" aria-label="${esc(o.aria || 'Veld met posities')}"><rect class="ln" x="2" y="2" width="64" height="101"/><line class="ln" x1="2" y1="52.5" x2="66" y2="52.5"/><circle class="ln" cx="34" cy="52.5" r="9.15"/><rect class="ln" x="13.84" y="2" width="40.32" height="16.5"/><rect class="ln" x="13.84" y="86.5" width="40.32" height="16.5"/><rect class="ln" x="24.84" y="2" width="18.32" height="5.5"/><rect class="ln" x="24.84" y="97.5" width="18.32" height="5.5"/>`;
    (o.edges || []).forEach(e => { const a = pts[e[0]], b = pts[e[1]]; s += `<line class="edge" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke-width="${(0.2 + e[2] * 0.9).toFixed(2)}" opacity="${(0.25 + e[2] * 0.5).toFixed(2)}"/>`; });
    pts.forEach((p, i) => { s += `<g class="pl" style="transform:translate(${X(p[0])}px,${Y(p[1])}px)"><circle class="p${i === 0 ? ' gk' : ''}" r="2.7"/>${o.labels ? `<text>${esc(o.labels[i] || '')}</text>` : ''}</g>`; });
    return s + '</svg>';
  }

  /* ---------- tooltip, toast, sheet ---------- */
  const tip = () => $('#tip');
  function showTip(html, x, y) { const t = tip(); t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + 'px'; t.style.top = Math.max(8, y - h - 12 < 8 ? y + 18 : y - h - 12) + 'px'; }
  function hideTip() { tip().hidden = true; }
  let tt;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 3600); }
  function openSheet(html, label) { const s = $('#sheet'); s.innerHTML = `<button class="x" data-act="closeall" aria-label="Sluiten">×</button>${html}`; s.setAttribute('aria-label', label || 'Detail'); s.hidden = false; $('#scrim').hidden = false; s.querySelector('.x').focus(); }
  function closeAll() { $('#sheet').hidden = true; $('#scrim').hidden = true; document.querySelectorAll('.gres').forEach(g => { g.hidden = true; }); }

  /* ---------- navigation ---------- */
  const NAV = [
    ['Start', [['overview', 'Home', '01', 0, 'home'], ['matches', 'Match Centre', '02', 0, 'calendar'], ['match-m01', 'Match Analysis', '03', 'match', 'ball'], ['lab', 'Exact Score Lab', '04', 0, 'target']]],
    ['Spelers & clubs', [['players', 'Player Explorer', '05', 0, 'users'], ['player-' + (D.players.find(p => p.featured) || D.players[0]).id, 'Player Profile', '06', 'player', 'user'], ['clubs', 'Club Explorer', '07', 0, 'shield'], ['club-t01', 'Club Profile', '08', 'club', 'shield'], ['managers', 'Manager Explorer', '09', 'manager', 'whistle']]],
    ['Intelligence', [['tactics', 'Tactical Laboratory', '10', 0, 'pitch'], ['cohesion', 'Team Cohesion', '11', 0, 'network'], ['form', 'Form & Momentum', '12', 0, 'trend'], ['rolefit', 'Player Role Fit', '13', 0, 'swap'], ['style', 'Team Playing Style', '14', 0, 'radar'], ['context', 'Context & Availability', '15', 0, 'clock'], ['scanner', 'Historical Scanner', '16', 0, 'history']]],
    ['Extern', [['external', 'External Intelligence', '17', 0, 'globe'], ['sources', 'Source Directory', '18', 0, 'book']]],
    ['Research & validatie', [['research', 'Research Lab', '—', 0, 'flask'], ['journal', 'Prediction Journal', '19', 0, 'lock'], ['backtest', 'Backtesting Lab', '20', 0, 'bars'], ['forward', 'Forward Testing Lab', '21', 0, 'play'], ['forensics', 'Forensic Centre', '22', 0, 'search'], ['learning', 'Learning Centre', '23', 0, 'brain']]],
    ['Systeem', [['agents', 'Agent Workspace', '24', 'agent', 'cpu'], ['warehouse', 'Data Warehouse', '25', 0, 'database'], ['system', 'System Health', '26', 0, 'server'], ['profile', 'Account & menu', '—', 0, 'user'], ['blueprint', 'Blueprint & Business', '—', 0, 'layers'], ['dev', 'Ontwikkeloverzicht', '—', 0, 'grid']]]
  ];
  const ROUTES = {}; NAV.forEach(g => g[1].forEach(r => { if (!r[0].includes('-')) ROUTES[r[0]] = r[1]; }));
  const BOTTOM = { overview: 'overview', matches: 'matches', match: 'matches', lab: 'matches', context: 'matches', scanner: 'matches', players: 'players', player: 'players', clubs: 'players', club: 'players', managers: 'players', manager: 'players', tactics: 'players', cohesion: 'players', form: 'players', rolefit: 'players', style: 'players', research: 'research', journal: 'research', backtest: 'research', forward: 'research', forensics: 'research', learning: 'research', agents: 'research', agent: 'research', external: 'research', sources: 'research', profile: 'profile', system: 'profile', warehouse: 'profile', blueprint: 'profile', dev: 'profile' };
  const ROOTS = ['overview', 'matches', 'players', 'research', 'profile'];
  const PARENT = { match: 'matches', player: 'players', club: 'clubs', manager: 'managers', agent: 'agents', clubs: 'players', managers: 'players', lab: 'matches', context: 'matches', scanner: 'matches', dev: 'profile', blueprint: 'profile', system: 'profile', warehouse: 'profile' };
  const TITLES = { match: 'Wedstrijdanalyse', player: 'Spelersprofiel', club: 'Clubprofiel', manager: 'Trainerprofiel', agent: 'Agentprofiel' };
  function parse() {
    const h = decodeURIComponent((location.hash || '#overview').slice(1));
    const m = h.match(/^(match|player|club|manager|agent)-([a-z0-9]+)$/);
    if (m) return { r: m[1], p: m[2] };
    return { r: ROUTES[h] ? h : 'overview', p: null };
  }
  /* crest via Football Asset Manager: gelicentieerd beeld indien aanwezig, anders vector-fallback */
  const crest = (id, size) => { const a = D.assetFor('crest', id), sz = size === 1 || size === true ? 'lg' : size || ''; return a && a.src ? `<img class="crest ${sz}" src="${esc(a.src)}" alt="${esc(a.label)}" loading="lazy">` : VIS.crest(id, sz); };
  /* datastatus (§32) */
  const DST = { live: ['Live', 'live', 'LIVE'], hist: ['Historisch', 'hist', ''], delayed: ['Vertraagd', 'delayed', 'STALE'], sim: ['Gesimuleerd', 'sim', 'DEMO'], missing: ['Ontbrekend', 'missing', 'PARTIAL'], unverified: ['Nog niet geverifieerd', 'unver', ''], partial: ['Onvoldoende data', 'missing', 'PARTIAL'], blocked: ['Geblokkeerd', 'blocked', 'BLOCKED'], verified: ['Geverifieerd', 'hist', 'VERIFIED'] };
  const dstat = (k, txt) => `<span class="dstat ${DST[k][1]}"><i></i>${DST[k][0]}${DST[k][2] ? `<b class="dcode">${DST[k][2]}</b>` : ''}${txt ? `<small>${txt}</small>` : ''}</span>`;
  /* informatie-icoon (§08) */
  const info = k => window.SPEC && SPEC.G[k] ? `<button type="button" class="info-i" data-act="gloss" data-k="${k}" aria-label="Uitleg: ${esc(SPEC.G[k][0])}">${ic('info')}</button>` : '';
  const LOGO = VIS.logoShield('lg-g');
  const BN = [['overview', 'Home', 'home'], ['matches', 'Matches', 'calendar'], ['players', 'Players', 'users'], ['research', 'Research', 'bars'], ['profile', 'Account', 'user']];
  const searchBox = cls => `<div class="${cls} searchwrap" style="position:relative">${ic('search')}<input class="si-field gq" type="search" placeholder="Zoek wedstrijd, speler, club, agent…" autocomplete="off" aria-label="Globaal zoeken"><div class="gres" hidden></div></div>`;
  const modeBtn = () => `<button type="button" class="mode-pill ${adv() ? 'adv' : ''}" data-act="mode" aria-pressed="${adv()}" aria-label="Weergave: ${adv() ? 'Advanced' : 'Simpel'}. Tik om te wisselen."><span>${adv() ? 'Advanced' : 'Simpel'}</span></button>`;
  function header() {
    const r = S.route, root = ROOTS.includes(r), title = TITLES[r] || ROUTES[r] || '';
    const back = PARENT[r] || BOTTOM[r] || 'overview';
    const h = $('#hdr'); h.className = 'si-header' + (root ? ' root' : '');
    const unseen = S.audit.length > (S.seenAudit || 0);
    const bell = `<button class="icon-btn" type="button" data-act="bell" aria-label="Meldingen (demo-auditlog)">${ic('bell')}${unseen ? '<span class="dot-badge"></span>' : ''}</button>`;
    h.innerHTML = root
      ? `<div class="hd-brand">${VIS.brand('hd-g')}</div><div class="hd-actions">${searchBox('hd-search')}${modeBtn()}<span class="demo-pill" title="Alle cijfers zijn demodata, behalve de wiskundig berekende Poisson-uitkomsten">DEMO</span>${bell}</div>`
      : `<a class="icon-btn back" href="#${back}" aria-label="Terug naar ${esc(ROUTES[back] || 'vorige')}">${ic('back')}</a><div class="hd-title">${esc(title)}</div><div class="hd-actions">${searchBox('hd-search')}${modeBtn()}<span class="demo-pill">DEMO</span><button class="icon-btn" type="button" data-act="share" aria-label="Link delen">${ic('share')}</button></div>`;
  }
  function nav() {
    const r = S.route;
    $('#side').innerHTML = `<div class="sb-brand">${VIS.brand('sb-g')}</div>` + NAV.map(g => `<h4>${g[0]}</h4>${g[1].map(x => { const on = x[0] === r || x[3] === r; return `<a href="#${x[0]}"${on ? ' aria-current="page"' : ''}><span class="n">${x[2]}</span>${x[1]}</a>`; }).join('')}`).join('') + `<p class="note" style="padding:14px 10px 0">Prototype • synthetische data • geen live API • geen inzet- of betaalkoppeling</p>`;
    const act = BOTTOM[r] || 'profile';
    $('#bnav').innerHTML = BN.map(x => `<a class="si-nav-item${x[0] === act ? ' on' : ''}" href="#${x[0]}"${x[0] === act ? ' aria-current="page"' : ''}>${ic(x[2])}${x[1]}</a>`).join('');
    header();
  }
  const UPD = {};
  function render(keep) {
    ROS.forEach(r => r.disconnect()); ROS.length = 0; MOUNTS.length = 0; CH = 0; hideTip();
    const p = parse(); S.route = p.r; S.param = p.p;
    const V = window.V; let html;
    try { html = V[p.r](p.p); } catch (err) { html = `<div class="banner red"><b>Fout</b><span>Dit scherm kon niet renderen: ${esc(err.message)}</span></div>`; console.error(err); }
    $('#main').innerHTML = html + `<footer class="foot"><span>Concept • demodata waar aangegeven • geen gevalideerde voorspellingen</span><span>SPORTIQ V4 • fase 1 • seed ${D.SEED}</span></footer>`;
    document.body.classList.toggle('simple', !adv());
    MOUNTS.slice().forEach(f => f());
    nav();
    if (!keep) window.scrollTo(0, 0);
    if (p.r === 'agent' && V.agentSheet) V.agentSheet(p.p);
  }
  function setPath(path, v) { const k = path.split('.'); let o = S; for (let i = 0; i < k.length - 1; i++) o = o[k[i]]; const last = k[k.length - 1]; if (Array.isArray(o) && /^\d+$/.test(last)) o[+last] = v; else o[last] = v; }
  function getPath(path) { return path.split('.').reduce((o, k) => o[k], S); }
  function cast(v, old) { if (typeof old === 'number') return parseFloat(v); if (typeof old === 'boolean') return v === true || v === 'true'; return v; }
  function refresh() { if (UPD[S.route]) UPD[S.route](); else render(true); }

  /* ---------- global search ---------- */
  function search(q, r) {
    q = q.trim().toLowerCase(); if (!r) return; if (q.length < 2) { r.hidden = true; return; }
    const out = [];
    D.fixtures.forEach(f => { if ((fixName(f) + ' ' + f.id + ' ' + f.comp).toLowerCase().includes(q)) out.push([`#match-${f.id}`, fixName(f), 'Wedstrijd']); });
    D.teams.forEach(t => { if ((t.name + ' ' + t.short).toLowerCase().includes(q)) out.push([`#club-${t.id}`, t.name, 'Club']); });
    D.players.forEach(p => { if (p.name.toLowerCase().includes(q)) out.push([`#player-${p.id}`, p.name, 'Speler • ' + D.team(p.team).short]); });
    D.managers.forEach(m => { if (m.name.toLowerCase().includes(q)) out.push([`#manager-${m.id}`, m.name, 'Trainer']); });
    D.agents.forEach(a => { if (a.name.toLowerCase().includes(q)) out.push([`#agent-a${a.no}`, `${String(a.no).padStart(2, '0')} ${a.name}`, 'Agent']); });
    Object.keys(ROUTES).forEach(k => { if (ROUTES[k].toLowerCase().includes(q)) out.push(['#' + k, ROUTES[k], 'Scherm']); });
    r.innerHTML = out.length ? out.slice(0, 14).map(o => `<a href="${o[0]}" data-act="gpick">${esc(o[1])}<small>${o[2]}</small></a>`).join('') : `<div class="empty" style="margin:8px">Geen resultaten voor “${esc(q)}”</div>`;
    r.hidden = false;
  }

  /* ---------- events ---------- */
  const ACT = {};
  function boot() {
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (a) { const fn = ACT[a.dataset.act]; if (fn) { if (a.tagName !== 'A' || a.dataset.act !== 'gpick') e.preventDefault(); fn(a, e); } return; }
      const st = e.target.closest('[data-set]');
      if (st) { const path = st.dataset.set, old = getPath(path); setPath(path, cast(st.dataset.val, old)); if (st.hasAttribute('data-full')) render(true); else refresh(); return; }
      const go = e.target.closest('[data-go]');
      if (go) { e.preventDefault(); const h = '#' + go.dataset.go; if (location.hash === h) render(); else location.hash = h; }
      if (!e.target.closest('.searchwrap')) document.querySelectorAll('.gres').forEach(g => { g.hidden = true; });
    });
    document.addEventListener('change', e => { const el = e.target; if (!el.dataset || !el.dataset.actChange) return; if (el.dataset.actChange === 'tz' && TZS.includes(el.value)) { S.tz = el.value; LS.set('tz', S.tz); toast('Tijdzone: ' + S.tz + '. Aftraptijden worden omgerekend.'); render(true); } if (el.dataset.actChange === 'modesel') { S.mode = el.value === 'advanced' ? 'advanced' : 'simple'; LS.set('mode', S.mode); render(true); } });
    document.addEventListener('input', e => {
      const el = e.target; if (el.classList && el.classList.contains('gq')) { search(el.value, el.parentElement.querySelector('.gres')); return; }
      const path = el.dataset && el.dataset.in; if (!path) return;
      const old = getPath(path); let v = el.type === 'checkbox' ? el.checked : el.value; v = cast(v, old);
      setPath(path, v);
      if (el.type === 'range') { const o = el.parentElement.querySelector('output'); if (o) o.textContent = FMT[el.dataset.fmt || 'd2'](v); }
      if (el.hasAttribute('data-full')) render(true); else refresh();
    });
    document.addEventListener('pointerover', e => { const t = e.target.closest('[data-tip]'); if (t) { const r = t.getBoundingClientRect(); showTip(t.dataset.tip, r.left + r.width / 2, r.top); } });
    document.addEventListener('pointerout', e => { const t = e.target.closest('[data-tip]'); if (t && !t.contains(e.relatedTarget)) hideTip(); });
    document.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) { const r = t.getBoundingClientRect(); showTip(t.dataset.tip, r.left + r.width / 2, r.top); } });
    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') ACT.closeall(); if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-go]')) e.target.click(); });
    window.addEventListener('hashchange', () => { closeAll(); render(); });
    ACT.drawer = () => { location.hash = '#profile'; };
    ACT.mode = () => { S.mode = adv() ? 'simple' : 'advanced'; LS.set('mode', S.mode); toast(adv() ? 'Advanced mode: alle statistieken, formules en modellen zichtbaar.' : 'Simple mode: begrijpelijke conclusies, technische details verborgen.'); render(true); };
    ACT.setmode = el => { S.mode = el.dataset.v === 'advanced' ? 'advanced' : 'simple'; LS.set('mode', S.mode); render(true); };
    ACT.gloss = el => { const g = SPEC.G[el.dataset.k]; if (!g) return; openSheet(`<span class="kicker">Uitleg</span><h2>${esc(g[0])}</h2><dl class="gloss"><dt>Wat betekent het?</dt><dd>${esc(g[1])}</dd><dt>Hoe wordt het berekend?</dt><dd>${esc(g[2])}</dd><dt>Welke gegevens?</dt><dd>${esc(g[3])}</dd><dt>Waarom relevant?</dt><dd>${esc(g[4])}</dd>${SPEC.GU[el.dataset.k] ? `<dt>Eenheid</dt><dd>${esc(SPEC.GU[el.dataset.k][0])}</dd><dt>Bron en tijdvenster</dt><dd>${esc(SPEC.GU[el.dataset.k][1])}</dd>` : ''}<dt>Status</dt><dd>DEMO: berekend op synthetische data • model poisson-demo-v1</dd></dl>`, 'Uitleg ' + g[0]); };
    ACT.fav = el => { const id = el.dataset.team, i = S.favs.indexOf(id); if (i >= 0) S.favs.splice(i, 1); else S.favs.push(id); LS.set('favs', S.favs); toast(i >= 0 ? `${D.team(id).name} verwijderd uit favorieten.` : `${D.team(id).name} toegevoegd aan favorieten.`); render(true); };
    setInterval(() => { if (S.route !== 'overview') return; const el = document.getElementById('homecheck'); if (el) el.textContent = 'gecontroleerd ' + now().slice(11) + ' • geen nieuwe gegevens (demobron)'; }, 60000);
    ACT.bell = () => { S.seenAudit = S.audit.length; openSheet(`<span class="kicker">Meldingen</span><h2>Audittrail van deze sessie</h2><p class="note">Demo: lokale gebeurtenissen, geen pushmeldingen of live feed.</p><div class="feed">${S.audit.slice(0, 12).map(a => `<div><b>${esc(a.what)}</b><span>${esc(a.who)} • ${a.at}</span></div>`).join('')}</div>`, 'Meldingen'); header(); };
    ACT.share = () => { const u = location.href; try { if (navigator.share) { navigator.share({ title: 'SPORTIQ (demo)', url: u }).catch(() => {}); return; } navigator.clipboard.writeText(u).then(() => toast('Link gekopieerd.'), () => toast('Kopiëren geweigerd door de browser.')); } catch (e) { toast('Delen niet beschikbaar in deze omgeving.'); } };
    ACT.closeall = () => { closeAll(); if (S.route === 'agent') location.hash = '#agents'; };
    ACT.gpick = () => { document.querySelectorAll('.gq').forEach(i => { i.value = ''; }); closeAll(); };
    render();
  }

  return { TZS, utcMs, utcIso, localDay, tzAbbr, lu, LS, adv, dstat, info, D, M, S, $, esc, pc, dc, nl, ko, day, tn, sc, fixName, now, minus, lock, latest, entry, evalEntry, synthEval, tag, card, kpi, meter, pair, kv, box, chip, seg, sel, rng, FMT, teamOpts, fxOpts, heat, matrixHtml, line, reliability, vbars, legend, later, observe, FORM, shape, pitch, showTip, hideTip, toast, openSheet, closeAll, render, refresh, UPD, ACT, boot, ROUTES, crest, LOGO, NAV, ic, VIS, searchBox, BOTTOM, getPath, setPath };
})();
