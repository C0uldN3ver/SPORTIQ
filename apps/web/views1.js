/* SPORTIQ views deel 1: terminal, wedstrijden, score lab, journal, spelers, clubs, trainers */
window.V = (function () {
  'use strict';
  const { D, M, S, $, esc, pc, dc, nl, ko, tn, sc, fixName, card, kpi, meter, pair, kv, box, chip, seg, sel, rng, tag, line, vbars, pitch, shape, matrixHtml, UPD, ACT, toast, openSheet, render, refresh, now, crest, ic, VIS, dstat, info, adv } = C;
  const V = {};
  const navEntry = () => { for (const g of C.NAV) for (const x of g[1]) if (x[0] === S.route || x[3] === S.route) return [x, g[0]]; return null; };
  const kick = () => { const n = navEntry(); return n ? (n[0][2] !== '—' ? n[0][2] + ' · ' : '') + n[1] : 'Football Intelligence'; };
  const ROOTV = ['overview', 'matches', 'players', 'research', 'profile'];
  const head = (t, lede, right, crumb) => { const n = navEntry(), badge = n && !ROOTV.includes(S.route) ? `<span class="ibadge">${ic(n[0][4])}</span>` : ''; return `<div class="vh"><div class="ttl">${badge}<div>${crumb ? `<div class="crumb">${crumb}</div>` : ''}${ROOTV.includes(S.route) ? '' : `<span class="kicker">${kick()}</span>`}<h1>${t}</h1></div></div>${right ? `<div class="row">${right}</div>` : ''}${lede ? `<p class="lede" style="flex-basis:100%;margin-top:-4px">${lede}</p>` : ''}</div>`; };
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const compl = f => f.fields.filter(x => x[1]).length / f.fields.length;
  const fxUp = () => D.fixtures.filter(f => f.status === 'upcoming');
  const fxFin = () => D.fixtures.filter(f => f.status === 'finished');
  const notFound = what => head('Niet gevonden', `Geen ${what} met dit ID in de demodataset.`, '<a class="si-btn" href="#overview">Naar overview</a>');
  V._h = { head, kick, avg, compl, fxUp, fxFin, notFound };
  S.fsel = C.latest('f01').id;

  /* ---------- datastatus ---------- */
  function stateBanner() {
    const s = S.sys.state;
    if (s === 'stale') return `<div class="banner amb"><b>STALE</b><span>Laatste geslaagde sync 02-12-2026 06:00 (gesimuleerd). Waarden zijn niet ververst en worden niet fictief aangevuld. <a href="#system">Systeemstatus</a></span></div>`;
    if (s === 'error') return `<div class="banner red"><b>ERROR</b><span>Fixture-service antwoordt niet (gesimuleerd). Er wordt geen vervangende data getoond. <button class="si-btn si-btn--sm" data-set="sys.state" data-val="normal" data-full>Opnieuw proberen</button></span></div>`;
    if (s === 'loading') return `<div class="banner blu"><b>LOADING</b><span>Snapshot wordt geladen (gesimuleerde status, zet terug via <a href="#system">System Health</a>).</span></div>`;
    if (s === 'empty') return `<div class="banner blu"><b>EMPTY</b><span>De provider leverde 0 fixtures voor deze periode (gesimuleerd).</span></div>`;
    return '';
  }
  function guard(html) {
    const s = S.sys.state;
    if (s === 'loading') return '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
    if (s === 'error') return '<div class="empty">Geen data beschikbaar door een gesimuleerde storing. Er wordt niets ingevuld.</div>';
    if (s === 'empty') return '<div class="empty">Geen wedstrijden gevonden voor deze periode.</div>';
    return html;
  }
  V._s = { stateBanner, guard };

  /* ---------- filters & wedstrijdkaarten ---------- */
  function filtered() {
    const F = S.filters, q = F.q.trim().toLowerCase();
    return fxUp().filter(f => (F.comp === 'all' || f.comp === F.comp) && (F.day === 'all' || f.ko.slice(0, 10) === F.day) && (!q || fixName(f).toLowerCase().includes(q)) && compl(f) * 100 >= F.cov);
  }
  const days = () => [...new Set(fxUp().map(f => f.ko.slice(0, 10)))];
  function filterBar() {
    const F = S.filters;
    return `<div class="g" style="gap:12px"><div class="seg chiprow" role="group" aria-label="Datum">${[['all', 'Alle'], ...days().map(d => [d, ko(d + 'T12:00').split(' •')[0]])].map(o => `<button type="button" class="si-tab${F.day === o[0] ? ' on' : ''}" data-set="filters.day" data-val="${o[0]}" data-full aria-pressed="${F.day === o[0]}">${o[1]}</button>`).join('')}<button type="button" class="si-tab icon-only" data-act="morefilters" aria-label="Meer filters">${ic('calendar')}</button></div>
      <label class="selwrap">${ic('trophy')}<select class="si-field" id="i-filters-comp" data-in="filters.comp" data-full aria-label="Competitie">${[['all', 'Alle competities'], ...D.COMPS.map(c => [c, c])].map(o => `<option value="${o[0]}"${o[0] === F.comp ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>${ic('chevd', 'chev')}</label>
      <details class="more" id="morefilters"${S.moreOpen ? ' open' : ''}><summary>${ic('settings')} Meer filters: team, voorspellingstype, datadekking</summary><div class="filters mt"><label class="fld">Team<input type="search" id="i-filters-q" data-in="filters.q" value="${esc(F.q)}" placeholder="Zoek club"></label>${sel('filters.type', 'Voorspellingstype', [['score', 'Exacte score'], ['1x2', '1X2'], ['goals', 'Expected goals']], F.type)}${sel('filters.cov', 'Min. datadekking', [[0, 'Alle'], [75, '≥ 75%'], [80, '≥ 80%'], [90, '≥ 90%']], F.cov)}</div></details></div>`;
  }
  ACT.morefilters = () => { const d = $('#morefilters'); if (d) { d.open = !d.open; S.moreOpen = d.open; if (d.open) d.scrollIntoView({ block: 'nearest' }); } };
  function midVal(e) {
    const t = S.filters.type;
    if (t === '1x2') return `<small>1 · X · 2</small><b style="font-size:12.5px;line-height:1.45;text-shadow:none">${pc(e.probs[0], 0)}<br>${pc(e.probs[1], 0)}<br>${pc(e.probs[2], 0)}</b>`;
    if (t === 'goals') return `<small>xG</small><b style="font-size:16px">${dc(e.eh, 1)}–${dc(e.ea, 1)}</b>`;
    return `<small>Voorspelling</small><b>${e.top[0]} – ${e.top[1]}</b><em>${pc(e.topP)}</em>`;
  }
  function rowHead(f) { const d = ko(f.ko).split(' • '); return `<div class="comp">${ic('trophy')}${f.comp}</div><div class="tm">${d[1]}<small>${d[0]}</small></div><div class="teams"><div class="si-team">${crest(f.home)}<span>${tn(f.home)}</span></div><div class="si-team">${crest(f.away)}<span>${tn(f.away)}</span></div></div>`; }
  function matchCard(f, compact) {
    const e = C.latest(f.id);
    return `<a class="si-match" href="#match-${f.id}" data-interactive="true" aria-label="${esc(fixName(f))}, ${ko(f.ko)}">${rowHead(f)}<div class="si-score">${midVal(e)}</div>${compact ? '' : `<div class="ft"><span class="dotst ${C.lu(f)[1]}">line-up ${C.lu(f)[0]}</span><span>dekking ${pc(compl(f), 0)}</span><span>${e.label} • ${e.id}</span>${S.sys.state === 'stale' ? tag('STALE', 'amb') : ''}</div>`}</a>`;
  }
  const finCard = f => `<a class="si-match" href="#match-${f.id}" aria-label="${esc(fixName(f))}, afgerond">${rowHead(f)}<div class="si-score"><small>Uitslag</small><b>${f.result[0]} – ${f.result[1]}</b><em>demo</em></div></a>`;
  V._mc = { matchCard, finCard };
  const mlist = () => { const l = filtered(); return l.length ? l.map(f => matchCard(f)).join('') : `<div class="empty">Geen wedstrijden voor deze filters. <button class="si-btn si-btn--sm" data-act="resetf">Filters wissen</button></div>`; };
  ACT.resetf = () => { S.filters = { comp: 'all', day: 'all', q: '', type: 'score', cov: 0 }; render(true); };

  /* ---------- shared cinematic components (port of CinematicComponents.jsx) ---------- */
  function probBar(p, hs, as) {
    return `<div class="si-prob-bar" role="img" aria-label="Kansen: ${hs} wint ${pc(p[0])}, gelijk ${pc(p[1])}, ${as} wint ${pc(p[2])}">${p.map(x => `<span style="flex:${x.toFixed(4)}"></span>`).join('')}</div>`;
  }
  function outcomeBar(p, hn, an) {
    const valid = p.length === 3 && Math.abs(p[0] + p[1] + p[2] - 1) < 0.001;
    if (!valid) return '<p class="note">Geen gevalideerde kansverdeling beschikbaar.</p>';
    return `<div class="outc">${[[p[0], hn + ' winst', 'var(--green-light)'], [p[1], 'Gelijkspel', 'var(--gold-hi)'], [p[2], an + ' winst', 'var(--red-light)']].map(x => `<div><b style="color:var(--text)">${pc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div>${probBar(p, hn, an)}<div class="legend" style="margin-top:8px"><span><i style="background:#47C886"></i>${esc(hn)}</span><span><i style="background:#E8BC59"></i>Gelijk</span><span><i style="background:#B84D68"></i>${esc(an)}</span></div>`;
  }
  function scoreFeature(hg, ag, prob, label, sub) {
    return `<section class="si-score-feature"><div><div class="lab">${label || 'Voorspelde eindstand'}</div><strong>${hg == null ? '—' : `${hg} – ${ag}`}</strong><div class="sub2">${sub || 'Meest waarschijnlijke modelstand • demonstratiedata'}</div></div><div class="si-score-chance"><b>${Number.isFinite(prob) ? pc(prob) : '—'}</b><small>Kans op deze stand</small></div></section>`;
  }
  V._probBar = probBar; V._outcomeBar = outcomeBar; V._scoreFeature = scoreFeature;
  const section = (title, link, linkText) => `<div class="si-section-head"><h2>${title}</h2>${link ? `<a href="#${link}">${linkText || 'Alles bekijken'}</a>` : ''}</div>`;
  V._section = section;
  /* paginahero + ring + radar (eigen hoofdvisual per pagina) */
  const ph = (kick, title, sub, vis, cls, style) => `<section class="si-panel ph ${cls || ''}"${style ? ` style="${style}"` : ''}><div class="ph-copy"><span class="si-kicker">${kick}</span><div class="ph-t">${title}</div>${sub ? `<p>${sub}</p>` : ''}</div>${vis ? `<div class="ph-vis">${vis}</div>` : ''}</section>`;
  const ring = (frac, big, small, label) => { const c = 2 * Math.PI * 50, f = Math.max(0, Math.min(1, frac)), seg = f > 0 ? Math.max(f, 0.015) : 0; return `<svg class="ring2" viewBox="0 0 120 120" role="img" aria-label="${esc(label || big)}"><circle cx="60" cy="60" r="50" class="bg"/><circle cx="60" cy="60" r="50" class="fg" stroke-dasharray="${(c * seg).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="60" class="rv">${big}</text><text x="60" y="78" class="rs">${small || ''}</text></svg>`; };
  function radar(axes, A, B, an, bn) {
    const cx = 150, cy = 128, R = 92, n = axes.length, pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * v / 100, cy + Math.sin(a) * R * v / 100]; };
    const poly = vals => vals.map((v, i) => pt(i, v).map(x => x.toFixed(1)).join(',')).join(' ');
    let g = '';
    [25, 50, 75, 100].forEach(l => { g += `<polygon points="${poly(axes.map(() => l))}" class="rg"/>`; });
    axes.forEach((x, i) => { const [x2, y2] = pt(i, 100), [lx, ly] = pt(i, 122); g += `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="ra"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" class="rl">${x}</text>`; });
    g += `<polygon points="${poly(A)}" class="pa"/><polygon points="${poly(B)}" class="pb"/>`;
    A.forEach((v, i) => { const [x, y] = pt(i, v); g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="da" tabindex="0" data-tip="<b>${esc(an)}</b><br>${axes[i]}: ${v}"/>`; });
    B.forEach((v, i) => { const [x, y] = pt(i, v); g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="db" tabindex="0" data-tip="<b>${esc(bn)}</b><br>${axes[i]}: ${v}"/>`; });
    return `<svg class="radar2" viewBox="0 0 300 256" role="img" aria-label="Stijlradar ${esc(an)} tegen ${esc(bn)}">${g}</svg><div class="legend"><span><i style="background:#47C886"></i>${esc(an)}</span><span><i style="background:#E8BC59"></i>${esc(bn)}</span></div>`;
  }
  V._ph = ph; V._ring = ring; V._radar = radar;

  /* ---------- 01 HOME ---------- */
  function featured(f) {
    const e = C.latest(f.id), h = D.team(f.home), a = D.team(f.away);
    return `<section class="si-panel si-panel--gold si-panel--feature card feat"><div class="ch"><div class="lbl">${ic('calendar')}Volgende topwedstrijd</div>${tag('DEMO')}</div><div class="tl" style="margin-top:4px"><a class="t" href="#club-${h.id}">${crest(h.id, 'md')}<span>${h.name}</span></a><span class="v">vs</span><a class="t r" href="#club-${a.id}">${crest(a.id, 'md')}<span>${a.name}</span></a></div><p class="meta">${f.comp} • ${ko(f.ko)}</p><a class="si-btn si-btn--primary si-btn--block" href="#match-${f.id}">Bekijk analyse ${ic('chevr')}</a><p class="note" style="text-align:center">Modelstand ${sc(e.top[0], e.top[1])} • ${pc(e.topP)} kans • geen zekerheid</p></section>`;
  }
  /* ---------- uitleg in gewone taal (§08 Simple mode) — alles afgeleid uit modelinvoer, geen taalmodel ---------- */
  const sgn = v => (v >= 0 ? '+' : '') + dc(v);
  const teamForm = t => { const l = t.log.slice(-5); return { pts: l.reduce((a, g) => a + g.pts, 0), xgd: avg(l.map(g => g.xf - g.xa)) }; };
  const keyPlayer = tid => D.players.filter(p => p.team === tid && p.minutes >= 600).sort((x, y) => (y.xg + y.xa) / y.minutes - (x.xg + x.xa) / x.minutes)[0];
  function explain(f, e) {
    const h = D.team(f.home), a = D.team(f.away), p = e.probs, fh = teamForm(h), fa = teamForm(a);
    const fav = p[0] >= p[2] ? h : a, und = fav === h ? a : h, mx = Math.max(...p), eloD = h.elo - a.elo;
    const stronger = Math.abs(eloD) < 25 ? null : (eloD > 0 ? h : a);
    const unc = mx < 0.45 ? ['hoog', 'Geen enkele uitkomst haalt 45%: dit is een open wedstrijd.'] : mx < 0.6 ? ['gemiddeld', 'Er is een lichte favoriet, maar een verrassing is goed mogelijk.'] : ['lager', 'Er is een duidelijke favoriet, maar ook dan gaat het geregeld anders.'];
    const circ = [`${h.short} speelt thuis (thuisvoordeel zit in het model)`, `rustdagen ${f.rest[0]} tegen ${f.rest[1]}`, (f.fields.some(x => /^Blessures/.test(x[0]) && !x[1]) ? `gemelde blessures ${f.inj[0]} tegen ${f.inj[1]} (bronnen spreken elkaar tegen)` : `bevestigde blessures ${f.inj[0]} tegen ${f.inj[1]}`), f.lineup === 'PENDING' ? 'opstellingen nog niet bekend' : 'opstellingen bevestigd'];
    if (f.coach !== 'GEEN') circ.push(`recente trainerswissel bij ${f.home === 't02' ? h.short : a.short}`);
    const ffav = fav === h ? fh : fa, fund = fav === h ? fa : fh, against = [];
    if (fund.xgd > ffav.xgd + 0.15) against.push(`${und.short} speelt de laatste 5 wedstrijden onderliggend beter (xG-verschil ${sgn(fund.xgd)} tegen ${sgn(ffav.xgd)}).`);
    if (p[1] >= 0.26) against.push(`Een gelijkspel is met ${pc(p[1])} een serieuze optie.`);
    if (f.lineup === 'PENDING' && f.status !== 'finished') against.push('De opstellingen zijn nog niet bevestigd; één belangrijke afwezige kan het beeld veranderen.');
    if (f.coach !== 'GEEN') against.push('Na een trainerswissel zijn oudere wedstrijden minder representatief.');
    if (!against.length) against.push(`Weinig directe tegensignalen, maar ${und.short} wint volgens het model in ${pc(fav === h ? p[2] : p[0])} van de gevallen.`);
    const missing = f.fields.filter(x => !x[1]).map(x => x[0].replace(/ \(.*\)$/, '').toLowerCase());
    return { h, a, p, fav, und, stronger, fh, fa, unc, kh: keyPlayer(h.id), ka: keyPlayer(a.id), circ, against, missing };
  }
  function oneLine(f, e) {
    const x = explain(f, e), t = e.top, other = x.stronger === x.h ? x.a : x.h;
    const s1 = x.stronger ? `${x.stronger.short} is op papier sterker (Elo ${x.stronger.elo} tegen ${other.elo})` : 'De ploegen zijn op papier ongeveer even sterk';
    return `${s1}${!x.stronger || x.stronger === x.h ? ` en ${x.h.short} speelt thuis` : `, maar ${x.h.short} speelt thuis`}. ${sc(t[0], t[1])} is de meest waarschijnlijke stand, toch is er ${pc(1 - e.topP, 0)} kans op een andere uitslag.`;
  }
  function explainPanel(f, e) {
    const x = explain(f, e), t = e.top, fin = f.status === 'finished', pl = q => q ? `<a href="#player-${q.id}">${esc(q.name)}</a> (${q.pos}, ${dc((q.xg + q.xa) / q.minutes * 90)} xG+xA per 90)` : 'onvoldoende minuten in de dataset';
    const why = [`Het model verwacht ${dc(e.lh, 1)} doelpunten voor ${x.h.short} en ${dc(e.la, 1)} voor ${x.a.short}. ${info('lambda')}`, x.stronger ? `${x.stronger.short} is op papier sterker (Elo ${x.stronger.elo} tegen ${(x.stronger === x.h ? x.a : x.h).elo}). ${info('elo')}` : 'Geen duidelijk verschil in teamsterkte (Elo). ' + info('elo'), `${x.h.short} speelt thuis; thuisvoordeel zit in het model.`];
    const row = r => `<div class="ex"><span class="ibadge">${ic(r[0])}</span><div><b>${r[1]}</b><p>${r[2]}</p></div></div>`;
    const main = [
      ['target', 'Wat verwacht SPORTIQ?', `${fin ? 'Vooraf verwacht: ' : ''}<b>${sc(t[0], t[1])}</b> als meest waarschijnlijke stand (${pc(e.topP)}). Een andere stand is waarschijnlijker dan deze stand alleen. Thuiswinst ${pc(x.p[0])}, gelijk ${pc(x.p[1])}, uitwinst ${pc(x.p[2])}.${fin ? ` Werkelijke uitslag: <b>${sc(f.result[0], f.result[1])}</b>.` : ''}`],
      ['brain', 'Waarom?', `<span class="why">${why.map(w => `<span>${w}</span>`).join('')}</span>`],
      ['alert', 'Wat spreekt ertegen?', x.against.slice(0, 3).join(' ')],
      ['bars', 'Hoe onzeker is het?', `Onzekerheid: <b>${x.unc[0]}</b>. ${x.unc[1]} Kans dat het géén ${sc(t[0], t[1])} wordt: ${pc(1 - e.topP)}. ${info('topscore')}`],
      ['database', 'Welke gegevens ontbreken?', `${x.missing.length ? 'Ontbreekt: ' + x.missing.join(', ') + '. Ontbrekende gegevens worden niet ingevuld.' : 'Geen ontbrekende velden in de demodataset.'}`]
    ];
    const more = [
      ['shield', 'Welke ploeg lijkt sterker?', `${x.stronger ? `<b>${x.stronger.name}</b> (Elo ${x.stronger.elo} tegen ${(x.stronger === x.h ? x.a : x.h).elo}).` : 'Geen duidelijk verschil in teamsterkte.'} Vorm laatste 5: ${x.h.short} ${x.fh.pts} punten (xG-verschil ${sgn(x.fh.xgd)}), ${x.a.short} ${x.fa.pts} punten (${sgn(x.fa.xgd)}).`],
      ['users', 'Welke spelers hebben invloed?', `${x.h.short}: ${pl(x.kh)}. ${x.a.short}: ${pl(x.ka)}.`],
      ['clock', 'Welke omstandigheden zijn belangrijk?', x.circ.join(' • ') + '.']
    ];
    return `<section class="si-panel explain"><div class="ch"><div><h3>In gewone taal</h3><p class="sub">Uitleg berekend uit de modelinvoer • geen taalmodel</p></div>${dstat('sim')}</div><div class="ex-rows">${main.map(row).join('')}</div><details class="ex-more"><summary>Meer uitleg: sterkste ploeg, sleutelspelers, omstandigheden</summary><div class="ex-rows">${more.map(row).join('')}</div></details><p class="ex-src">${ic('lock')}<span>Bron en status: <b>${e.id}</b> • ${e.label} • ${e.model} • vergrendeld ${e.created} • DEMO, geen actuele analyse. Simple en Advanced tonen exact deze voorspelling. <a href="#journal">Journal</a> • <a href="#context">bronnen</a></span></p></section>`;
  }
  V._explain = explainPanel; V._oneLine = oneLine;

  /* ---------- 01 HOME: dagprogramma (instructie §05, blueprint p.8 en p.56) ---------- */
  const addDays = (d, n) => { const x = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n)); return x.toISOString().slice(0, 10); };
  const dshort = s => `${s.slice(8, 10)}-${s.slice(5, 7)} ${s.slice(11, 16)}`;
  const hasPred = f => !!C.latest(f.id) && f.status !== 'insufficient';
  const isResult = f => f.status === 'finished' || f.status === 'postponed';
  function anaStatus(f) {
    if (f.status === 'finished') return ['Afgerond • audit beschikbaar', 'ok'];
    if (f.status === 'postponed') return ['Uitgesteld • voorspelling gearchiveerd', 'warn'];
    if (f.status === 'insufficient') return ['Onvoldoende data • geen voorspelling', 'warn'];
    const L = C.latest(f.id); return [`Vergrendeld ${L.label}${f.lineup === 'PENDING' ? ' • line-up verwacht' : ''}`, 'q'];
  }
  const favBtn = id => `<button type="button" class="fav${S.favs.includes(id) ? ' on' : ''}" data-act="fav" data-team="${id}" aria-pressed="${S.favs.includes(id)}" aria-label="${esc(D.team(id).name)} ${S.favs.includes(id) ? 'uit favorieten halen' : 'als favoriet markeren'}">${ic('star')}</button>`;
  function dayCard(f) {
    const e = C.latest(f.id), h = D.team(f.home), a = D.team(f.away), fin = f.status === 'finished', st = anaStatus(f), d = ko(f.ko).split(' • ');
    const top = `<div class="dc-top"><span class="dc-time">${d[1]}<small>${d[0]} • ${C.tzAbbr(f.ko)}</small></span><span class="dc-st ${st[1]}">${st[0]}</span></div>`;
    const teams = `<div class="dc-teams"><div class="dc-t">${crest(h.id, 'md')}<a href="#club-${h.id}">${h.name}</a>${favBtn(h.id)}</div><div class="dc-t">${crest(a.id, 'md')}<a href="#club-${a.id}">${a.name}</a>${favBtn(a.id)}</div></div>`;
    if (f.status === 'insufficient') return `<article class="si-panel daycard nodata">${top}<div class="dc-main">${teams}<div class="dc-pred"><div class="pb none"><small>Voorspelling</small><b>—</b><em>niet vastgelegd</em></div></div></div><p class="dc-why"><b>Onvoldoende data.</b> ${esc(f.gate)} ${info('coverage')}</p><div class="dc-foot">${dstat('partial', 'datadekking ' + pc(compl(f), 0))}<a class="si-btn si-btn--sm" href="#match-${f.id}">Bekijk datastatus ${ic('chevr')}</a></div></article>`;
    if (f.status === 'postponed') return `<article class="si-panel daycard nodata">${top}<div class="dc-main">${teams}<div class="dc-pred"><div class="pb none"><small>Gearchiveerd</small><b>${sc(e.top[0], e.top[1])}</b><em>${e.id} • telt niet mee</em></div></div></div><p class="dc-why"><b>Uitgesteld.</b> ${esc(f.postponed)} De eerder vastgelegde voorspelling is gearchiveerd en telt niet als fout of verlies.</p><div class="dc-foot">${dstat('sim', 'status gewijzigd ' + dshort(f.cutoff.replace(' ', 'T')))}<a class="si-btn si-btn--sm" href="#match-${f.id}">Details ${ic('chevr')}</a></div></article>`;
    return `<article class="si-panel daycard${fin ? ' fin' : ''}">${top}
      <div class="dc-main">${teams}<div class="dc-pred"><div class="pb"><small>${fin ? 'Voorspeld (vooraf)' : 'Voorspelling'}</small><b>${sc(e.top[0], e.top[1])}</b><em>${pc(e.topP)} kans</em></div>${fin ? `<div class="pb act"><small>Werkelijke uitslag</small><b>${sc(f.result[0], f.result[1])}</b><em>demo-uitslag</em></div>` : ''}</div></div>
      <div class="dc-x12">${probBar(e.probs, h.short, a.short)}<div class="x12l"><span><i class="h"></i>${h.short} ${pc(e.probs[0])}</span><span><i class="d"></i>Gelijk ${pc(e.probs[1])}</span><span><i class="a"></i>${a.short} ${pc(e.probs[2])}</span>${info('x12')}</div></div>
      <p class="dc-why">${oneLine(f, e)} ${info('topscore')}</p>
      ${adv() ? `<p class="note dc-adv">λ ${dc(e.lh)} / ${dc(e.la)} • xG ${dc(e.eh)}–${dc(e.ea)} • ${e.model} • ${e.id} • hash ${e.hash}</p>` : ''}
      <div class="dc-foot">${dstat('sim', 'laatste update ' + dshort(e.created))}<a class="si-btn si-btn--sm si-btn--primary" href="#match-${f.id}">Volledige analyse ${ic('chevr')}</a></div>
    </article>`;
  }
  const DAYS = [['yesterday', 'Gisteren'], ['today', 'Vandaag'], ['tomorrow', 'Morgen'], ['upcoming', 'Aankomend'], ['past', 'Afgelopen']];
  const SORTS = [['time', 'Aanvang'], ['comp', 'Competitie'], ['status', 'Status']];
  function dayList() {
    const H = S.home, T = D.DEMO_TODAY, ds = f => C.localDay(f.ko);
    let l = D.fixtures.filter(f => H.day === 'today' ? ds(f) === T : H.day === 'yesterday' ? ds(f) === addDays(T, -1) : H.day === 'tomorrow' ? ds(f) === addDays(T, 1) : H.day === 'upcoming' ? !isResult(f) && ds(f) >= T : isResult(f));
    if (H.comp !== 'all') l = l.filter(f => f.comp === H.comp);
    if (H.fav) l = l.filter(f => S.favs.includes(f.home) || S.favs.includes(f.away));
    return l.sort((x, y) => H.day === 'past' ? y.ko.localeCompare(x.ko) : x.ko.localeCompare(y.ko));
  }
  const STG = [['upcoming', 'Met voorspelling'], ['insufficient', 'Onvoldoende data'], ['finished', 'Afgerond'], ['postponed', 'Uitgesteld']];
  function groupBlock(fs) {
    const by = S.home.sort === 'status' ? STG.filter(g => fs.some(f => f.status === g[0])).map(g => [g[1], fs.filter(f => f.status === g[0]), 'status'])
      : (S.home.sort === 'comp' ? [...new Set(fs.map(f => f.comp))].sort() : [...new Set(fs.map(f => f.comp))]).map(c => [c, fs.filter(f => f.comp === c), 'comp']);
    return by.map(g => `<section class="compgroup" aria-label="${esc(g[0])}"><header class="cg-h">${g[2] === 'comp' ? `<span class="cg-logo" title="Competitielogo ontbreekt (licentie vereist)">${ic('trophy')}</span>` : ''}<h2>${esc(g[0])}</h2><span class="note">${g[1].length} ${g[1].length === 1 ? 'wedstrijd' : 'wedstrijden'}</span></header><div class="mlist">${g[1].map(dayCard).join('')}</div></section>`).join('');
  }
  function dayGroups(l) {
    const st = S.sys.state; if (st === 'loading' || st === 'error' || st === 'empty') return guard('');
    if (!l.length) { const lbl = DAYS.find(x => x[0] === S.home.day)[1].toLowerCase(); return `<div class="empty">${S.home.fav && !S.favs.length ? 'Je hebt nog geen favoriete teams. Kies hierboven een of meer clubs.' : `Geen wedstrijden gevonden voor ${lbl}${S.home.comp !== 'all' ? ' in ' + esc(S.home.comp) : ''}${S.home.fav ? ' met je favoriete teams' : ''}. SPORTIQ vult geen wedstrijden aan.`}<div class="row" style="justify-content:center;margin-top:10px"><button class="si-btn si-btn--sm" data-set="home.day" data-val="upcoming" data-full>Toon aankomende wedstrijden</button></div></div>`; }
    const up = l.filter(f => !isResult(f)), res = l.filter(isResult);
    if (up.length && res.length) return `<h2 class="dsec">Komende wedstrijden</h2>${groupBlock(up)}<h2 class="dsec">Uitslagen</h2>${groupBlock(res)}`;
    return groupBlock(l);
  }
  const favPicker = () => `<div class="favpick" role="group" aria-label="Favoriete teams kiezen">${D.teams.map(t => `<button type="button" class="${S.favs.includes(t.id) ? 'on' : ''}" data-act="fav" data-team="${t.id}" aria-pressed="${S.favs.includes(t.id)}">${crest(t.id)}<span>${t.short}</span></button>`).join('')}</div>`;
  V.overview = () => {
    const T = D.DEMO_TODAY, H = S.home, l = dayList(), tl = D.fixtures.filter(f => C.localDay(f.ko) === T), todayN = tl.length, nPred = tl.filter(hasPred).length, nGap = tl.filter(f => f.status === 'insufficient').length;
    const dl = new Date(Date.UTC(+T.slice(0, 4), +T.slice(5, 7) - 1, +T.slice(8, 10), 12)).toLocaleDateString('nl-NL', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return `<section class="si-cinematic-hero home-hero home-day"><div class="glow"></div><img class="si-art" src="assets/hero-football.webp" alt="" width="242" height="181"><div class="si-cinematic-copy"><span class="si-kicker">Football Intelligence</span><p class="hd-date">${dl}</p><h1>${todayN ? `Vandaag ${todayN} ${todayN === 1 ? 'wedstrijd' : 'wedstrijden'}` : 'Vandaag geen wedstrijden'}</h1><p class="hd-sum">${nPred} ${nPred === 1 ? 'analyse' : 'analyses'}${nGap ? ` • ${nGap} onvoldoende data` : ''} • tijden in ${esc(S.tz)}</p><p>Voorspelling, kansen en uitleg per wedstrijd. Demoprogramma met fictieve clubs.</p></div></section>`
      + `<div class="datastrip">${dstat('sim', 'demodataset • demodatum')}<span class="note" id="homecheck">gecontroleerd ${now().slice(11)} • geen nieuwe gegevens (demobron)</span>${info('dstat')}</div>`
      + stateBanner()
      + `<div class="seg chiprow" role="group" aria-label="Dag">${DAYS.map(o => `<button type="button" class="si-tab${H.day === o[0] ? ' on' : ''}" data-set="home.day" data-val="${o[0]}" data-full aria-pressed="${H.day === o[0]}">${o[1]}</button>`).join('')}</div>`
      + `<div class="home-f"><label class="selwrap">${ic('trophy')}<select class="si-field" id="i-home-comp" data-in="home.comp" data-full aria-label="Competitie">${[['all', 'Alle competities'], ...D.COMPS.map(c => [c, c])].map(o => `<option value="${o[0]}"${o[0] === H.comp ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>${ic('chevd', 'chev')}</label><label class="selwrap sortsel">${ic('bars')}<select class="si-field" id="i-home-sort" data-in="home.sort" data-full aria-label="Sorteren en groeperen">${SORTS.map(o => `<option value="${o[0]}"${o[0] === H.sort ? ' selected' : ''}>Sorteer: ${o[1]}</option>`).join('')}</select>${ic('chevd', 'chev')}</label><button type="button" class="si-tab fav-t" data-set="home.fav" data-val="${!H.fav}" data-full aria-pressed="${H.fav}">${ic('star')}Favorieten${S.favs.length ? ` (${S.favs.length})` : ''}</button></div>`
      + (H.fav ? favPicker() : '')
      + `<div id="daylist">${dayGroups(l)}</div>`
      + `${section('SPORTIQ in cijfers', 'research', 'Research Lab')}<div class="kpis">${kpi('Vergrendelde voorspellingen', S.journal.length, 'demo-journaal', '', 'target')}${kpi('Modelversies', D.registry.series.length, `champion ${esc(S.champion)}`, '', 'layers')}${kpi('Wedstrijden in database', '48.291', 'demo, synthetisch', '', 'database')}${kpi('Agents & services', '24', `${D.agents.filter(a => a.status !== 'planned' && a.status !== 'blocked').length} met rekenkern • ${D.agents.filter(a => a.status === 'planned').length} gepland • ${D.agents.filter(a => a.status === 'blocked').length} geblokkeerd`, '', 'play')}</div>`;
  };
  UPD.overview = () => {};

  /* ---------- 02 MATCHES ---------- */
  function upTable() {
    const l = filtered(); if (!l.length) return '<div class="empty">Geen wedstrijden voor deze filters.</div>';
    return `<div class="scroll"><table class="stack"><thead><tr><th>Aftrap</th><th>Competitie</th><th>Wedstrijd</th><th class="n">Topscore</th><th class="n">1 / X / 2</th><th class="n">xG</th><th class="n">Dekking</th><th>Line-up</th></tr></thead><tbody>${l.map(f => { const e = C.latest(f.id); return `<tr class="click" data-go="match-${f.id}"><td data-l="Aftrap">${ko(f.ko)}</td><td data-l="Competitie">${f.comp}</td><td data-l="Wedstrijd"><a href="#match-${f.id}">${fixName(f)}</a></td><td class="n" data-l="Topscore">${sc(e.top[0], e.top[1])} <span class="note">${pc(e.topP)}</span></td><td class="n" data-l="1 / X / 2">${pc(e.probs[0], 0)} / ${pc(e.probs[1], 0)} / ${pc(e.probs[2], 0)}</td><td class="n" data-l="xG">${dc(e.eh)} – ${dc(e.ea)}</td><td class="n" data-l="Dekking">${pc(compl(f), 0)}</td><td data-l="Line-up"><span class="dotst ${C.lu(f)[1]}">${C.lu(f)[0]}</span></td></tr>`; }).join('')}</tbody></table></div>`;
  }
  function finTable() {
    return `<div class="scroll"><table class="stack"><thead><tr><th>Datum</th><th>Wedstrijd</th><th class="n">Voorspeld</th><th class="n">Uitslag</th><th class="n">P(uitslag)</th><th class="n">Rang</th><th class="n">Log loss 1X2</th><th></th></tr></thead><tbody>${fxFin().map(f => { const e = C.latest(f.id), v = C.evalEntry(e); return `<tr><td data-l="Datum">${ko(f.ko)}</td><td data-l="Wedstrijd"><a href="#match-${f.id}">${fixName(f)}</a></td><td class="n" data-l="Voorspeld">${sc(e.top[0], e.top[1])}</td><td class="n" data-l="Uitslag"><b>${sc(v.o.gh, v.o.ga)}</b></td><td class="n" data-l="P(uitslag)">${pc(v.pAct)}</td><td class="n" data-l="Rang">#${v.rank}</td><td class="n" data-l="Log loss 1X2">${dc(v.ll, 3)}</td><td data-l=""><button class="si-btn si-btn--sm" data-act="audit" data-id="${e.id}">Audit</button></td></tr>`; }).join('')}</tbody></table></div>`;
  }
  V.matches = () => head('Wedstrijden', `Alle komende wedstrijden met modelvoorspellingen. ${fxUp().length} komend • ${fxFin().length} afgerond • synthetische fixtures.`)
    + stateBanner() + filterBar()
    + `<div class="mlist" id="mlist">${guard(mlist())}</div>`
    + `${section('Verder analyseren')}<nav class="hub-links" aria-label="Submenu wedstrijden"><a href="#lab"><span class="ibadge">${ic('target')}</span><b>Score Lab</b><small>Poisson & Dixon-Coles calculator</small>${ic('chevr', 'go')}</a><a href="#context"><span class="ibadge">${ic('clock')}</span><b>Context & Availability</b><small>Snapshots, blessures, line-ups</small>${ic('chevr', 'go')}</a><a href="#scanner"><span class="ibadge">${ic('history')}</span><b>Historical Scanner</b><small>Vergelijkbare wedstrijden (k-NN)</small>${ic('chevr', 'go')}</a></nav>`
    + `<details class="more"><summary>${ic('grid')} Tabelweergave met alle kolommen</summary><div class="mt">${card('Komende wedstrijden', 'Topscore, 1X2 en xG uit de laatste snapshot', `<div id="mtable">${guard(upTable())}</div>`)}</div></details>`
    + (() => { const np = D.fixtures.filter(f => f.status === 'insufficient' || f.status === 'postponed'); return np.length ? `${section('Zonder voorspelling', '', '')}<p class="note" style="margin:-4px 0 10px">Onvoldoende data of uitgesteld: SPORTIQ toont hier geen geforceerde voorspelling.</p><div class="mlist">${np.map(dayCard).join('')}</div>` : ''; })()
    + `${section('Afgerond', '', '')}<div class="mlist">${fxFin().slice(0, 3).map(finCard).join('')}</div>`
    + card('Afgeronde wedstrijden', 'Demo-uitslagen • de vooraf vastgelegde voorspelling blijft ongewijzigd', finTable());
  UPD.matches = () => { const m = $('#mlist'); if (m) m.innerHTML = guard(mlist()); const t = $('#mtable'); if (t) t.innerHTML = guard(upTable()); };
  ACT.audit = el => { S.fsel = el.dataset.id; location.hash = '#forensics'; };

  /* ---------- MATCH DETAIL ---------- */
  const SCEN = [['A', 'Verwachte opstelling A', 1, 1], ['B', 'Alternatief B: rotatie middenveld thuis', 0.94, 1.04], ['C', 'Sleutelspeler thuis afwezig', 0.86, 1.05], ['D', 'Sleutelspeler uit afwezig', 1.05, 0.88]];
  function teamMeters(f) {
    const h = D.team(f.home), a = D.team(f.away), ph = D.players.filter(p => p.team === f.home), pa = D.players.filter(p => p.team === f.away);
    const avail = l => 100 - l.filter(p => p.avail !== 'beschikbaar').length / l.length * 100;
    const k = knn(f, [1, 1, 1, 1, 1], 137, false);
    return [['Aanvalskracht (relatief)', Math.round(h.att / 1.4 * 100), Math.round(a.att / 1.4 * 100)], ['Selectiebeschikbaarheid', Math.round(avail(ph)), Math.round(avail(pa))], ['Taakcohesie-proxy', Math.round(avg(Object.values(h.coh))), Math.round(avg(Object.values(a.coh)))], ['Gem. rol-fit', Math.round(avg(ph.map(p => p.pct.rolfit))), Math.round(avg(pa.map(p => p.pct.rolfit)))], ['Historische gelijkenis', Math.round(avg(k.sim)), Math.round(avg(k.sim))]];
  }
  function compareModels(lh, la, cell) {
    const P = M.matrix(lh, la, 15), Dc = M.dixon(P, lh, la, S.lab.rho).M, E = M.blend(P, Dc, S.lab.w);
    const rows = [['Poisson', 'echt berekend', P], ['Dixon-Coles', `scenario • ρ ${dc(S.lab.rho)} handmatig`, Dc], ['Ensemble', `scenario • gewicht ${pc(S.lab.w, 0)} niet geleerd`, E]];
    return `<div class="scroll"><table><thead><tr><th>Model</th><th>Status</th>${cell ? `<th class="n">P(${sc(cell[0], cell[1])})</th>` : ''}<th class="n">1</th><th class="n">X</th><th class="n">2</th><th class="n">Top</th></tr></thead><tbody>${rows.map(r => { const s = M.summary(r[2]); return `<tr><td><b>${r[0]}</b>${info({ Poisson: 'poisson', 'Dixon-Coles': 'dixon', Ensemble: 'ensemble' }[r[0]])}</td><td class="note">${r[1]}</td>${cell ? `<td class="n">${pc(r[2][cell[0]][cell[1]], 2)}</td>` : ''}<td class="n">${pc(s.home)}</td><td class="n">${pc(s.draw)}</td><td class="n">${pc(s.away)}</td><td class="n">${sc(s.top[0].h, s.top[0].a)}</td></tr>`; }).join('')}</tbody></table></div><p class="note">Alleen Poisson draait echt in dit prototype. Dixon-Coles en Ensemble gebruiken handmatige parameters en zijn geen getrainde modellen.</p>`;
  }
  V._compareModels = compareModels;
  function squad(teamId) {
    return `<div class="scroll"><table class="stack"><thead><tr><th>Speler</th><th>Pos</th><th>Rol</th><th class="n">Min</th><th class="n">xG</th><th class="n">xA</th><th>Status</th></tr></thead><tbody>${D.players.filter(p => p.team === teamId).map(p => `<tr><td data-l="Speler"><a href="#player-${p.id}">${esc(p.name)}</a></td><td data-l="Pos">${p.pos}</td><td data-l="Rol">${p.role}</td><td class="n" data-l="Min">${p.minutes}</td><td class="n" data-l="xG">${dc(p.xg)}</td><td class="n" data-l="xA">${dc(p.xa)}</td><td data-l="Status">${availChip(p.avail)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  const availChip = a => `<span class="chip s-${a === 'beschikbaar' ? 'completed' : a === 'twijfel' ? 'blocked' : 'error'}">${a}</span>`;
  V._availChip = availChip;
  function formChart(t, n) {
    const l = t.log.slice(-n);
    return line({ labels: l.map(g => 'W' + g.n), series: [{ name: 'xG voor', color: 'var(--mint)', data: l.map(g => g.xf) }, { name: 'xG tegen', color: 'var(--blue)', data: l.map(g => g.xa), dash: true }], min: 0, max: 3, ticks: [0, 1, 2, 3], cls: 'sm', aria: `xG voor en tegen ${t.name}`, extra: i => `Uitslag ${sc(l[i].gf, l[i].ga)} • ${l[i].home ? 'thuis' : 'uit'}` });
  }
  V._formChart = formChart;
  const resStrip = t => `<div class="res" aria-label="Laatste 5 uitslagen">${t.log.slice(-5).map(g => { const r = g.gf > g.ga ? 'W' : g.gf === g.ga ? 'D' : 'L'; return `<span class="${r}" data-tip="${sc(g.gf, g.ga)} • xG ${dc(g.xf)}–${dc(g.xa)}">${r}</span>`; }).join('')}</div>`;
  V._resStrip = resStrip;

  function insights(f, e, h, a) {
    const pts = t => t.log.slice(-5).reduce((x, g) => x + g.pts, 0), miss = f.fields.filter(x => !x[1]).map(x => x[0]);
    const ph = pts(h), pa = pts(a);
    const rows = [['target', 'Verwachte goals (xG)', `${dc(e.eh)} – ${dc(e.ea)}`, ''], ['check', 'Vorm (laatste 5)', ph === pa ? `gelijk (${ph} pt)` : `${ph > pa ? h.short : a.short} beter (${ph}–${pa} pt)`, ph === pa ? '' : 'ok'], ['lock', 'Beschikbaarheid', f.lineup === 'BEVESTIGD' ? 'line-up bevestigd' : 'line-up nog niet bevestigd', f.lineup === 'BEVESTIGD' ? 'ok' : 'warn'], ['whistle', 'Trainerregime', f.coach, f.coach.startsWith('RECENT') ? 'warn' : ''], ['alert', 'Ontbrekende data', miss.length ? `${miss.length} velden onbekend` : 'geen', miss.length ? 'bad' : 'ok']];
    return card('Belangrijkste inzichten', 'Factoren uit de demodataset • onderzoekscontext, geen extra modelinput', rows.map(r => `<div class="insight">${ic(r[0])}<span>${r[1]}</span><b class="${r[3]}">${esc(r[2])}</b></div>`).join('') + (miss.length ? `<p class="note">Onbekend: ${miss.map(esc).join(', ')}. Niet als nul ingevuld.</p>` : ''));
  }
  /* Blueprint p.8/p.17: geen geforceerde voorspelling bij onvoldoende data; bij uitstel archiveren, nooit als verlies tellen. */
  function noPredView(f) {
    const h = D.team(f.home), a = D.team(f.away), e = C.latest(f.id), pp = f.status === 'postponed';
    const hero = `<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${fixName(f)}</h1><section class="si-cinematic-hero stad-hero">${VIS.stadium()}<div class="comp">${ic('trophy', 'ic-gold')}<div>${f.comp}<small>${ko(f.ko)} • ${pp ? 'uitgesteld' : 'onvoldoende data'}</small></div></div><div class="vs"><a href="#club-${h.id}">${crest(h.id, 1)}<span>${h.name}</span></a><span class="mid">VS</span><a href="#club-${a.id}">${crest(a.id, 1)}<span>${a.name}</span></a></div><p class="note" style="text-align:center;margin-top:8px">Synthetische fixture • illustratief stadion</p></section>`;
    const banner = pp ? `<div class="banner amb"><b>Uitgesteld</b><span>${esc(f.postponed)} De voorspelling ${e.id} is gearchiveerd: ze wordt niet geëvalueerd en telt niet als fout of verlies. Bij een nieuwe datum volgt een nieuwe voorspelling met nieuwe cutoff.</span></div>`
      : `<div class="banner amb"><b>Onvoldoende data</b><span>${esc(f.gate)} SPORTIQ toont in dat geval geen voorspelling in plaats van een gefabriceerde uitslag.</span></div>`;
    const gate = card('Data-quality gate', `Kritieke velden: ${D.CRITICAL.join(', ')} • dekking ${pc(compl(f), 0)}`, `<div class="fieldl">${f.fields.map(x => `<div class="fl"><span>${esc(x[0])}${D.CRITICAL.includes(x[0]) ? ' <small>kritiek</small>' : ''}</span>${x[1] ? dstat('sim', 'aanwezig (demo)') : dstat('missing')}</div>`).join('')}</div>`, { tag: false });
    const snaps = card('Snapshots', 'Tijdlijn van vastleggingen', `<div class="fieldl">${f.snaps.map(sn => `<div class="fl"><span><b>${sn.label}</b> ${sn.what}</span><span class="note">${sn.status === 'locked' ? `vastgelegd • ${sn.entry || e.id} • gearchiveerd` : sn.status === 'cancelled' ? 'vervallen (wedstrijd afgelast)' : 'geblokkeerd door quality gate'}</span></div>`).join('')}</div>`, { tag: false });
    const arch = pp ? card('Gearchiveerde voorspelling', `${e.id} • ${e.label} • ${e.created}`, `<div class="kv2">${kv([['Meest waarschijnlijke stand', `${sc(e.top[0], e.top[1])} (${pc(e.topP)})`], ['1 / X / 2', e.probs.map(x => pc(x)).join(' / ')], ['Model', e.model], ['Status', 'gearchiveerd • niet geëvalueerd']])}</div>`, { tag: 'ARCHIEF', tagc: 'amb' }) : '';
    return hero + banner + `<div class="g g2 mt">${gate}${snaps}</div>${arch ? `<div class="mt">${arch}</div>` : ''}`;
  }
  V.match = id => {
    const f = D.fixture(id); if (!f) return notFound('wedstrijd');
    if (f.status === 'insufficient' || f.status === 'postponed') return noPredView(f);
    if (S.lastMatch !== id) { S.matchTab = 'overview'; S.scen = 'A'; S.lastMatch = id; }
    const e = C.latest(f.id), v = f.status === 'finished' ? C.evalEntry(e) : null, h = D.team(f.home), a = D.team(f.away);
    const tabs = [['overview', 'Analyse'], ['matrix', 'Scorematrix'], ['players', 'Spelers'], ['coaches', 'Coaches'], ['form', 'Vorm'], ['cohesion', 'Cohesie'], ['style', 'Speelstijl'], ['similar', 'Vergelijkbaar'], ['context', 'Context & bronnen'], ['scen', 'Scenario’s'], ['audit', 'Audit']].filter(x => adv() || ['overview', 'players', 'coaches', 'form', 'context'].includes(x[0]));
    if (!tabs.some(x => x[0] === S.matchTab)) S.matchTab = 'overview';
    const top = `<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${fixName(f)}</h1><section class="si-cinematic-hero stad-hero">${VIS.stadium()}<div class="comp">${ic('trophy', 'ic-gold')}<div>${f.comp}<small>${ko(f.ko)} • ${f.status === 'finished' ? 'afgerond' : 'cutoff ' + f.cutoff.slice(11)}</small></div></div><div class="vs"><a href="#club-${h.id}">${crest(h.id, 1)}<span>${h.name}</span></a><span class="mid">VS</span><a href="#club-${a.id}">${crest(a.id, 1)}<span>${a.name}</span></a></div><p class="note" style="text-align:center;margin-top:8px">Synthetische fixture • illustratief stadion</p></section>`;
    const actions = `<div class="row"><button class="si-btn" data-act="tolab" data-fx="${f.id}">Open in Score Lab</button><button class="si-btn" data-act="toctx" data-fx="${f.id}">Context</button><button class="si-btn" data-act="toscan" data-fx="${f.id}">Historical Scanner</button>${v ? `<button class="si-btn si-btn--primary" data-act="audit" data-id="${e.id}">Post-match audit</button>` : ''}<span class="note adv-only">${e.id} • ${e.label} • ${e.model} • ${e.hash}</span></div>`;
    let body = '';
    const t = S.matchTab;
    if (t === 'overview') body = scoreFeature(e.top[0], e.top[1], e.topP, `Voorspelde eindstand ${info('topscore')}`, `${e.label} • ${e.id}${v ? ` • demo-uitslag ${sc(v.o.gh, v.o.ga)}` : ' • geen zekerheid'}`) + `<section class="si-panel card"><h2 style="font-size:17px">Wedstrijduitslag <span class="note" style="font-weight:500">(kansverdeling)</span> ${info('x12')}</h2>${outcomeBar(e.probs, h.short, a.short)}</section>` + explainPanel(f, e) + `<div class="adv-only">${insights(f, e, h, a)}</div>` + `<div class="row">${actions}</div>` + `<p class="simple-only note-cta">Technische details (λ, top-5 standen, profiel, scorematrix, scenario’s, audit) staan in Advanced mode. <button class="si-btn si-btn--sm" data-act="setmode" data-v="advanced">Toon Advanced</button></p><div class="g g2 adv-only">${card('Voorspelling (vergrendeld)', `λ thuis ${dc(e.lh)} • λ uit ${dc(e.la)} • expected goals ${dc(e.eh)} – ${dc(e.ea)}`, `<div class="top5">${M.summary(M.matrix(e.lh, e.la, 15)).top.slice(0, 5).map((x, i, l) => meter(sc(x.h, x.a), x.p / l[0].p * 100, pc(x.p))).join('')}</div><p class="note">Top 5 exacte standen. Ook de meest waarschijnlijke uitslag komt meestal niet uit.</p>`)}${card('Wedstrijdprofiel', 'Afgeleide demo-indicatoren • groen = thuis, goud = uit • geen modelinput', `<div class="meters">${teamMeters(f).map(r => pair(r[0], r[1], r[2], r[1] + ' / ' + r[2])).join('')}</div>`)}</div><div class="mt adv-only">${card('Modelvergelijking', 'Zelfde λ, drie methodes', compareModels(e.lh, e.la))}</div>`;
    if (t === 'matrix') { const Mx = M.matrix(e.lh, e.la, 15); let vis = 0; for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) vis += Mx[i][j]; body = card('Scorematrix', 'Percentages 0–5 doelpunten • hover voor details, klik voor modelvergelijking', matrixHtml(Mx, 5, null, { home: h.short, away: a.short, model: e.model, method: 'Poisson' }) + `<p class="note">Zichtbaar ${pc(vis, 2)} • restmassa buiten matrix ${pc(1 - vis, 2)} (telt mee in 1X2).</p>`); }
    if (t === 'players') body = `<div class="g g2">${card(h.name, 'Selectie (synthetisch)', squad(h.id))}${card(a.name, 'Selectie (synthetisch)', squad(a.id))}</div>`;
    if (t === 'coaches') body = `<div class="g g2">${[h, a].map(tm => { const m = D.manager(tm.mgr); return card(m.name, `${tm.name} • sinds ${m.start}`, kv([['Basisformatie', m.phases.base], ['In balbezit', m.phases.possession], ['Zonder bal', m.phases.defending], ['Bij achterstand', m.trailing], ['Rotatie', m.rotation + '%'], ['Regimewissel', m.recent ? 'RECENT' : 'GEEN', m.recent ? 'warn' : '']]) + `<a class="si-btn si-btn--sm" href="#manager-${m.id}">Trainerprofiel</a>`); }).join('')}</div>`;
    if (t === 'form') body = `<div class="g g2">${[h, a].map(tm => card(tm.name, 'Laatste 8 • fictieve xG en xGA', formChart(tm, 8) + resStrip(tm))).join('')}</div>`;
    if (t === 'cohesion') body = card(`Taakcohesie-proxy’s ${info('cohesion')}`, 'Groen = ' + h.short + ', goud = ' + a.short + ' • geen psychologische meting', `<div class="meters">${[['Line-up overlap', 'overlap'], ['Pass reciprocity', 'recip'], ['Samen gespeelde minuten', 'minutes'], ['Collectieve pressing', 'pressing'], ['Brondekking', 'coverage']].map(r => pair(r[0], h.coh[r[1]], a.coh[r[1]])).join('')}</div><p class="note">Sociale cohesie: onbekend. Geen automatische verhoging van scorekans.</p>`);
    if (t === 'style') body = `<div class="g g2">${card('Stijlvergelijking', `Fictieve 0–100 percentielen • groen ${h.short}, goud ${a.short}`, styleBars(h, a))}${card('Match-up signalen', 'Onderzoekssignalen, niet in het model', matchup(h, a))}</div>`;
    if (t === 'similar') { const k = knn(f, [1, 1, 1, 1, 1], 137, false); body = card('Historisch vergelijkbare wedstrijden', `Synthetische pool • ${nl(k.searched)} doorzocht / ${k.k} matches • effectieve n ${Math.round(k.ess)}`, `<div class="g g2"><div class="meters">${k.groups.map((g, i) => meter(g, k.sim[i])).join('')}</div>${vbars(k.dist.map((d, i) => ({ l: d[0], v: d[1], c: i > 2 ? 'm' : '' })))}</div><p class="note">Overeenkomstscore is geen kans op de voorspelde eindstand.</p><button class="si-btn si-btn--sm" data-act="toscan" data-fx="${f.id}">Open in Historical Scanner</button>`); }
    if (t === 'context') body = ctxBody(f);
    if (t === 'scen') {
      const base = M.predict(e.lh, e.la).s;
      body = card('Alternatieve scenario’s', 'Line-up-scenario’s met verschillende doelpuntparameters • multipliers zijn handmatige demo-parameters', seg('scen', SCEN.map(s => [s[0], s[0]]), S.scen, true) + `<div class="scroll mt"><table><thead><tr><th>Scenario</th><th class="n">λ thuis</th><th class="n">λ uit</th><th class="n">1</th><th class="n">X</th><th class="n">2</th><th class="n">Top</th><th class="n">Δ thuiswinst</th></tr></thead><tbody>${SCEN.map(s => { const lh = e.lh * s[2], la = e.la * s[3], p = M.predict(lh, la).s; return `<tr style="${s[0] === S.scen ? 'background:rgba(232,188,89,.08)' : ''}"><td><b>${s[0]}</b> ${s[1]}</td><td class="n">${dc(lh)}</td><td class="n">${dc(la)}</td><td class="n">${pc(p.home)}</td><td class="n">${pc(p.draw)}</td><td class="n">${pc(p.away)}</td><td class="n">${sc(p.top[0].h, p.top[0].a)}</td><td class="n">${(p.home - base.home >= 0 ? '+' : '') + dc((p.home - base.home) * 100, 1)} pp</td></tr>`; }).join('')}</tbody></table></div>` + (() => { const s = SCEN.find(x => x[0] === S.scen), p = M.predict(e.lh * s[2], e.la * s[3]); return `<div class="g g2 mt"><div>${matrixHtml(p.M, 5, null, { home: h.short, away: a.short, model: 'poisson-demo-v1', method: 'Poisson, scenario ' + s[0] })}</div>${box('Gevoeligheid', `Scenario ${s[0]} verschuift thuiswinst van ${pc(base.home)} naar ${pc(p.s.home)}. Scenario’s worden pas gecombineerd met onderbouwde gewichten; de vergrendelde voorspelling verandert niet.`)}</div>`; })());
    }
    if (t === 'audit') body = auditBody(f);
    return top + `<nav class="utabs" role="tablist" aria-label="Wedstrijdtabs">${tabs.map(x => `<button type="button" role="tab" class="${x[0] === t ? 'on' : ''}" aria-selected="${x[0] === t}" data-set="matchTab" data-val="${x[0]}" data-full>${x[1]}</button>`).join('')}${adv() ? '' : `<button type="button" class="tab-adv" data-act="setmode" data-v="advanced">+ 6 Advanced-tabs</button>`}</nav>` + body;
  };
  ACT.tolab = el => { const e = C.latest(el.dataset.fx); S.lab.fx = el.dataset.fx; S.lab.fxApplied = el.dataset.fx; S.lab.h = e.lh; S.lab.a = e.la; S.lab.sel = null; location.hash = '#lab'; };
  ACT.toctx = el => { S.ctx = el.dataset.fx; location.hash = '#context'; };
  ACT.toscan = el => { S.scan.fx = el.dataset.fx; location.hash = '#scanner'; };
  ACT.cell = el => {
    const c = [+el.dataset.h, +el.dataset.a];
    if (S.route === 'lab') { S.lab.sel = c; refresh(); return; }
    const f = D.fixture(S.param); const e = f ? C.latest(f.id) : null; if (!e) return;
    openSheet(`<h2>Modelvergelijking ${sc(c[0], c[1])}</h2><p class="note">${fixName(f)} • λ ${dc(e.lh)} / ${dc(e.la)}</p>${compareModels(e.lh, e.la, c)}`, 'Modelvergelijking');
  };

  function styleBars(a, b) {
    return `<div class="meters">${[['Balbezit', 'pos'], ['Progressie', 'prog'], ['Pressing intensiteit', 'press'], ['Directheid', 'direct'], ['Open-play kansen', 'openplay'], ['Counterdreiging', 'counter'], ['Standaardsituaties', 'setpiece']].map(r => pair(r[0], a.style[r[1]], b.style[r[1]])).join('')}</div><p class="note">Hoge directheid is geen slechter voetbal. Rangschik per stijl en match-up.</p>`;
  }
  function matchup(a, b) {
    const rows = [['Opbouw vs press', a.style.prog, b.style.press, `${a.short} opbouw (progressie) tegen ${b.short} druktempo`], ['Restverdediging vs counter', a.style.press, b.style.counter, `${a.short} counterpress tegen ${b.short} counterdreiging`], ['Hoge lijn vs diepte', a.style.press, b.style.direct, `${a.short} lijnhoogte-proxy tegen ${b.short} directheid`], ['Kanscreatie vs blok', a.style.openplay, b.style.pos, `${a.short} open spel tegen ${b.short} balcontrole`], ['Set-piece aanval vs verdediging', a.style.setpiece, b.style.setpiece, 'Vergelijk xG uit standaardsituaties']];
    return `<div class="scroll"><table class="stack"><thead><tr><th>Match-up</th><th class="n">Signaal</th><th>Toelichting</th><th>Status</th></tr></thead><tbody>${rows.map(r => { const d = r[1] - r[2]; return `<tr><td data-l="Match-up"><b>${r[0]}</b></td><td class="n ${d > 8 ? 'ok' : d < -8 ? 'bad' : ''}" data-l="Signaal">${d > 0 ? '+' : ''}${d}</td><td data-l="Toelichting" class="note">${r[3]}</td><td data-l="Status">${tag('onderzoek', 'gry')}</td></tr>`; }).join('')}</tbody></table></div><p class="note">Alleen geleerde en gevalideerde interacties mogen kansen beïnvloeden. Geen van deze signalen heeft een rolling backtest doorstaan.</p>`;
  }
  V._styleBars = styleBars; V._matchup = matchup;

  /* ---------- context helpers (ook gebruikt door Context-scherm) ---------- */
  function ctxBody(f) {
    const c = compl(f);
    return `<div class="g g2">${card('Context & availability', 'Fictieve bronstatus en snapshot', kv([['Bevestigde opstelling', f.lineup, f.lineup === 'PENDING' ? 'warn' : 'ok'], ['Rustdagen thuis / uit', f.rest.join(' / ')], ['Blessures bevestigd', f.inj.join(' / ')], ['Trainerwissel', f.coach, f.coach === 'GEEN' ? '' : 'warn'], ['Weersdata', 'NIET GELADEN', 'warn'], ['Tracking / fysiek', 'NIET BESCHIKBAAR', 'warn']]))}${card('Snapshot timeline', 'Iedere voorspelling krijgt een eigen versie', `<div class="flow">${f.snaps.map(s => `<div class="st"><b>${s.label} • ${s.what}</b><span>${s.status === 'locked' ? `LOCKED • λ ${dc(s.lh)} / ${dc(s.la)} • ${s.entry}` : 'PENDING • wacht op geverifieerde basiself'}</span></div>`).join('<div class="ar">↓</div>')}</div>${f.lineup === 'PENDING' ? `<button class="si-btn si-btn--primary" data-act="lineup" data-fx="${f.id}">Bevestig demo-line-up (T-60m)</button>` : ''}`)}</div><div class="g g2 mt">${card('Data completeness', `${pc(c, 0)} in deze demo • modelonzekerheid ≠ datakwaliteit`, `<div class="kv">${f.fields.map(x => `<span>${x[0]}</span><span class="${x[1] ? 'ok' : 'warn'}">${x[1] ? 'aanwezig' : 'ontbreekt'}</span>`).join('')}</div>`)}${card('Bronnen', 'Bron-ID en tijdstempel per feit', kv([['Uitslagen', 'demo-file • synthetic-seed-01'], ['Events', 'demo-events • selectief'], ['Blessures', 'demo-clubbericht • ' + f.cutoff], ['Line-up', C.lu(f)[0] + (f.lineup === 'BEVESTIGD' ? ' • demo-line-up T-60m' : ' • basiself nog niet gepubliceerd')]]) + `<p class="note">Officiële bronnen krijgen voorrang. Ontbrekende waarden worden nooit gelijkgesteld aan nul.</p>`)}</div>`;
  }
  V._ctxBody = ctxBody;
  ACT.lineup = el => {
    const f = D.fixture(el.dataset.fx), sn = f.snaps[2], prev = f.snaps[1], r = D.rnd;
    sn.lh = Math.round(prev.lh * (0.95 + r() * 0.1) * 100) / 100; sn.la = Math.round(prev.la * (0.95 + r() * 0.1) * 100) / 100; sn.status = 'locked';
    f.lineup = 'BEVESTIGD'; f.fields[3][1] = true;
    const e = C.lock(f.id, sn.lh, sn.la, 'T-60m', C.minus(f.ko, 1)); sn.entry = e.id;
    S.audit.unshift({ at: now(), what: `Line-up ${f.id} bevestigd (demo); nieuwe versie ${e.id}`, who: 'Injury & Availability' });
    toast(`Nieuwe versie ${e.id} vastgelegd. T-24h en T-6h blijven bewaard.`); render(true);
  };
  function auditBody(f) {
    const es = S.journal.filter(e => e.fx === f.id), last = es[es.length - 1];
    const contract = { prediction_id: last.id, fixture_id: f.id, as_of: last.created.replace(' ', 'T') + 'Z', model_version: last.model, dataset_hash: last.dataset, lambda_home: last.lh, lambda_away: last.la, probability_vector: last.probs.map(x => +x.toFixed(4)), score_distribution: '[… 256 cellen]', source_ids: ['demo'], quality_status: 'synthetic', locked: true, external_consensus: null };
    return `<div class="g g2">${card('Versies', 'Alle snapshots blijven bewaard', `<div class="scroll"><table><thead><tr><th>ID</th><th>Snapshot</th><th>Created</th><th class="n">Top</th><th>Hash</th></tr></thead><tbody>${es.map(e => `<tr><td>${e.id}</td><td>${e.label}</td><td>${e.created}</td><td class="n">${sc(e.top[0], e.top[1])}</td><td class="note">${e.hash}</td></tr>`).join('')}</tbody></table></div><button class="si-btn si-btn--sm" data-act="tryedit" data-id="${last.id}">Probeer ${last.id} te wijzigen</button>`)}${card('Prediction lock', 'Data contract • illustratieve recordvorm', `<pre class="code">${esc(JSON.stringify(contract, null, 2))}</pre>`)}</div>`;
  }
  ACT.tryedit = el => { const e = C.entry(el.dataset.id); try { e.lh = 9.99; toast('Onverwacht: wijziging toegestaan'); } catch (err) { toast(`Geweigerd: ${e.id} is immutable. Maak een nieuwe snapshot-versie.`); S.audit.unshift({ at: now(), what: `Wijzigpoging op ${e.id} geweigerd`, who: 'Prediction lock' }); } };

  /* ---------- HISTORICAL SCANNER (k-NN, echt berekend op synthetische pool) ---------- */
  const GROUPS = [['Teamsterkte', [0, 2]], ['Tactiek', [3]], ['Spelersvorm', [6, 7]], ['Thuis/uit', [1, 4]], ['Trainerstactiek', [5]]];
  let stats = null;
  function poolStats() {
    if (stats) return stats; const n = D.pool.length, d = D.pool[0].f.length, mu = Array(d).fill(0), sd = Array(d).fill(0);
    D.pool.forEach(r => r.f.forEach((v, i) => { mu[i] += v / n; }));
    D.pool.forEach(r => r.f.forEach((v, i) => { sd[i] += (v - mu[i]) ** 2 / n; }));
    stats = { mu, sd: sd.map(Math.sqrt) }; return stats;
  }
  function target(f) {
    const h = D.team(f.home), a = D.team(f.away), mh = D.manager(h.mgr);
    const l5 = t => avg(t.log.slice(-5).map(g => g.xf - g.xa)), p5 = t => t.log.slice(-5).reduce((s, g) => s + g.pts, 0);
    const sd = Math.sqrt(['pos', 'prog', 'press', 'direct', 'openplay', 'counter'].reduce((s, k) => s + (h.style[k] - a.style[k]) ** 2, 0)) / 100;
    const months = Math.max(1, Math.round((new Date(f.ko) - new Date(mh.start)) / 2.63e9));
    return [Math.max(-1, Math.min(1, (h.elo - a.elo) / 400)), 1, Math.max(-1.6, Math.min(1.6, l5(h) - l5(a))), Math.min(1, sd), f.rest[0] - f.rest[1], Math.min(60, months), h.coh.overlap / 100, (p5(h) - p5(a)) / 15];
  }
  function knn(f, w, k, regime) {
    const st = poolStats(), t = target(f), z = (v, i) => (v - st.mu[i]) / (st.sd[i] || 1);
    const tz = t.map(z);
    const cand = regime ? D.pool.filter(r => r.f[5] >= 3) : D.pool;
    const scored = cand.map(r => { let d = 0; const gd = GROUPS.map((g, gi) => { let s = 0; g[1].forEach(i => { s += (z(r.f[i], i) - tz[i]) ** 2; }); d += w[gi] * s; return s; }); return { r, d: Math.sqrt(d), gd }; });
    scored.sort((x, y) => x.d - y.d);
    const nb = scored.slice(0, k), ws = nb.map(x => 1 / (0.25 + x.d)), sw = ws.reduce((a, b) => a + b, 0), ess = sw * sw / ws.reduce((a, b) => a + b * b, 0);
    const sim = GROUPS.map((g, gi) => Math.max(0, Math.min(100, 100 * (1 - avg(nb.map(x => Math.sqrt(x.gd[gi] / g[1].length))) / 3))));
    const cnt = {}; nb.forEach(x => { const key = sc(x.r.gh, x.r.ga); cnt[key] = (cnt[key] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5), other = nb.length - top.reduce((s, x) => s + x[1], 0);
    const base = {}; D.pool.forEach(r => { const key = sc(r.gh, r.ga); base[key] = (base[key] || 0) + 1; });
    let wh = 0, wd = 0, wa = 0; nb.forEach((x, i) => { if (x.r.gh > x.r.ga) wh += ws[i]; else if (x.r.gh === x.r.ga) wd += ws[i]; else wa += ws[i]; });
    let bh = 0, bd = 0; D.pool.forEach(r => { if (r.gh > r.ga) bh++; else if (r.gh === r.ga) bd++; });
    return { searched: cand.length, k: nb.length, ess, sim, groups: GROUPS.map(g => g[0]), dist: [...top, ['Overig', other]], base: top.map(x => [x[0], base[x[0]] / D.pool.length * nb.length]), nb, w1x2: [wh / sw, wd / sw, wa / sw], b1x2: [bh / D.pool.length, bd / D.pool.length, 1 - (bh + bd) / D.pool.length] };
  }
  V._knn = knn;
  function scanOut() {
    const f = D.fixture(S.scan.fx), k = knn(f, S.scan.w, S.scan.k, S.scan.regime);
    return `<div class="kpis">${kpi('Doorzocht', nl(k.searched), 'synthetische fixtures')}${kpi('Vergelijkbaar (k)', k.k, 'dichtstbijzijnde buren')}${kpi(`Effectieve steekproef ${info('kish')}`, Math.round(k.ess), 'Kish n na afstandsweging')}${kpi(`Gem. afstand ${info('similarity')}`, dc(avg(k.nb.map(x => x.d))), 'gewogen Euclidisch (z-scores)')}</div>
    <div class="g g2 mt">${card('Overeenkomst per dimensie', 'Pre-match features, geschaald binnen de pool', `<div class="meters">${k.groups.map((g, i) => meter(g, k.sim[i])).join('')}</div>`)}${card('Historische resultaatverdeling', `Fictief • ${k.k} matches, niet ${k.k} onafhankelijke bewijzen • geel = base-rate controle`, vbars(k.dist.map((d, i) => ({ l: d[0], v: d[1], c: i >= 3 ? 'm' : '', tip: `${d[0]}: ${d[1]} van ${k.k}` }))) + `<div class="legend"><span>Base-rate (zelfde k, hele pool): ${k.base.map(b => `${b[0]} ${dc(b[1], 1)}`).join(' • ')}</span></div>`)}</div>
    <div class="g g2 mt">${card('Gewogen uitkomst vs base-rate', 'Overeenkomstscore is geen kans op de voorspelde eindstand', `<div class="meters">${['Thuis', 'Gelijk', 'Uit'].map((l, i) => pair(l + ' • buren vs pool', Math.round(k.w1x2[i] * 100), Math.round(k.b1x2[i] * 100), pc(k.w1x2[i], 0) + ' / ' + pc(k.b1x2[i], 0))).join('')}</div>`)}${card('Dichtstbijzijnde 8', 'Afstand, seizoen, score', `<div class="scroll"><table><thead><tr><th>ID</th><th>Seizoen</th><th class="n">Afstand</th><th class="n">Score</th></tr></thead><tbody>${k.nb.slice(0, 8).map(x => `<tr><td>${x.r.id}</td><td>${x.r.season}</td><td class="n">${dc(x.d, 3)}</td><td class="n">${sc(x.r.gh, x.r.ga)}</td></tr>`).join('')}</tbody></table></div>`)}</div>`;
  }
  V.scanner = () => head('Historical Scanner', 'Niet alleen head-to-head: k-nearest neighbors met gewogen afstand over alle beschikbare (synthetische) fixtures, uitsluitend met pre-match features.')
    + `<div class="g g12 scan-g">${card('Zoekinstellingen', 'Feature vector • gewichten per dimensie', sel('scan.fx', 'Wedstrijd', C.fxOpts(fxUp()), S.scan.fx) + GROUPS.map((g, i) => rng('scan.w.' + i, 'Gewicht ' + g[0].toLowerCase(), 0, 3, 0.1, S.scan.w[i], 'x')).join('') + rng('scan.k', 'Aantal buren k', 20, 400, 1, S.scan.k, 'd0') + `<label class="chk"><input type="checkbox" id="i-scan-regime" data-in="scan.regime"${S.scan.regime ? ' checked' : ''}> Sluit periodes &lt; 3 maanden na trainerswissel uit</label><p class="note">Transfers en nieuwe trainers verminderen vergelijkbaarheid. Test per regime en vergelijk met de base-rate controle.</p>`)}<div id="scanout">${scanOut()}</div></div>`;
  UPD.scanner = () => { $('#scanout').innerHTML = scanOut(); };

  /* ---------- EXACT SCORE LAB ---------- */
  function labMatrix() {
    const L = S.lab, P = M.matrix(L.h, L.a, 15);
    if (L.model === 'poisson') return { Mx: P, model: 'poisson-demo-v1', method: 'Poisson: P(H=h)·P(A=a)', warn: '' };
    const d = M.dixon(P, L.h, L.a, L.rho), warn = d.clipped ? 'ρ buiten geldig bereik voor deze λ: negatieve cellen afgekapt en hernormaliseerd.' : '';
    if (L.model === 'dc') return { Mx: d.M, model: 'dixon-coles-scenario', method: `Dixon-Coles τ, ρ ${dc(L.rho)} (handmatig)`, warn };
    return { Mx: M.blend(P, d.M, L.w), model: 'ensemble-scenario', method: `Ensemble ${pc(L.w, 0)} Poisson / ${pc(1 - L.w, 0)} DC (niet geleerd)`, warn };
  }
  function labOut() {
    const L = S.lab, r = labMatrix(), s = M.summary(r.Mx), n = L.n, f = L.fx ? D.fixture(L.fx) : null;
    const hn = f ? D.team(f.home).short : 'Team A', an = f ? D.team(f.away).short : 'Team B';
    let vis = 0; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) vis += r.Mx[i][j];
    const beyond = 1 - s.total, check = Math.abs(1 - (vis + (1 - vis))) < 1e-9 && Math.abs(beyond) < 1e-6;
    const t = s.top[0];
    return `<div class="g">${card(`Exact Score Lab ${info('poisson')}`, `Berekende kansen • ${r.method}`, `${scoreFeature(t.h, t.a, t.p, 'Meest waarschijnlijke stand', `${f ? tn(f.home) + ' – ' + tn(f.away) : 'Team A – Team B'} • ${r.model} • herberekend in de browser`)}${r.warn ? `<div class="banner amb" style="margin:0"><b>Let op</b><span>${r.warn}</span></div>` : ''}<div class="g g2" style="align-items:start"><div>${matrixHtml(r.Mx, n, L.sel, { home: hn, away: an, model: r.model, method: r.method })}</div><div class="g"><div class="top5">${s.top.slice(0, 5).map(x => meter(sc(x.h, x.a), x.p / t.p * 100, pc(x.p))).join('')}</div><div class="x12"><div><span>Thuis</span><b>${pc(s.home)}</b></div><div><span>Gelijk</span><b>${pc(s.draw)}</b></div><div><span>Uit</span><b>${pc(s.away)}</b></div></div></div></div><p class="note">Matrix toont percentages voor 0–${n} goals; resterende kansmassa (${pc(1 - vis, 2)}) blijft in 1X2. Een meest waarschijnlijke score met circa ${pc(t.p, 0)} kans is geen zekere voorspelling.</p>`, { tag: L.model === 'poisson' ? 'ECHT BEREKEND' : 'SCENARIO', tagc: L.model === 'poisson' ? '' : 'amb' })}
    <div class="g g2">${card('Numerieke controles', 'Acceptatietest uit de blueprint', kv([['Som zichtbare cellen (0–' + n + ')', pc(vis, 3)], ['Restmassa buiten matrix (tail bucket)', pc(1 - vis, 3)], ['Som incl. tail', pc(vis + (1 - vis), 6)], ['Massa > 15 goals (afgekapt)', beyond.toExponential(1)], ['E[thuisgoals] = Σh·P', dc(s.eh, 3) + ' (λ ' + dc(L.h) + ')'], ['E[uitgoals] = Σa·P', dc(s.ea, 3) + ' (λ ' + dc(L.a) + ')'], ['Status', check ? 'PASS' : 'CONTROLEER', check ? 'ok' : 'bad']]))}${card(L.sel ? `Modelvergelijking ${sc(L.sel[0], L.sel[1])}` : 'Modelvergelijking', L.sel ? 'Geselecteerde score in drie methodes' : 'Klik een cel in de matrix om een score te vergelijken', compareModels(L.h, L.a, L.sel))}</div></div>`;
  }
  V.lab = () => {
    const L = S.lab;
    if (L.fx && L.fxApplied !== L.fx) { const e = C.latest(L.fx); L.h = e.lh; L.a = e.la; L.fxApplied = L.fx; L.sel = null; }
    if (!L.fx) L.fxApplied = '';
    return head('Exact Score Lab', 'Joint distribution over alle thuis- en uitdoelpunten, live herberekend in de browser zonder externe API. Dixon-Coles en Ensemble zijn gemarkeerde scenario’s, geen getrainde modellen.', '<button class="si-btn" data-act="labreset">Reset 1,60 / 1,10</button><button class="si-btn si-btn--primary" data-act="lablock">Lock voorbeeldsnapshot</button>')
      + `<div class="g g12 scan-g"><div class="g" style="align-content:start">${card(`Input controls ${info('lambda')}`, 'λ = verwachte doelpunten • 0,2–4,0, stap 0,1', sel('lab.fx', 'Fixture (laadt λ uit laatste snapshot)', [['', 'Vrij scenario (Team A – Team B)'], ...C.fxOpts()], L.fx, true) + rng('lab.h', 'Thuis λ', 0.2, 4, 0.1, L.h) + rng('lab.a', 'Uit λ', 0.2, 4, 0.1, L.a) + `<div class="fld">Model${seg('lab.model', [['poisson', 'Poisson'], ['dc', 'Dixon-Coles'], ['ens', 'Ensemble']], L.model, true)}</div>` + (L.model !== 'poisson' ? rng('lab.rho', 'ρ Dixon-Coles (handmatig, niet geschat)', -0.2, 0.1, 0.01, L.rho) : '') + (L.model === 'ens' ? rng('lab.w', 'Gewicht Poisson in ensemble (demo)', 0, 1, 0.05, L.w, 'pct') : '') + `<div class="fld">Matrixbereik${seg('lab.n', [[5, '0–5'], [7, '0–7']], L.n)}</div>`, { tag: 'LIVE' })}${card('Formules', 'Wat er echt gerekend wordt', `<pre class="code"><span class="k">Poisson</span>
P(H=h, A=a) = e^-λH λH^h / h! × e^-λA λA^a / a!

<span class="k">Dixon-Coles (scenario)</span>
τ(0,0) = 1 − λHλAρ   τ(0,1) = 1 + λHρ
τ(1,0) = 1 + λAρ      τ(1,1) = 1 − ρ

<span class="k">1X2</span>  thuis = Σ P(h&gt;a), gelijk = Σ P(h=a)
matrix intern 0–15 goals per team</pre><p class="note">Dixon-Coles corrigeert de afhankelijkheid bij lage scores [4]. In productie wordt ρ per competitie geschat en gevalideerd; hier is hij handmatig.</p>`, { tag: false })}</div><div id="labout">${labOut()}</div></div>`;
  };
  UPD.lab = () => { $('#labout').innerHTML = labOut(); };
  ACT.labreset = () => { Object.assign(S.lab, { h: 1.6, a: 1.1, fx: '', fxApplied: '', sel: null, model: 'poisson', rho: -0.08, w: 0.5 }); render(true); };
  ACT.lablock = () => {
    const L = S.lab, f = L.fx ? D.fixture(L.fx) : null;
    if (f && f.status === 'finished') { toast('Geweigerd: deze fixture is al gespeeld. Een lock na aftrap zou lekkage zijn.'); return; }
    const e = C.lock(L.fx || 'lab-scenario', L.h, L.a, 'Lab-snapshot', now(), 'poisson-demo-v1');
    toast(`${e.id} vergrendeld (Poisson, λ ${dc(L.h)} / ${dc(L.a)}). Zie Prediction Journal.${L.model !== 'poisson' ? ' Scenario-modellen worden niet vergrendeld.' : ''}`);
  };

  /* ---------- PREDICTION JOURNAL ---------- */
  V.journal = () => {
    const ev = S.journal.map(e => [e, C.evalEntry(e)]).filter(x => x[1]), se = C.synthEval;
    const m = k => avg(ev.map(x => x[1][k]));
    const rate = k => ev.length ? ev.filter(x => x[1][k]).length / ev.length : 0;
    const form = S.entryForm ? C.entry(S.entryForm) : null;
    return head('Prediction Journal', 'Iedere voorspelling wordt vóór externe informatie en vóór aftrap vastgelegd. Records zijn immutable; nieuwe informatie levert een nieuwe versie op.', '<a class="si-btn" href="#forensics">Forensics</a>')
      + (() => { const L = S.journal[S.journal.length - 1], lf = L && D.fixture(L.fx); return L ? ph('Laatst vergrendeld • immutable', `${sc(L.top[0], L.top[1])} <small>${lf ? esc(fixName(lf)) : 'Lab-scenario'}</small>`, `${L.id} • ${L.label} • ${L.created} • ${L.hash}`, `<span class="lockmark">${ic('lock')}</span>`, 'ph-lock') : ''; })()
      + `<div class="kpis">${kpi('Vergrendeld', S.journal.length, 'records in deze sessie')}${kpi('Afgerond', ev.length, 'met demo-uitslag')}${kpi(`Gem. log loss 1X2 ${info('logloss')}`, ev.length ? dc(m('ll'), 3) : '—', 'lager is beter')}${kpi(`Gem. Brier ${info('brier')}`, ev.length ? dc(m('brier'), 3) : '—', '1X2, 0–2')}${kpi('Top-1 / top-5', ev.length ? pc(rate('top1'), 0) + ' / ' + pc(rate('top5'), 0) : '—', `n=${ev.length}: te klein voor conclusies`, 'amb')}</div>`
      + (form ? `<div class="mt">${card('Demo-uitslag registreren voor ' + form.id, fixLabel(form) + ' • de voorspelling zelf wordt niet aangepast', `<div class="inline-form"><label class="fld">Thuis<input class="in" type="number" id="r-h" min="0" max="15" value="1"></label><label class="fld">Uit<input class="in" type="number" id="r-a" min="0" max="15" value="1"></label><button class="si-btn si-btn--primary" data-act="regres" data-id="${form.id}">Registreer</button><button class="si-btn" data-act="sampleres" data-id="${form.id}">Trek uit vergrendelde verdeling</button><button class="si-btn" data-act="cancelform">Annuleer</button></div><p class="note">Dit is een fictieve uitslag om de auditflow te testen; er is geen live resultatenfeed.</p>`, { tag: 'DEMO' })}</div>` : '')
      + `<div class="mt">${card('Journal', 'Hash = FNV-1a over fixture, λ, kansvector en tijdstip (demo, niet cryptografisch)', `<div class="scroll"><table class="stack"><thead><tr><th>ID</th><th>Fixture</th><th>Snapshot</th><th>Created</th><th>Hash</th><th class="n">Top</th><th class="n">1 / X / 2</th><th>Status</th><th></th></tr></thead><tbody>${S.journal.slice().reverse().map(e => { const v = C.evalEntry(e), f = D.fixture(e.fx), isLast = C.latest(e.fx) === e; return `<tr><td data-l="ID"><b>${e.id}</b></td><td data-l="Fixture">${fixLabel(e)}</td><td data-l="Snapshot">${e.label}</td><td data-l="Created">${e.created}</td><td data-l="Hash" class="note">${e.hash}</td><td class="n" data-l="Top">${sc(e.top[0], e.top[1])} <span class="note">${pc(e.topP)}</span></td><td class="n" data-l="1 / X / 2">${pc(e.probs[0], 0)} / ${pc(e.probs[1], 0)} / ${pc(e.probs[2], 0)}</td><td data-l="Status">${v ? `<span class="chip s-completed">uitslag ${sc(v.o.gh, v.o.ga)}</span>` : f && f.status === 'postponed' ? '<span class="chip s-blocked">gearchiveerd • uitgesteld</span>' : '<span class="chip s-queued">locked</span>'}</td><td data-l="">${v ? `<button class="si-btn si-btn--sm" data-act="audit" data-id="${e.id}">Audit</button>` : isLast && (!f || f.status === 'upcoming') ? `<button class="si-btn si-btn--sm" data-act="entryform" data-id="${e.id}">Demo-uitslag</button>` : '<span class="note">vervangen door nieuwere versie</span>'}</td></tr>`; }).join('')}</tbody></table></div>`)}</div>`
      + `<div class="g g2 mt">${card(`Synthetisch kalibratiejournaal ${info('calibration')}`, `n=${se.n} • uitkomsten zijn getrokken uit de modelkansen zelf`, `<div class="kpis">${kpi(`Log loss model ${info('logloss')}`, dc(se.ll, 3), '1X2')}${kpi(`Base-rate ${info('baseline')}`, dc(se.llBase, 3), 'vaste 1X2-frequenties')}${kpi('Uniform', dc(se.llUni, 3), '1/3 per uitkomst')}</div>` + C.box('Waarom dit geen bewijs is', 'Omdat de uitkomsten uit hetzelfde Poisson-model zijn gesampled, is het model hier per constructie goed gekalibreerd. Dit test alleen de rekenpijplijn; echte validatie vraagt gelicentieerde historische data en een untouched testset.'))}${card('Reliability diagram', 'Voorspelde vs waargenomen frequentie per kansbin (synthetisch)', C.reliability(se.bins) + '<p class="note">Stippellijn = perfecte kalibratie. Puntgrootte = aantal voorspellingen in de bin.</p>')}</div>`;
  };
  const fixLabel = e => { const f = D.fixture(e.fx); return f ? `<a href="#match-${f.id}">${fixName(f)}</a>` : 'Vrij lab-scenario'; };
  ACT.entryform = el => { S.entryForm = el.dataset.id; render(true); window.scrollTo(0, 0); };
  ACT.cancelform = () => { S.entryForm = null; render(true); };
  function registerOutcome(id, gh, ga) {
    S.outcomes[id] = { gh, ga, at: now(), src: 'handmatige demo-uitslag' }; S.entryForm = null;
    S.audit.unshift({ at: now(), what: `Demo-uitslag ${sc(gh, ga)} geregistreerd voor ${id}; audit gestart`, who: 'Post-Match Forensic' });
    S.fsel = id; toast(`Uitslag ${sc(gh, ga)} geregistreerd. Audit geopend; de voorspelling bleef ongewijzigd.`); location.hash = '#forensics';
  }
  ACT.regres = el => { const gh = Math.max(0, Math.min(15, parseInt($('#r-h').value, 10) || 0)), ga = Math.max(0, Math.min(15, parseInt($('#r-a').value, 10) || 0)); registerOutcome(el.dataset.id, gh, ga); };
  ACT.sampleres = el => { const e = C.entry(el.dataset.id), Mx = M.matrix(e.lh, e.la, 15); let u = D.rnd(), acc = 0; for (let i = 0; i <= 15; i++) for (let j = 0; j <= 15; j++) { acc += Mx[i][j]; if (u <= acc) { registerOutcome(e.id, i, j); return; } } registerOutcome(e.id, 0, 0); };

  /* ---------- PLAYER EXPLORER ---------- */
  const per90 = (x, p) => p.minutes ? x / p.minutes * 90 : 0;
  function ptable() {
    const F = S.pf, q = F.q.trim().toLowerCase();
    let l = D.players.filter(p => (F.team === 'all' || p.team === F.team) && (F.pos === 'all' || p.pos === F.pos) && (!q || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q)));
    const key = { minutes: p => p.minutes, xg: p => p.xg, xa: p => p.xa, sot: p => per90(p.sot, p), name: p => p.name, goals: p => p.goals };
    l.sort((a, b) => { const x = key[F.sort](a), y = key[F.sort](b); return (x > y ? 1 : x < y ? -1 : 0) * F.dir; });
    const th = (k, t, n) => `<th class="${n ? 'n' : ''}"><button data-act="psort" data-k="${k}">${t}${F.sort === k ? (F.dir < 0 ? ' ↓' : ' ↑') : ''}</button></th>`;
    if (!l.length) return '<div class="empty">Geen spelers voor deze filters.</div>';
    return `<p class="note">${l.length} spelers</p><div class="scroll"><table class="stack"><thead><tr>${th('name', 'Speler')}<th>Club</th><th>Pos</th><th>Rol</th>${th('minutes', 'Min', 1)}${th('goals', 'G', 1)}${th('xg', 'xG', 1)}${th('xa', 'xA', 1)}${th('sot', 'SoT/90', 1)}<th>Status</th></tr></thead><tbody>${l.map(p => `<tr class="click" data-go="player-${p.id}"><td data-l="Speler"><a href="#player-${p.id}">${esc(p.name)}</a></td><td data-l="Club">${D.team(p.team).short}</td><td data-l="Pos">${p.pos}</td><td data-l="Rol">${p.role}</td><td class="n" data-l="Min">${p.minutes}</td><td class="n" data-l="G">${p.goals}</td><td class="n" data-l="xG">${dc(p.xg)}</td><td class="n" data-l="xA">${dc(p.xa)}</td><td class="n" data-l="SoT/90">${dc(per90(p.sot, p))}</td><td data-l="Status">${availChip(p.avail)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  const prow = p => { const t = D.team(p.team); return `<a class="si-list-row" href="#player-${p.id}"><span class="avatar" title="Illustratie, geen foto">${VIS.portrait(p.team, 'player', 'a' + p.id)}</span><div class="si-grow"><b style="display:block">${esc(p.name)}</b><span class="note" style="display:flex;align-items:center;gap:6px">${crest(t.id)}${t.name} • ${p.pos} • ${p.role}</span></div><div class="si-right"><b style="color:var(--gold-hi)">${S.pf.sort === 'xa' ? dc(p.xa) : S.pf.sort === 'sot' ? dc(per90(p.sot, p)) : S.pf.sort === 'goals' ? p.goals : S.pf.sort === 'name' ? dc(p.xg) : S.pf.sort === 'minutes' ? nl(p.minutes) : dc(p.xg)}</b><span class="note" style="display:block">${{ xa: 'xA', sot: 'SoT/90', goals: 'goals', minutes: 'min', xg: 'xG', name: 'xG' }[S.pf.sort]}</span></div></a>`; };
  function plist() {
    const F = S.pf, q = F.q.trim().toLowerCase();
    let l = D.players.filter(p => (F.team === 'all' || p.team === F.team) && (F.pos === 'all' || p.pos === F.pos) && (!q || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q)));
    const key = { minutes: p => p.minutes, xg: p => p.xg, xa: p => p.xa, sot: p => per90(p.sot, p), name: p => p.name, goals: p => p.goals };
    l.sort((a, b) => { const x = key[F.sort](a), y = key[F.sort](b); return (x > y ? 1 : x < y ? -1 : 0) * F.dir; });
    return l.length ? `<div class="si-list">${l.slice(0, S.pAll ? 72 : 12).map(prow).join('')}</div>${l.length > 12 && !S.pAll ? `<button class="si-btn si-btn--ghost si-btn--block" data-act="pall">Toon alle ${l.length} spelers</button>` : ''}` : '<div class="empty">Geen spelers voor deze filters.</div>';
  }
  ACT.pall = () => { S.pAll = true; refresh(); };
  V.players = () => { const fp = D.players.find(p => p.featured), ft = D.team(fp.team); return head('Spelers', 'Spelersprofielen, statistieken en vorm. 72 fictieve spelers in 12 fictieve clubs.')
    + `<nav class="subnav" aria-label="Gerelateerde schermen"><a class="si-tab" href="#clubs">${ic('shield')}Clubs</a><a class="si-tab" href="#managers">${ic('whistle')}Trainers</a><a class="si-tab" href="#rolefit">${ic('swap')}Role fit</a><a class="si-tab" href="#tactics">${ic('pitch')}Tactiek</a><a class="si-tab" href="#cohesion">${ic('network')}Cohesie</a><a class="si-tab" href="#form">${ic('trend')}Vorm</a><a class="si-tab" href="#style">${ic('radar')}Speelstijl</a></nav>`
    + `<div class="g" style="gap:10px"><label class="searchwrap">${ic('search')}<input class="si-field" type="search" id="i-pf-q" data-in="pf.q" value="${esc(S.pf.q)}" placeholder="Zoek speler of rol, bijv. finisher" aria-label="Zoek speler"></label><div class="filters">${sel('pf.team', 'Club', [['all', 'Alle clubs'], ...C.teamOpts()], S.pf.team)}${sel('pf.pos', 'Positie', [['all', 'Alle posities'], ['GK', 'Keeper'], ['CB', 'Centrale verdediger'], ['FB', 'Back'], ['CM', 'Middenvelder'], ['W', 'Vleugel'], ['ST', 'Spits']], S.pf.pos)}</div><div class="seg" role="group" aria-label="Sorteren">${[['xg', 'xG'], ['goals', 'Goals'], ['xa', 'xA'], ['sot', 'SoT/90'], ['minutes', 'Minuten'], ['name', 'Naam']].map(o => `<button type="button" class="si-tab${S.pf.sort === o[0] ? ' on' : ''}" aria-pressed="${S.pf.sort === o[0]}" data-act="psort" data-k="${o[0]}">${o[1]}${S.pf.sort === o[0] ? (S.pf.dir < 0 ? ' ↓' : ' ↑') : ''}</button>`).join('')}</div></div>`
    + `<a class="si-panel si-panel--feature card" href="#player-${fp.id}" style="flex-direction:row;align-items:center;gap:14px;background:radial-gradient(ellipse at 90% 10%,#a52d4a70,transparent 65%),linear-gradient(130deg,#411724,#791c38 58%,#160c12)"><span class="avatar" style="width:64px;height:64px">${VIS.portrait(fp.team, 'player', 'f' + fp.id)}</span><div class="si-grow"><span class="kicker" style="margin:0">Uitgelicht profiel</span><b style="font-size:18px">${esc(fp.name)}</b><span class="note" style="display:block;color:#e6cdd4">${ft.name} • ${fp.role}</span></div>${ic('chevr')}</a>`
    + `<section class="si-panel card"><div class="ch"><h3>Alle spelers</h3>${tag('DEMO')}</div><div id="ptable">${plist()}</div></section>`
    + `<details class="more"><summary>${ic('grid')} Tabelweergave met alle kolommen</summary><div class="mt">${card('Spelerstabel', 'Sorteerbaar • per 90 waar beschikbaar', `<div id="ptable2">${ptable()}</div>`)}</div></details>`; };
  UPD.players = () => { $('#ptable').innerHTML = plist(); const t = $('#ptable2'); if (t) t.innerHTML = ptable(); };
  ACT.psort = el => { const k = el.dataset.k; if (S.pf.sort === k) S.pf.dir *= -1; else { S.pf.sort = k; S.pf.dir = k === 'name' ? 1 : -1; } render(true); };

  V.player = id => {
    const p = D.player(id); if (!p) return notFound('speler');
    const t = D.team(p.team), s = p.series, l3 = avg(s.slice(5)), p5 = avg(s.slice(0, 5));
    const prior = avg(D.players.filter(x => x.pos === p.pos).map(x => avg(x.series))), k = 5, shr = (s.slice(5).reduce((a, b) => a + b, 0) + k * prior) / (3 + k);
    const rate = (s.reduce((a, b) => a + b, 0) + k * prior) / (8 + k);
    const scen = [['Basisplaats', 84, p.avail === 'beschikbaar' ? 0.78 : p.avail === 'twijfel' ? 0.45 : 0.05], ['Invaller', 24, p.avail === 'beschikbaar' ? 0.17 : p.avail === 'twijfel' ? 0.3 : 0.05], ['Niet ingezet', 0, 0]];
    scen[2][2] = 1 - scen[0][2] - scen[1][2];
    const dist = mins => { const lam = rate * mins / 84; const p0 = Math.exp(-lam), p1 = p0 * lam, p2 = p1 * lam / 2; return [p0, 1 - p0, 1 - p0 - p1, 1 - p0 - p1 - p2]; };
    const mix = [0, 1, 2, 3].map(i => scen.reduce((a, sc_) => a + sc_[2] * dist(sc_[1])[i], 0));
    if (S.lastPlayer !== id) { S.ptab = 'overview'; S.lastPlayer = id; }
    const t5 = s.slice(-5), tabs = [['overview', 'Overzicht'], ['stats', 'Statistieken'], ['form', 'Vorm'], ['analysis', 'Analyse']], T = S.ptab;
    const hero = `<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${esc(p.name)}</h1><section class="si-cinematic-hero si-player-hero player-hero"><div class="crestbg">${crest(t.id, 'xl')}</div><div class="portrait">${VIS.portrait(t.id, 'player', 'h' + p.id)}</div><span class="fallback-note">Illustratie • licentieportret ontbreekt</span><div class="si-cinematic-copy"><div style="font-size:clamp(32px,9vw,46px);line-height:1.02;font-weight:800;letter-spacing:-.045em" aria-hidden="true">${esc(p.name).replace(' ', '<br>')}</div><div class="p-meta"><span class="pos-badge">${p.pos}</span>${crest(t.id)}<span>${t.name}</span></div><div class="p-meta sm"><span>${ic('user')}${p.role}</span><span>${p.age} jaar</span></div><div class="p-meta sm">${availChip(p.avail)}</div></div></section>`;
    const tabbar = `<nav class="utabs" role="tablist" aria-label="Spelertabs">${tabs.map(x => `<button type="button" role="tab" aria-selected="${x[0] === T}" data-set="ptab" data-val="${x[0]}" data-full>${x[1]}</button>`).join('')}</nav>`;
    const ov = `<div class="stat4"><div><b>${p.apps}</b><span>Wedstrijden</span></div><div><b>${p.goals}</b><span>Goals</span></div><div><b>${dc(p.xa, 1)}</b><span>xA</span></div><div><b>${dc(per90(p.goals + p.xa, p))}</b><span>G+xA per 90</span></div></div>`
      + card('Spelersanalyse', 'Fictieve percentielen binnen positie (0–100)', `<div class="meters bars">${[['Kanscreatie', p.pct.kans], ['Progressieve carries', p.pct.carries], ['Afwerking', p.pct.afwerking], ['Pressing*', p.pct.pressing], ['Diepteloopacties*', p.pct.diepte], ['Rol-fit', p.pct.rolfit]].map(r => `<div class="meter"><span>${r[0]}</span><div class="t"><i style="width:${r[1]}%"></i></div><b>${r[1]}</b></div>`).join('')}</div><p class="note">* alleen echt berekenen met gelicentieerde tracking/eventdefinities.</p>`)
      + card('Vorm <span class="note" style="font-weight:500">(laatste 5 wedstrijden)</span>', 'Schoten op doel per wedstrijd • geen spelersrating', `<div class="formboxes">${t5.map(v => `<div class="${v >= l3 ? '' : 'lo'}">${v}</div>`).join('')}</div>`)
      + `<div class="row"><a class="si-btn si-btn--primary" href="#rolefit" data-act="torole" data-id="${p.id}">Role fit</a><a class="si-btn" href="#club-${t.id}">${t.name}</a></div>`;
    let body = '';
    if (T === 'overview') body = ov;
    if (T === 'stats') body = `<div class="g g2">${card('Per 90 en tracking', 'Events per 90 • tracking alleen indien gelicentieerd', kv([['Goals / xG', `${p.goals} / ${dc(p.xg)}`], ['xG per 90', dc(per90(p.xg, p))], ['xA per 90', dc(per90(p.xa, p))], ['Schoten / op doel per 90', `${dc(per90(p.shots, p))} / ${dc(per90(p.sot, p))}`], ['Key passes per 90', dc(per90(p.kp, p))], ['Carries per 90', dc(per90(p.carries, p))], ['Duels per 90', dc(per90(p.duels, p))], ['Intercepties per 90', dc(per90(p.ints, p))], ['Sprintafstand', 'NIET BESCHIKBAAR', 'warn'], ['Beschikbaarheid', p.avail]]))}${card('Scenario’s volgende wedstrijd', 'Poisson-verdeling schoten op doel per scenario • scenariogewichten zijn demo', `<div class="scroll"><table><thead><tr><th>Scenario</th><th class="n">Min</th><th class="n">Gewicht</th><th class="n">P(≥1)</th><th class="n">P(≥2)</th><th class="n">P(≥3)</th></tr></thead><tbody>${scen.map(x => { const d = dist(x[1]); return `<tr><td>${x[0]}</td><td class="n">${x[1]}</td><td class="n">${pc(x[2], 0)}</td><td class="n">${pc(d[1], 0)}</td><td class="n">${pc(d[2], 0)}</td><td class="n">${pc(d[3], 0)}</td></tr>`; }).join('')}<tr><td><b>Gecombineerd</b></td><td></td><td></td><td class="n"><b>${pc(mix[1], 0)}</b></td><td class="n"><b>${pc(mix[2], 0)}</b></td><td class="n"><b>${pc(mix[3], 0)}</b></td></tr></tbody></table></div><p class="note">Rate = gekrompen ${dc(rate)} SoT per wedstrijd (84 min). Dit is een berekening op fictieve input, geen voorspelling over een echte speler.</p>`)}</div>`;
    if (T === 'form') body = `<div class="kpis">${kpi('Laatste 3', dc(l3), 'schoten op doel / wedstrijd')}${kpi('Vorige 5', dc(p5), 'schoten op doel / wedstrijd')}${kpi(`Gekrompen schatting ${info('shrink')}`, dc(shr), `shrinkage k=${k} naar positiegemiddelde ${dc(prior)}`, 'amb')}${kpi('Minuten', nl(p.minutes), `${p.apps} wedstrijden • ${p.rest} rustdagen`)}</div>` + `<div class="g g21">${card('Player Intelligence Report', 'Schoten op doel per wedstrijd, W1–W8 • goud = laatste 3', vbars(s.map((v, i) => ({ l: 'W' + (i + 1), v, c: i >= 5 ? 'm' : '' }))) + `<div class="scroll"><table><thead><tr><th>Venster</th><th class="n">SoT / wedstrijd</th><th>Opmerking</th></tr></thead><tbody>${[[3, s.slice(5)], [5, s.slice(3)], [8, s]].map(w => `<tr><td>Laatste ${w[0]}</td><td class="n">${dc(avg(w[1]))}</td><td class="note">n=${w[0]} wedstrijden</td></tr>`).join('')}<tr><td>Laatste 10 / 20</td><td class="n">n.v.t.</td><td class="note">onvoldoende historie in demodataset — niet ingevuld</td></tr></tbody></table></div>`)}${card('Onderzoeksvraag', 'Test eerst, pas daarna aanpassen', `<div class="kv">${[['Andere rol?', 'te testen'], ['Meer speelminuten?', 'te testen'], ['Zwakkere tegenstand?', 'te testen'], ['Nieuwe trainer?', t.id === 't02' ? 'relevant' : 'nee'], ['Wedstrijdstand / context', 'te testen']].map(r => `<span>${r[0]}</span><span class="warn">${r[1]}</span>`).join('')}</div><p class="note">Een piek van drie wedstrijden is klein. Sample size, minuten en onzekerheid tonen; onbeschikbare trackingdata blijft onbekend.</p>`)}</div>`;
    if (T === 'analysis') body = `<div>${card('Rolprofiel', 'Fictieve relatieve percentielen binnen positie • * alleen echt berekenen met passende tracking/eventdefinities', `<div class="meters g g2">${[['Kanscreatie', p.pct.kans], ['Progressieve carries', p.pct.carries], ['Diepteloopacties*', p.pct.diepte], ['Pressing bijdrage*', p.pct.pressing], ['Afwerking (gecorrigeerd)', p.pct.afwerking], ['Rol-fit (algemeen)', p.pct.rolfit]].map(r => meter(r[0], r[1])).join('')}</div>`)}</div>`;
    return `<div class="crumb"><a href="#players">Spelers</a> / ${esc(p.name)}</div>` + hero + tabbar + body;
  };
  ACT.torole = el => { S.role.p = el.dataset.id; location.hash = '#rolefit'; };

  /* ---------- CLUBS ---------- */
  V.clubs = () => head('Clubs', 'Club DNA: sterkte, speelstijl, vorm en trainersperiode per club. Alle clubs zijn fictief.', seg('clubComp', [['all', 'Alle'], ...D.COMPS.map(c => [c, c])], S.clubComp, true))
    + `<section class="si-panel crestwall" aria-label="Clubwapens (fictief)"><div class="ch"><h3>Clubregister</h3>${tag('FICTIEF')}</div><div class="cw">${D.teams.filter(t => S.clubComp === 'all' || t.comp === S.clubComp).map(t => `<a href="#club-${t.id}">${crest(t.id, 'lg')}<b>${t.short}</b><small>${t.comp}</small></a>`).join('')}</div><p class="note">Originele vectorwapens voor fictieve clubs • geen gelicentieerde clublogo’s.</p></section>`
    + `<div class="g g3">${D.teams.filter(t => S.clubComp === 'all' || t.comp === S.clubComp).map(t => { const m = D.manager(t.mgr); return `<a class="card" href="#club-${t.id}" style="text-decoration:none;color:var(--ink)"><div class="ch"><div style="display:flex;gap:12px;align-items:center">${crest(t.id)}<div><h3>${t.name}</h3><p class="sub">${t.comp} • ${t.formation} • ${esc(m.name)}</p></div></div>${tag('DEMO')}</div><div class="kv"><span>Elo (demo)</span><span>${t.elo}</span><span>Aanval / verdediging</span><span>${dc(t.att)} / ${dc(t.def)}</span><span>Punten laatste 5</span><span>${t.log.slice(-5).reduce((a, g) => a + g.pts, 0)} / 15</span></div>${resStrip(t)}</a>`; }).join('')}</div>`;
  V.club = id => {
    const t = D.team(id); if (!t) return notFound('club');
    const m = D.manager(t.mgr), fx = D.fixtures.filter(f => (f.home === id || f.away === id) && (f.status === 'upcoming' || f.status === 'finished')), l5 = t.log.slice(-5);
    const cc = (VIS.ID && VIS.ID[t.id]) || ['#1F6B45', '#F4EFE6'];
    return `<h1 class="sr-only">${t.name}</h1><section class="si-cinematic-hero club-hero" style="--c1:${cc[0]};--c2:${cc[1]}"><img class="si-art" src="assets/hero-football.webp" alt="" width="242" height="181"><div class="crest-lg">${crest(t.id, 'xl')}</div><div class="si-cinematic-copy"><span class="si-kicker">Club Intelligence • demo</span><div class="ph-t">${t.name}</div><p>${t.comp} • basisformatie ${t.formation}</p><div class="row"><a class="si-btn si-btn--sm" href="#manager-${m.id}">${ic('user')}Trainer: ${esc(m.name)}</a></div></div></section>`
      + `<div class="kpis">${kpi(`Elo (demo) ${info('elo')}`, t.elo, 'teamsterkte')}${kpi('Aanvalsfactor', dc(t.att), '> 1 = sterker dan gemiddeld')}${kpi('Verdedigingsfactor', dc(t.def), '< 1 = sterker dan gemiddeld')}${kpi('Punten / 5', l5.reduce((a, g) => a + g.pts, 0) + ' / 15', 'resultaatvorm')}</div>`
      + `<div class="g g2 mt">${card('Vorm', 'Laatste 10 • fictieve xG en xGA per wedstrijd', formChart(t, 10) + resStrip(t))}${card('Speelstijl', 'Fictieve 0–100 percentielen', `<div class="meters">${[['Balbezit', 'pos'], ['Progressie', 'prog'], ['Pressing', 'press'], ['Directheid', 'direct'], ['Open-play kansen', 'openplay'], ['Counterdreiging', 'counter'], ['Standaardsituaties', 'setpiece']].map(r => meter(r[0], t.style[r[1]])).join('')}</div>`)}</div>`
      + `<div class="g g2 mt">${card('Selectie', 'Synthetische spelers', squad(t.id))}<div>${card('Fixtures', 'Komend en afgerond (demo)', `<div class="mlist">${fx.map(f => f.status === 'upcoming' ? matchCard(f) : finCard(f)).join('')}</div>`) + `<div class="mt">${card(`Taakcohesie-proxy’s ${info('cohesion')}`, 'Geen psychologische meting', `<div class="meters">${[['Line-up overlap', 'overlap'], ['Pass reciprocity', 'recip'], ['Samen gespeelde min.', 'minutes'], ['Collectieve pressing', 'pressing'], ['Brondekking', 'coverage']].map(r => meter(r[0], t.coh[r[1]])).join('')}</div>`)}</div>`}</div></div>`;
  };

  /* ---------- MANAGERS ---------- */
  function mgrProfile(m) {
    const t = D.team(m.team), ci = (sd, n) => 1.96 * sd / Math.sqrt(n);
    const rows = [['xG / wedstrijd', 'xg', 0.6, 2], ['xGA / wedstrijd', 'xga', 0.55, 2], ['PPDA', 'ppda', 3.2, 1], ['Balbezit %', 'poss', 7, 0]];
    return `<div class="g g2">${card(esc(m.name), `${t.name} • sinds ${m.start}${m.recent ? ' • recente regimewissel' : ''}`, kv([['Basisformatie', m.phases.base], ['In balbezit', m.phases.possession], ['Zonder bal', m.phases.defending], ['Bij voorsprong', m.phases.leading], ['Bij achterstand', m.phases.trailing], ['Reactie op achterstand', m.trailing], ['Rotatie', m.rotation + '%']]) + '<p class="note">Formatie is niet speelstijl: een 4-3-3 op papier kan in balbezit 3-2-5 zijn.</p>')}${card('Wisselmomenten', 'Aantal wissels per tijdvak, dit seizoen (demo)', vbars(['0–45', '46–60', '61–70', '71–80', '81–90'].map((l, i) => ({ l, v: m.subs[i], c: i === 2 ? 'm' : '' }))))}</div>
    <div class="mt">${card('Regime monitor', `Voor/na-vergelijking • n = ${m.n.before} / ${m.n.after} wedstrijden • 95%-interval bij aangenomen spreiding`, `<div class="scroll"><table><thead><tr><th>Metric</th><th class="n">Voor</th><th class="n">Na</th><th class="n">Δ</th><th class="n">95%-interval Δ</th><th>Oordeel</th></tr></thead><tbody>${rows.map(r => { const b = m.before[r[1]], a = m.after[r[1]], d = a - b, w = Math.sqrt(ci(r[2], m.n.before) ** 2 + ci(r[2], m.n.after) ** 2); return `<tr><td>${r[0]}</td><td class="n">${dc(b, r[3])}</td><td class="n">${dc(a, r[3])}</td><td class="n">${d >= 0 ? '+' : ''}${dc(d, r[3])}</td><td class="n">${dc(d - w, r[3])} … ${dc(d + w, r[3])}</td><td>${Math.abs(d) > w ? tag('signaal', 'amb') : tag('binnen ruis', 'gry')}</td></tr>`; }).join('')}</tbody></table></div><p class="note">Tegenstandcorrectie en minutenweging zijn in productie verplicht. Geen automatische “nieuwe trainer bonus”; test een regimefeature, recency decay of gedeeltelijke pooling.</p>`)}</div>`;
  }
  V._mgrProfile = mgrProfile;
  V.managers = () => {
    const m = D.manager(S.mgr) || D.managers[0];
    const mt = D.team(m.team);
    return head(S.route === 'manager' ? 'Trainerprofiel' : 'Trainers', 'Trainerswijzigingen kunnen historische gegevens minder representatief maken; daarom worden tijdvakken bewaard.', '', S.route === 'manager' ? '<a href="#managers">Managers</a> / ' + esc(m.name) : '')
      + `<section class="si-cinematic-hero si-player-hero player-hero coach-hero"><div class="crestbg">${crest(mt.id, 'xl')}</div><div class="portrait">${VIS.portrait(mt.id, 'coach', 'c' + m.id)}</div><span class="fallback-note">Illustratie • licentieportret ontbreekt</span><div class="si-cinematic-copy"><span class="si-kicker">Manager DNA • fictief</span><div class="ph-t">${esc(m.name)}</div><div class="p-meta">${crest(mt.id)}<span>${mt.name}</span></div><div class="p-meta sm"><span>${ic('calendar')}sinds ${m.start}</span><span>${ic('grid')}${m.phases.base} → ${m.phases.possession}</span></div><div class="p-meta sm">${m.recent ? tag('RECENTE REGIMEWISSEL', 'amb') : tag('STABIEL REGIME', 'grn')}</div></div></section>`
      + `<div class="g g12"><div>${card('Trainers', 'Klik voor profiel', `<div class="si-list">${D.managers.map(x => `<a class="si-list-row${x.id === m.id ? ' on' : ''}" href="#manager-${x.id}"${x.id === m.id ? ' aria-current="true"' : ''}><span class="avatar">${VIS.portrait(x.team, 'coach', 'l' + x.id)}</span><div class="si-grow"><b style="display:block">${esc(x.name)}</b><span class="note" style="display:flex;align-items:center;gap:6px">${crest(x.team)}${D.team(x.team).short} • sinds ${x.start}</span></div>${x.recent ? tag('RECENT', 'amb') : ic('chevr')}</a>`).join('')}</div>`)}</div><div>${mgrProfile(m)}</div></div>`;
  };
  V.manager = id => { if (D.manager(id)) S.mgr = id; return V.managers(); };

  return V;
})();
