/* SPORTIQ V3 – synthetische, reproduceerbare demodataset (seed "synthetic-seed-01").
   Alle clubs, spelers, trainers, analisten en uitslagen zijn verzonnen. Geen live bronnen. */
window.SQ = (function () {
  'use strict';
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function fnv(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const SEED = 'synthetic-seed-01';
  const R = mulberry32(fnv(SEED));
  const rnd = (a, b) => a + (b - a) * R();
  const ri = (a, b) => Math.floor(a + (b - a + 1) * R());
  const pick = a => a[Math.floor(R() * a.length)];
  const r2 = x => Math.round(x * 100) / 100;
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function pois(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= R(); } while (p > L); return k - 1; }

  /* ---------- wiskunde (echt) ---------- */
  function pmf(l, n) { const a = [Math.exp(-l)]; for (let k = 1; k <= n; k++) a.push(a[k - 1] * l / k); return a; }
  function matrix(lh, la, n) { n = n || 15; const h = pmf(lh, n), a = pmf(la, n); return h.map(x => a.map(y => x * y)); }
  function dixon(M, lh, la, rho) {
    const C = M.map(r => r.slice());
    C[0][0] *= 1 - lh * la * rho; C[0][1] *= 1 + lh * rho; C[1][0] *= 1 + la * rho; C[1][1] *= 1 - rho;
    let clipped = false;
    for (const r of C) for (let j = 0; j < r.length; j++) if (r[j] < 0) { r[j] = 0; clipped = true; }
    if (clipped) { const s = C.flat().reduce((x, y) => x + y, 0), t = M.flat().reduce((x, y) => x + y, 0); for (const r of C) for (let j = 0; j < r.length; j++) r[j] *= t / s; }
    return { M: C, clipped };
  }
  function blend(A, B, w) { return A.map((r, i) => r.map((x, j) => w * x + (1 - w) * B[i][j])); }
  function summary(M) {
    let h = 0, d = 0, a = 0, t = 0, eh = 0, ea = 0; const list = [];
    M.forEach((r, i) => r.forEach((p, j) => { t += p; eh += i * p; ea += j * p; if (i > j) h += p; else if (i < j) a += p; else d += p; list.push({ h: i, a: j, p }); }));
    list.sort((x, y) => y.p - x.p);
    return { home: h, draw: d, away: a, total: t, eh, ea, top: list.slice(0, 10), list };
  }
  function predict(lh, la) { const M = matrix(lh, la, 15); const s = summary(M); return { M, s }; }
  const math = { pmf, matrix, dixon, blend, summary, predict, fnv, mulberry32 };

  /* ---------- competities & clubs ---------- */
  const COMPS = ['Premier League', 'Eredivisie', 'La Liga'];
  const TR = [
    ['t01', 'Kingsbridge Albion', 'KBA', 0, 1.28, 0.935, '4-3-3'],
    ['t02', 'Harrowgate City', 'HGC', 0, 1.05, 0.88, '4-2-3-1'],
    ['t03', 'Marlow Rovers', 'MAR', 0, 0.92, 1.10, '4-4-2'],
    ['t04', 'Ashcombe United', 'ASH', 0, 1.12, 0.95, '3-4-3'],
    ['t05', 'Noordhaven FC', 'NHV', 1, 1.22, 0.90, '4-3-3'],
    ['t06', 'SC Rivierstad', 'RIV', 1, 1.00, 1.02, '4-2-3-1'],
    ['t07', "Veldwijk '08", 'VLD', 1, 0.88, 1.12, '3-5-2'],
    ['t08', 'VV Kanaaldorp', 'KAN', 1, 1.10, 0.94, '4-3-3'],
    ['t09', 'CD Vallmar', 'VAL', 2, 1.18, 0.86, '4-3-3'],
    ['t10', 'Atlético Serranía', 'SER', 2, 0.98, 0.92, '4-4-2'],
    ['t11', 'UD Montealto', 'MON', 2, 0.90, 1.05, '4-2-3-1'],
    ['t12', 'CF Puerto Seco', 'PSC', 2, 1.06, 1.00, '3-5-2']
  ];
  const teams = TR.map((t, i) => {
    const style = { pos: ri(38, 80), prog: ri(42, 84), press: ri(40, 85), direct: ri(30, 85), openplay: ri(40, 82), counter: ri(35, 88), setpiece: ri(35, 85) };
    const coh = { overlap: ri(55, 88), recip: ri(48, 80), minutes: ri(55, 90), pressing: ri(45, 82), coverage: ri(45, 75) };
    return { id: t[0], name: t[1], short: t[2], comp: COMPS[t[3]], att: t[4], def: t[5], formation: t[6], elo: Math.round(1500 + (t[4] - t[5]) * 420 + rnd(-25, 25)), style, coh, trend: rnd(-0.018, 0.03), mgr: 'c' + String(i + 1).padStart(2, '0') };
  });
  Object.assign(teams[0].style, { pos: 76, prog: 82, press: 65, direct: 39, openplay: 77, counter: 48, setpiece: 58 });
  Object.assign(teams[1].style, { pos: 49, prog: 64, press: 80, direct: 85, openplay: 61, counter: 87, setpiece: 66 });
  Object.assign(teams[0].coh, { overlap: 78, recip: 65, minutes: 84, pressing: 71, coverage: 60 });
  const team = id => teams.find(t => t.id === id);

  /* ---------- wedstrijdlog per club (20 wedstrijden, oud → nieuw) ---------- */
  teams.forEach(t => {
    t.log = [];
    for (let i = 0; i < 20; i++) {
      const opp = rnd(0.82, 1.22), home = i % 2 === 0;
      const exF = 1.35 * t.att / opp * (home ? 1.08 : 0.92), exA = 1.25 * t.def * opp * (home ? 0.92 : 1.08);
      const xf = cl(exF * (1 + t.trend * (i - 10)) + rnd(-0.42, 0.42), 0.2, 3.6), xa = cl(exA * (1 - t.trend * (i - 10)) + rnd(-0.4, 0.4), 0.15, 3.4);
      const gf = pois(xf), ga = pois(xa);
      t.log.push({ n: i + 1, home, opp: r2(opp), xf: r2(xf), xa: r2(xa), exF: r2(exF), exA: r2(exA), gf, ga, pts: gf > ga ? 3 : gf === ga ? 1 : 0 });
    }
  });
  (function () { // Kingsbridge volgt het blueprint-voorbeeld (Current Form Monitor)
    const t = teams[0], xf = [1.1, 1.4, 1.0, 1.8, 1.7, 2.1, 1.6, 2.0], xa = [1.5, 1.2, 1.5, 1.0, 1.4, 0.9, 1.1, 1.2], res = [[1, 1], [0, 1], [1, 0], [2, 1], [2, 0], [1, 1], [0, 1], [2, 1]];
    for (let k = 0; k < 8; k++) { const g = t.log[12 + k]; g.xf = xf[k]; g.xa = xa[k]; g.gf = res[k][0]; g.ga = res[k][1]; g.pts = g.gf > g.ga ? 3 : g.gf === g.ga ? 1 : 0; }
    t.log[15].gf = 2; t.log[15].ga = 1; t.log[15].pts = 3; // laatste 5: W W D L W = 10 punten
    t.log[16].gf = 2; t.log[16].ga = 0; t.log[16].pts = 3;
    t.log[17].gf = 1; t.log[17].ga = 1; t.log[17].pts = 1;
    t.log[18].gf = 0; t.log[18].ga = 1; t.log[18].pts = 0;
    t.log[19].gf = 2; t.log[19].ga = 1; t.log[19].pts = 3;
  })();

  /* ---------- trainers ---------- */
  const MN = ['Ewan Tolhurst', 'Graham Pellow', 'Niall Brennock', 'Simon Ardley', 'Joost Verhagen', 'Marco Lindeboom', 'Erik Schaaphok', 'Bas Tervoort', 'Iñaki Larrabe', 'Sergio Valdellós', 'Rubén Osorio', 'Javier Almansa'];
  const managers = teams.map((t, i) => {
    const recent = t.id === 't02';
    const start = recent ? '2026-10-14' : `20${ri(23, 25)}-0${ri(1, 9)}-${String(ri(1, 28)).padStart(2, '0')}`;
    const b = { xg: r2(rnd(1.0, 1.7)), xga: r2(rnd(0.9, 1.6)), ppda: r2(rnd(8, 14)), poss: ri(42, 60) };
    const a = { xg: r2(b.xg + rnd(-0.25, 0.3)), xga: r2(b.xga + rnd(-0.3, 0.2)), ppda: r2(b.ppda + rnd(-2.5, 1.5)), poss: b.poss + ri(-6, 6) };
    const poss = t.formation === '4-3-3' ? '3-2-5' : t.formation === '4-2-3-1' ? '2-3-5' : t.formation === '3-5-2' ? '3-1-6' : t.formation === '4-4-2' ? '4-2-4' : '3-2-5';
    const def = t.formation === '3-5-2' || t.formation === '3-4-3' ? '5-3-2' : '4-4-2';
    return { id: 'c' + String(i + 1).padStart(2, '0'), name: MN[i], team: t.id, start, recent, phases: { base: t.formation, possession: poss, defending: def, leading: def === '5-3-2' ? '5-4-1' : '4-5-1', trailing: '3-4-3' }, before: b, after: a, n: { before: recent ? 11 : 38, after: recent ? 6 : 34 }, subs: [ri(0, 2), ri(4, 9), ri(6, 12), ri(5, 10), ri(2, 6)], rotation: ri(12, 34), trailing: pick(['Extra spits rond 60′', 'Vleugelverdedigers hoger', 'Geen structurele wijziging', 'Dubbele wissel na 55′']) };
  });
  const manager = id => managers.find(m => m.id === id);

  /* ---------- spelers ---------- */
  const FN = ['Jesse', 'Milan', 'Ruben', 'Sem', 'Luca', 'Thijs', 'Bram', 'Noah', 'Owen', 'Kai', 'Mateo', 'Iker', 'Pau', 'Hugo', 'Teo', 'Callum', 'Elliot', 'Harvey', 'Rhys', 'Finley', 'Ezra', 'Joris', 'Stijn', 'Daan', 'Wout', 'Nils', 'Levi', 'Ilias', 'Yusuf', 'Amir', 'Tomas', 'Andrés', 'Ciarán', 'Oskar', 'Lander', 'Mauro'];
  const SN = ['Brakel', 'Hoornstra', 'Achterberg', 'Kooiman', 'Valkema', 'Smeding', 'Holtwijk', 'Pryce', 'Ashdown', 'Fenwick', 'Marlowe', 'Thorne', 'Calloway', 'Rendell', 'Okonedo', 'Mensa', 'Albarrán', 'Solera', 'Ibarzo', 'Quinteiro', 'Lozaro', 'Rivadeo', 'Cerdán', 'Varela-Paz', 'Doornbos', 'Wieringa', 'Stadhouder', 'Kestrel', 'Bainbridge', 'Merriot', 'Haverkamp', 'Ostrander', 'Lindqvist', 'Amezaga', 'Ferrol', 'Tjepkema'];
  const POS = [['GK', 'Sweeper keeper'], ['CB', 'Progressive defender'], ['FB', 'Overlapping full-back'], ['CM', null], ['W', null], ['ST', null]];
  const ROLES = { CM: ['Deep playmaker', 'Ball-winning midfielder'], W: ['Inside forward', 'Ball carrier', 'Creator'], ST: ['Finisher', 'Pressing forward'] };
  const used = new Set();
  function pname() { let n; do { n = pick(FN) + ' ' + pick(SN); } while (used.has(n)); used.add(n); return n; }
  const AV = ['beschikbaar', 'beschikbaar', 'beschikbaar', 'beschikbaar', 'twijfel', 'geblesseerd'];
  const players = [];
  teams.forEach((t, ti) => {
    POS.forEach((p, pi) => {
      const pos = p[0], role = p[1] || pick(ROLES[pos]);
      const apps = ri(9, 15), minutes = Math.round(apps * rnd(62, 88));
      const atk = { GK: 0, CB: 0.15, FB: 0.35, CM: 0.55, W: 1.1, ST: 1.4 }[pos];
      const shots = Math.round(minutes / 90 * atk * rnd(1.6, 2.6)), sot = Math.round(shots * rnd(0.3, 0.45));
      const xg = r2(minutes / 90 * atk * rnd(0.18, 0.3)), xa = r2(minutes / 90 * (pos === 'W' || pos === 'CM' ? rnd(0.12, 0.28) : rnd(0.02, 0.12)));
      const series = Array.from({ length: 8 }, () => pos === 'GK' ? 0 : pois(atk * 0.75));
      players.push({
        id: 'p' + String(ti * 6 + pi + 1).padStart(2, '0'), name: pname(), team: t.id, pos, role, age: ri(19, 33), apps, minutes,
        goals: Math.max(0, Math.round(xg + rnd(-1.5, 2))), xg, xa, shots, sot, kp: Math.round(minutes / 90 * rnd(0.3, 2.4)), carries: Math.round(minutes / 90 * rnd(1, 6)), duels: Math.round(minutes / 90 * rnd(3, 11)), ints: Math.round(minutes / 90 * (pos === 'CB' || pos === 'CM' ? rnd(1, 2.8) : rnd(0.1, 1))),
        rest: ri(3, 7), avail: pick(AV), series,
        pct: { kans: ri(20, 92), carries: ri(20, 92), diepte: ri(15, 95), pressing: ri(20, 90), afwerking: ri(20, 92), rolfit: ri(35, 90) },
        together: ri(380, 1400)
      });
    });
  });
  (function () { // blueprint-patroon (pag. 9) op fictieve speler, niet op een echte persoon
    const p = players.find(x => x.team === 't05' && x.pos === 'W');
    Object.assign(p, { name: 'Dario Velde', role: 'Inside forward', series: [1, 0, 2, 1, 2, 3, 4, 3], pct: { kans: 81, carries: 74, diepte: 88, pressing: 62, afwerking: 70, rolfit: 76 }, minutes: 1104, apps: 14, shots: 41, sot: 16, xg: 4.62, goals: 6, xa: 2.1, avail: 'beschikbaar', featured: true });
  })();
  const player = id => players.find(p => p.id === id);

  /* ---------- fixtures ---------- */
  const fx = [];
  function mk(id, h, a, ko, status, extra) {
    const th = team(h), ta = team(a);
    const lh = r2(1.42 * th.att * ta.def), la = r2(1.12 * ta.att * th.def);
    fx.push(Object.assign({ id, home: h, away: a, comp: th.comp, ko, status, lh, la, cutoff: '' }, extra || {}));
  }
  mk('m01', 't01', 't02', '2026-12-02T20:00', 'upcoming', { lineup: 'PENDING', rest: [5, 3], inj: [2, 1] });
  mk('m02', 't03', 't04', '2026-12-02T20:45', 'upcoming', { lineup: 'PENDING', rest: [6, 6], inj: [1, 3] });
  mk('m03', 't05', 't06', '2026-12-03T18:45', 'upcoming', { lineup: 'PENDING', rest: [4, 7], inj: [0, 2] });
  mk('m04', 't07', 't08', '2026-12-03T21:00', 'upcoming', { lineup: 'PENDING', rest: [7, 4], inj: [2, 2] });
  mk('m05', 't09', 't10', '2026-12-05T16:45', 'upcoming', { lineup: 'PENDING', rest: [5, 5], inj: [1, 0] });
  mk('m06', 't11', 't12', '2026-12-06T21:00', 'upcoming', { lineup: 'PENDING', rest: [3, 6], inj: [3, 1] });
  mk('f01', 't05', 't07', '2026-12-01T20:00', 'finished', { result: [0, 2], events: [['34′', 'Rode kaart thuisploeg (centrale verdediger)'], ['51′', '0–1 uitploeg na counter'], ['88′', '0–2 uitploeg, strafschop']] });
  fx[fx.length - 1].lh = 2.15; fx[fx.length - 1].la = 1.20; fx[fx.length - 1].note = 'T-60m snapshot met bevestigde line-up';
  mk('f02', 't01', 't03', '2026-12-01T21:00', 'finished', {});
  mk('f03', 't02', 't04', '2026-11-29T13:30', 'finished', {});
  mk('f04', 't06', 't08', '2026-11-29T14:30', 'finished', {});
  mk('f05', 't09', 't11', '2026-11-29T16:45', 'finished', {});
  mk('f06', 't10', 't12', '2026-11-30T21:00', 'finished', {});
  fx.forEach(f => {
    const d = new Date(f.ko + ':00');
    const c = new Date(d.getTime() - 3600000);
    f.cutoff = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')} ${String(c.getHours()).padStart(2, '0')}:${String(c.getMinutes()).padStart(2, '0')}`;
    if (f.status === 'finished') {
      if (!f.result) { const g = [pois(f.lh), pois(f.la)]; f.result = g; }
      f.lineup = 'BEVESTIGD'; f.rest = f.rest || [ri(3, 7), ri(3, 7)]; f.inj = f.inj || [ri(0, 3), ri(0, 3)];
      f.events = f.events || [[ri(10, 40) + '′', 'Eerste doelpunt'], [ri(55, 85) + '′', 'Wissel sleutelspeler']];
    }
    f.coach = (f.home === 't02' || f.away === 't02') ? 'RECENT (T0 14-10-2026)' : 'GEEN';
    const fields = [['Historische uitslagen', true], ['Eventdata (selectief)', true], ['Verwachte line-up', true], ['Bevestigde line-up', f.lineup === 'BEVESTIGD'], ['Blessures', true], ['Schorsingen', true], ['Rustdagen', true], ['Trainerperiode', true], ['xG / xGA', true], ['Tracking / fysieke data', false], ['Weersdata', false]];
    if (f.id === 'm04') fields[1][1] = false;
    if (f.id === 'm06') fields[4][1] = false;
    f.fields = fields;
    f.snaps = [
      { label: 'T-24h', what: 'baseline', lh: r2(f.lh + rnd(-0.08, 0.08)), la: r2(f.la + rnd(-0.08, 0.08)), status: 'locked' },
      { label: 'T-6h', what: 'nieuws', lh: f.lh, la: f.la, status: 'locked' },
      { label: 'T-60m', what: 'line-up', lh: f.status === 'finished' ? f.lh : null, la: f.status === 'finished' ? f.la : null, status: f.status === 'finished' ? 'locked' : 'pending' }
    ];
  });
  /* Blueprint V4 p.8/p.17: data-quality gate en uitstel. Deterministisch toegevoegd (geen rnd), zodat bestaande demowaarden gelijk blijven. */
  const FIELDS = ['Historische uitslagen', 'Eventdata (selectief)', 'Verwachte line-up', 'Bevestigde line-up', 'Blessures', 'Schorsingen', 'Rustdagen', 'Trainerperiode', 'xG / xGA', 'Tracking / fysieke data', 'Weersdata'];
  mk('m07', 't12', 't10', '2026-12-02T21:00', 'insufficient', { lineup: 'ONBEKEND', rest: [2, 4], inj: [null, null], cutoff: '2026-12-02 20:00', coach: 'GEEN', events: [],
    gate: 'Kritieke velden ontbreken na een providerstoring: verwachte line-up en xG/xGA van beide ploegen (demoscenario). Er wordt geen voorspelling vastgelegd.' });
  Object.assign(fx[fx.length - 1], { lh: null, la: null });
  fx[fx.length - 1].fields = FIELDS.map(n => [n, !['Eventdata (selectief)', 'Verwachte line-up', 'Bevestigde line-up', 'Blessures', 'xG / xGA', 'Tracking / fysieke data', 'Weersdata'].includes(n)]);
  mk('p01', 't08', 't06', '2026-12-01T18:30', 'postponed', { lineup: 'ONBEKEND', rest: [2, 4], inj: [1, 0], cutoff: '2026-12-01 17:30', coach: 'GEEN', events: [],
    postponed: 'Afgelast 2 uur voor aftrap: onbespeelbaar veld (demoscenario). Nieuwe datum nog niet bekend.' });
  fx[fx.length - 1].fields = FIELDS.map(n => [n, !['Bevestigde line-up', 'Tracking / fysieke data', 'Weersdata'].includes(n)]);
  fx.slice(-2).forEach(f => { f.snaps = [
    { label: 'T-24h', what: 'baseline', lh: f.status === 'postponed' ? f.lh : null, la: f.status === 'postponed' ? f.la : null, status: f.status === 'postponed' ? 'locked' : 'blocked' },
    { label: 'T-6h', what: 'nieuws', lh: null, la: null, status: f.status === 'postponed' ? 'cancelled' : 'blocked' },
    { label: 'T-60m', what: 'line-up', lh: null, la: null, status: f.status === 'postponed' ? 'cancelled' : 'blocked' }]; });
  const CRITICAL = ['Historische uitslagen', 'Verwachte line-up', 'xG / xGA'];
  const gateOk = f => CRITICAL.every(n => (f.fields.find(x => x[0] === n) || [n, false])[1]);
  const fixture = id => fx.find(f => f.id === id);

  /* ---------- Football Asset Manager (§07) ----------
     Ieder beeld gekoppeld aan entiteit-ID's + bron, gebruiksrecht en laatste verificatie.
     src = null betekent: geen gelicentieerd beeld beschikbaar → professionele fallback + registratie als ontbrekend. */
  const DEMO_TODAY = '2026-12-02', VERIFIED = '2026-12-02';
  const LEAGUES = { 'Premier League': 'L-PL', 'Eredivisie': 'L-ERE', 'La Liga': 'L-LIGA' };
  const assets = [];
  const asset = (o) => { const a = Object.assign({ playerId: null, teamId: null, managerId: null, leagueId: null, stadiumId: null, src: null, attribution: '—', checksum: null, cacheVersion: null, expires: null, lastVerification: VERIFIED }, o); a.type = a.type || ({ brand: 'svg', visual: 'webp', league: 'logo', crest: 'svg (vector)', stadium: 'svg (vector)', portrait: 'foto' })[a.kind]; a.url = a.src; assets.push(a); };
  asset({ kind: 'brand', id: 'logo', label: 'SPORTIQ-schildlogo', source: 'Aangeleverd door opdrachtgever (zip V2, sportiq-logo.svg)', rights: 'Eigendom opdrachtgever', src: 'assets/sportiq-logo.svg', status: 'beschikbaar', attribution: 'SPORTIQ', checksum: 'sha256:830f4db38f0c', cacheVersion: 'v1', expires: 'geen (eigen merk)' });
  asset({ kind: 'visual', id: 'hero-ball', label: '3D-voetbal (hero)', source: 'Aangeleverd door opdrachtgever (hero-football.webp, gegenereerd beeld volgens ASSET_CONTRACT)', rights: 'Aangeleverd voor dit project', src: 'assets/hero-football.webp', status: 'lage resolutie', attribution: 'Opdrachtgever', checksum: 'sha256:54063b0496ce', cacheVersion: 'v1', expires: 'geen', note: '242×181 px — hoge resolutie nodig' });
  Object.keys(LEAGUES).forEach(n => asset({ kind: 'league', id: LEAGUES[n], leagueId: LEAGUES[n], label: n + ' (competitielogo)', source: '—', rights: 'Licentie competitie vereist', status: 'ontbreekt', fallback: 'trofee-icoon' }));
  teams.forEach(t => {
    asset({ kind: 'crest', id: 'crest-' + t.id, teamId: t.id, leagueId: LEAGUES[t.comp], label: t.name + ' (clubwapen)', source: 'SPORTIQ originele vector (fictieve club)', rights: 'Eigen werk', status: 'fictief', fallback: 'vectorwapen' });
    asset({ kind: 'stadium', id: 'stadium-' + t.id, teamId: t.id, stadiumId: 'S-' + t.id, label: t.name + ' (stadionbeeld)', source: 'SPORTIQ originele vectorillustratie', rights: 'Eigen werk', status: 'tijdelijk', fallback: 'vectorstadion' });
  });
  players.forEach(p => asset({ kind: 'portrait', id: 'portrait-' + p.id, playerId: p.id, teamId: p.team, label: p.name + ' (spelersportret)', source: '—', rights: 'Portretrecht vereist', status: 'ontbreekt', fallback: 'silhouet + label' }));
  managers.forEach(m => asset({ kind: 'portrait', id: 'portrait-' + m.id, managerId: m.id, teamId: m.team, label: m.name + ' (trainersportret)', source: '—', rights: 'Portretrecht vereist', status: 'ontbreekt', fallback: 'silhouet + label' }));
  const assetFor = (kind, key) => assets.find(a => a.kind === kind && (a.id === key || a.teamId === key && kind === 'crest' || a.playerId === key || a.managerId === key));

  /* ---------- synthetisch kalibratiejournaal (n=300) ---------- */
  const synth = [];
  for (let i = 0; i < 300; i++) {
    const lh = r2(rnd(0.7, 2.4)), la = r2(rnd(0.5, 1.9));
    synth.push({ lh, la, gh: pois(lh), ga: pois(la) });
  }

  /* ---------- historische pool voor de similarity scanner (n=4000) ---------- */
  const pool = [];
  for (let i = 0; i < 4000; i++) {
    const strength = rnd(-1, 1), home = R() < 0.5 ? 1 : 0, xgd = cl(strength * 0.8 + rnd(-0.6, 0.6), -1.6, 1.6), style = rnd(0, 1), rest = ri(-4, 4), mgr = ri(1, 60), overlap = rnd(0.4, 1), form = rnd(-1, 1);
    const lh = cl(1.35 + 0.55 * strength + 0.25 * xgd + (home ? 0.15 : -0.1) + 0.1 * form, 0.3, 3.5), la = cl(1.15 - 0.45 * strength - 0.2 * xgd + (home ? -0.1 : 0.12), 0.25, 3);
    const yr = 2018 + Math.floor(i / 500);
    pool.push({ id: 'h' + i, season: `${yr}/${String((yr + 1) % 100).padStart(2, '0')}`, f: [strength, home, xgd, style, rest, mgr, overlap, form], gh: pois(lh), ga: pois(la) });
  }

  /* ---------- 24 agents / services ---------- */
  const GROUPS = [['data', 'Data intelligence'], ['football', 'Football intelligence'], ['prediction', 'Prediction'], ['external', 'External'], ['research', 'Research & learning'], ['v3', 'V3 / nieuwe modules']];
  const A = [
    [1, 'Historical Data', 'data', 'service', 'Laadt historische fixtures, uitslagen en events append-only in de warehouse.', 'Football-Data.co.uk-export (demo), StatsBomb Open Data (selectie)', 'read: raw store • write: raw_json', 'completed', 1840, 0, 'Laatste ingest: synthetische seizoenssnapshot', 'Schema-validatie batch 0413', ''],
    [2, 'Live Data', 'data', 'service', 'Zou line-ups en wedstrijdstatus ophalen zodra een gelicentieerde API gekoppeld is.', 'Sportmonks API (nog niet gekoppeld)', 'read: provider API', 'blocked', 0, 0, 'Geen', 'Wacht op API-sleutel en licentiecheck', 'Geen live API in prototype; status blijft DEMO'],
    [3, 'Data Verification', 'data', 'service', 'Schema-validatie, ID-resolutie, tijdstempels (observed_at / available_at) en lekkagecontrole.', 'Warehouse raw + genormaliseerd', 'read: warehouse • write: quality_status', 'completed', 960, 0, '3 conflicten gemarkeerd, 0 automatisch ingevuld', 'Conflictcheck T-60m', ''],
    [4, 'Football Knowledge', 'data', 'agent', 'Beheert Football DNA: spelers, trainers, clubs met start-/einddata en vaste IDs.', 'Warehouse, interne ID-map', 'read: warehouse • write: dna_profiles', 'completed', 4120, 18400, 'Transfers en trainerstermijnen bijgewerkt (demo)', 'Herberekenen rolprofielen', ''],
    [5, 'Player Analyst', 'football', 'agent', 'Bouwt spelersprofielen per 90 en per possession, met shrinkage bij weinig minuten.', 'Events, line-ups', 'read: features', 'completed', 5230, 22100, '72 profielen (synthetisch)', 'Onderzoeksvraag Dario Velde: rol of tegenstand?', ''],
    [6, 'Team Analyst', 'football', 'agent', 'Teamsterkte, stijlvector en tegenstandgecorrigeerde procesvorm.', 'Features', 'read: features', 'completed', 3880, 16900, 'Stijlvectoren 12 clubs', 'Game-state correctie PPDA', ''],
    [7, 'Manager Analyst', 'football', 'agent', 'Trainersperiodes, formatie per fase, wisselmomenten en regimewissels.', 'Line-ups, events', 'read: features', 'running', 2950, 9800, 'Regimewissel Harrowgate City (T0 14-10-2026)', 'Voor/na-vergelijking met tegenstandcorrectie', ''],
    [8, 'Tactical Analyst', 'football', 'agent', 'Fase-specifieke patronen; legt alleen vast wat data of betrouwbare analyse ondersteunt.', 'Events, line-ups', 'read: features', 'queued', 0, 0, 'Geen', 'Opbouw-vs-press signalen m01', ''],
    [9, 'Injury & Availability', 'football', 'agent', 'Blessures, schorsingen, rustdagen en conflicterende bronnen markeren.', 'Officiële clubberichten (demo)', 'read: sources • write: availability', 'running', 1730, 6400, '1 conflict m01 (bron A vs bron B)', 'T-60m line-upcheck', ''],
    [10, 'Historical Pattern', 'football', 'service', 'k-nearest neighbors op pre-match features, alleen data tot voorspeltijdstip.', 'Feature store (point-in-time)', 'read: features', 'completed', 640, 0, '4.000 fixtures doorzocht (synthetisch)', 'Regime-filter test', ''],
    [11, 'Exact Score Engine', 'prediction', 'service', 'Poisson joint distribution; Dixon-Coles als scenario. Deterministisch.', 'Feature snapshot', 'compute only', 'completed', 12, 0, 'poisson-demo-v1', 'm01 T-60m na line-up', ''],
    [12, 'Match Outcome Engine', 'prediction', 'service', '1X2 en doelpuntenverdeling afgeleid uit de scorematrix.', 'Exact Score Engine', 'compute only', 'completed', 4, 0, 'Sommen gecontroleerd (tolerantie 1e-9)', 'Volgende snapshot', ''],
    [13, 'Player Performance Engine', 'prediction', 'service', 'Distributies voor schoten / goals per line-up-scenario.', 'Spelersfeatures', 'compute only', 'queued', 0, 0, 'Geen', 'Scenario A/B Dario Velde', ''],
    [14, 'Match Simulation Engine', 'prediction', 'service', 'Monte Carlo scenario’s met verschillende doelpuntparameters.', 'Exact Score Engine', 'compute only', 'queued', 0, 0, 'Geen', 'Gevoeligheid line-up scenario’s', ''],
    [15, 'News Intelligence', 'external', 'agent', 'Leest officiële, gelicentieerde berichtgeving en labelt bron, datum, betrouwbaarheid.', 'Alleen bronnen met rechten', 'read: licensed feeds', 'error', 2210, 7300, 'Laatste run afgebroken', 'Retry na rechtencheck', 'Bron zonder licentiestatus geweigerd (geen fallback-data)'],
    [16, 'External Source', 'external', 'agent', 'Ontvangt externe voorspellingen via API/CSV/portaal onder contract; read-only.', 'Partner-API / CSV (demo)', 'read-only', 'blocked', 0, 0, 'Telegram connector: DISABLED', 'Geen – rechten niet vastgesteld', 'Telegram-connector uitgeschakeld: geen rechten voor AI-verwerking'],
    [17, 'Source Reputation', 'external', 'service', 'Reputatiescore op vooraf vastgelegde, volledige datasets.', 'External records', 'compute only', 'completed', 310, 0, '3 bronnen gescoord, 1 onbekend', 'Herberekenen na nieuwe records', ''],
    [18, "Devil's Advocate", 'research', 'agent', 'Zoekt tegenbewijs, alternatieve verklaringen en datalekken bij elke hypothese.', 'Audit, features', 'read-only', 'completed', 3640, 14200, '2 hypotheses verzwakt', 'Cohesie-proxy bias check', ''],
    [19, 'Post-Match Forensic', 'research', 'agent', 'Vergelijkt uitslag met vooraf vastgelegde verdeling; classificeert fouten zonder hindsight bias.', 'Journal, events', 'read: journal • write: audit', 'completed', 4410, 17600, '6 audits (incl. correcte voorspellingen)', 'f01 hypothese-experiment', ''],
    [20, 'Model Learning & Validation', 'research', 'service', 'Champion/challenger op dezelfde cutoff, fixtures en metric; release gate.', 'Journal, registry', 'read: registry • write: candidates', 'running', 9120, 0, 'Challenger V3 in validatie', 'Rolling-window log loss', ''],
    [21, 'Team Cohesion', 'v3', 'agent', 'Proxy’s voor taakcohesie: line-up overlap, pass reciprocity, gezamenlijke minuten.', 'Events, line-ups', 'read: features', 'queued', 0, 0, 'Geen', 'Cohesion scan alle clubs', ''],
    [22, 'Form & Momentum', 'v3', 'service', 'Vier tijdvensters, exponentieel verval, tegenstandcorrectie via residuals.', 'Features', 'compute only', 'completed', 220, 0, 'Vormkaarten 12 clubs', 'Half-life tuning (offline)', ''],
    [23, 'Player Role Fit', 'v3', 'agent', 'Rolclusters en wedstrijdspecifieke fit tegen tactiek en tegenstander.', 'Events, features', 'read: features', 'completed', 3010, 11800, 'Rolscenario A/B voorbereid', 'Complementariteit met regularisatie', ''],
    [24, 'Style Match-up', 'v3', 'agent', 'Stijl-interacties als onderzoekssignaal; alleen gevalideerde effecten naar het model.', 'Features, historische comparables', 'read: features', 'running', 2480, 8700, 'Match-up matrix m01', 'Rolling backtest interactie press vs opbouw', '']
  ];
  const agents = A.map(a => ({ no: a[0], name: a[1], group: a[2], kind: a[3], task: a[4], sources: a[5], tools: a[6], status: a[7], latency: a[8], tokens: a[9], memory: a[10], next: a[11], error: a[12], input: 'snap-' + (a[0] % 3 === 0 ? 'T-6h' : 'T-24h') + '-m01', evidence: a[7] === 'completed' ? ['ev-demo-' + String(a[0] * 7).padStart(3, '0'), 'ev-demo-' + String(a[0] * 7 + 3).padStart(3, '0')] : [], model: a[3] === 'agent' ? 'llm-orchestrator-demo' : 'deterministic-v1' }));

  /* ---------- externe bronnen ---------- */
  const RW = [['Historie', 25], ['Prestatie', 25], ['Timestamp', 15], ['Fouten', 10], ['Onafhankelijkheid', 10], ['Activiteit', 5], ['Engagement', 5], ['Onderbouwing', 5]];
  const sources = [
    { id: 'A', name: 'Analyst A', records: 428, family: 'Eigen methode', channel: 'Partner-API', rights: 'Contract (demo)', comp: [0.92, 0.9, 0.95, 0.8, 0.85, 0.8, 0.6, 0.8] },
    { id: 'B', name: 'Research B', records: 312, family: 'Familie X', channel: 'CSV-upload', rights: 'Contract (demo)', comp: [0.85, 0.84, 0.9, 0.7, 0.7, 0.6, 0.5, 0.8] },
    { id: 'C', name: 'Analyst C', records: 71, family: 'Eigen methode', channel: 'SPORTIQ-portaal', rights: 'In onderzoek', comp: [0.4, 0.35, 0.6, 0.5, 0.4, 0.6, 0.4, 0.2] },
    { id: 'D', name: 'Private D', records: 0, family: 'Onbekend', channel: 'Geen', rights: 'Onbekend', comp: null }
  ];
  const consensus = { fixture: 'f01', locked: [2, 1], rows: [['Externe bron A', [2, 1], 'Eigen methode'], ['Externe bron B', [2, 0], 'Familie X'], ['Externe bron C', [2, 1], 'Eigen methode'], ['Externe bron D', [1, 1], 'Eigen methode'], ['Externe bron E', [2, 1], 'Eigen methode'], ['Externe bron F', [3, 1], 'Familie X']] };

  /* ---------- learning / registry ---------- */
  const registry = {
    weeks: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'],
    series: [
      { name: 'Champion V1', color: 'var(--mint)', data: [1.11, 1.10, 1.08, 1.09, 1.07, 1.08, 1.07, 1.06] },
      { name: 'Challenger V2', color: 'var(--blue)', data: [1.18, 1.145, 1.10, 1.07, 1.055, 1.035, 1.025, 1.015], dash: true },
      { name: 'Challenger V3', color: '#F6F5ED', data: [1.23, 1.155, 1.08, 1.045, 1.015, 0.99, 0.97, 0.95] }
    ]
  };

  const refs = [
    ['S01 Football-Data.co.uk', 'Historische CSV’s: uitslagen, statistieken, historische odds; rechten en definities controleren', 'https://football-data.co.uk/data'],
    ['S02 Hudl StatsBomb Open Data', 'Selectieve open eventdata; licentie en attributie volgen', 'https://github.com/hudl/open-data'],
    ['S03 Sportmonks Football API en pricing', 'Publiek vanaf €29/mnd; historie, odds en commerciële rechten mogelijk extra', 'https://www.sportmonks.com/football-api/plans-pricing/'],
    ['S04 Sportmonks gebruiksvoorwaarden', 'Beeldrechten voor foto’s en logo’s liggen bij de afnemer', 'https://www.sportmonks.com/terms-of-service/'],
    ['S05 Odds API voorwaarden', 'Commerciële redistributie vraagt aparte licentie; geen bevestigde NL Bet365-feed', 'https://odds-api.io/terms'],
    ['S06 Opta Analyst predictions', 'Gebruikt o.a. marktquoteringen; niet onafhankelijk van odds', 'https://theanalyst.com/articles/opta-football-predictions'],
    ['S07 ClubElo', 'Publieke teamratings; automatiserings- en gebruiksrechten controleren', 'https://clubelo.com/'],
    ['S08 Telegram Content Licensing', 'AI-verwerking en dataverzameling sterk beperkt', 'https://telegram.org/tos/content-licensing'],
    ['S09 Dixon & Coles (1997)', 'Wetenschappelijke basis dynamische scoremodellering', 'https://doi.org/10.1111/1467-9876.00065'],
    ['S10 Bet365 NL voorwaarden', 'Beperkingen op scraping, extractie en AI-gebruik', 'https://help.bet365.nl/s/nl-nl/terms-and-conditions'],
    ['S11 Ksa onderzoek Analyse Master', 'Geen overtreding bij vergunninghouders; wel zorgen over platform en jonge gebruikers', 'https://kansspelautoriteit.nl/onderzoek-analyse-master-geen-overtredingen-vergunninghouders-wel-zorgen-over-platform'],
    ['S12 Ksa regels kansspelreclame', 'Reclamebeperkingen, kwetsbare groepen, rolmodellen', 'https://kansspelautoriteit.nl/belangrijkste-regels-voor-kansspelreclame'],
    ['S13 Ksa affiliatewebsites', 'Geen reclame voor aanbod zonder Nederlandse vergunning', 'https://kansspelautoriteit.nl/ksa-attendeert-affiliatewebsites-op-regels-voor-reclame-kansspelen'],
    ['S14 Ksa niet-toegestane wedopties', 'O.a. gele en rode kaarten; niet iedere markt is toegestaan', 'https://kansspelautoriteit.nl/overtredingen-gevonden-bij-onderzoek-niet-toegestane-wedopties'],
    ['S15 Autoriteit Persoonsgegevens — AI en AVG', 'Privacy by design/default bij persoonsgegevens', 'https://autoriteitpersoonsgegevens.nl/themas/algoritmes-ai/algoritmes-ai-en-de-avg/regels-bij-gebruik-van-ai-algoritmes'],
    ['S16 ACM bedenktijd online verkoop', 'Consumentenregels digitale diensten', 'https://www.acm.nl/nl/verkoop-aan-consumenten/klantenservice/bedenktijd'],
    ['S17 Belastingdienst cryptovaluta', 'Crypto-omzet voor btw in euro’s omrekenen', 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/zakelijk/winst/inkomstenbelasting/inkomstenbelasting_voor_ondernemers/bitcoins-en-andere-cryptovalutas'],
    ['V3 Team-building meta-analyse (2024)', 'Onderzoek naar teamcohesie; geen clubscore', 'https://pubmed.ncbi.nlm.nih.gov/38558775/'],
    ['V3 Telegram API Terms', 'API- en AI-beperkingen', 'https://core.telegram.org/api/terms'],
    ['V3 Telegram Bot Developer Terms', 'Dataverzameling en AI-producten', 'https://telegram.org/tos/bot-developers']
  ];

  return { CRITICAL, gateOk, DEMO_TODAY, LEAGUES, assets, assetFor, SEED, math, COMPS, teams, team, managers, manager, players, player, fixtures: fx, fixture, synth, pool, agents, GROUPS, sources, RW, consensus, registry, refs, rnd: mulberry32(fnv('ui-sim')) };
})();
