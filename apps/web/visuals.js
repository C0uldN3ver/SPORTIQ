/* SPORTIQ visuals: icon set, fictional club crests, illustrated portrait fallbacks, stadium scene, logo.
   All artwork here is original vector illustration for FICTIONAL demo clubs/persons. No photographs, no real club marks. */
window.VIS = (function () {
  'use strict';
  const P = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5"/><circle cx="16.5" cy="9" r="2.6"/><path d="M16 14.2c2.6.1 4.4 1.8 5 4.8"/>',
    bars: '<path d="M5 20v-6M10 20v-10M15 20v-7M20 20V5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4.4 3.9-6.5 7.5-6.5s6.5 2.1 7.5 6.5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 13v6.5h14V13"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6"/>',
    layers: '<path d="M12 3 3 8l9 5 9-5z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 16.5 9 5 9-5"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V5.5"/><path d="M4.5 12v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V12"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    trophy: '<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z"/>',
    chevd: '<path d="m6 9 6 6 6-6"/>',
    chevr: '<path d="m9 6 6 6-6 6"/>',
    flask: '<path d="M9.5 3h5M10.5 3v6L5 18.5A1.6 1.6 0 0 0 6.4 21h11.2a1.6 1.6 0 0 0 1.4-2.5L13.5 9V3"/><path d="M7.5 15h9"/>',
    shield: '<path d="M12 3 19.5 6v6c0 4.6-3.2 7.6-7.5 9-4.3-1.4-7.5-4.4-7.5-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.1"/>',
    star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    trend: '<path d="M3.5 17 9.5 11l4 4 7-8"/><path d="M15 7h5.5v5.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.2 2.5 2.5 4.9-5.2"/>',
    bolt: '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>',
    ball: '<circle cx="12" cy="12" r="8.8"/><path d="m12 8 3.4 2.5-1.3 4h-4.2l-1.3-4z"/><path d="M12 3.2V8M15.4 10.5l4.3-1.6M14.1 14.5l2.7 3.9M9.9 14.5l-2.7 3.9M8.6 10.5 4.3 8.9"/>',
    pitch: '<rect x="3" y="4.5" width="18" height="15" rx="1.5"/><path d="M12 4.5v15"/><circle cx="12" cy="12" r="2.6"/><path d="M3 9h3v6H3M21 9h-3v6h3"/>',
    network: '<circle cx="6" cy="7" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="13" r="2.2"/><circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="18" r="2"/><path d="m7.7 8.2 2.8 3.2M16.4 7.3 13.6 11.5M10.4 14.4l-2.8 2.6M13.7 14.3l2.7 2.4M8 7l8-.8"/>',
    radar: '<path d="M12 3 20 8.5v7L12 21l-8-5.5v-7z"/><path d="M12 7.5 16 10v4l-4 2.6L8 14v-4z"/><path d="M12 3v18M4 8.5l16 7M20 8.5l-16 7"/>',
    history: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5v3.8h3.8"/><path d="M12 8v4.3l2.8 1.8"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.4-3.5-8.5S9.6 6.1 12 3.5z"/>',
    book: '<path d="M5 4.5h10.5a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M5 16.5a3 3 0 0 1 3-3h10.5M9 8h6"/>',
    cpu: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9.5 3v3.5M14.5 3v3.5M9.5 17.5V21M14.5 17.5V21M3 9.5h3.5M3 14.5h3.5M17.5 9.5H21M17.5 14.5H21"/>',
    server: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.5h.1M8 16.5h.1M12 7.5h4M12 16.5h4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    alert: '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17v.1"/>',
    swap: '<path d="M5 8h13l-3.5-3.5M19 16H6l3.5 3.5"/>',
    whistle: '<circle cx="9" cy="14" r="5"/><path d="M12.5 10.5 20 7v4l-5 1.5"/><path d="M6 4l1.5 2.5M10 3v3"/>',
    brain: '<path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2.2 5A3 3 0 0 0 12 19V6a2.5 2.5 0 0 0-3-1.5z"/><path d="M15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2.2 5A3 3 0 0 1 12 19"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    note: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M15 3.5V7h3.5M9 12h6M9 16h4"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'
  };
  const ic = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.info}</svg>`;

  /* ---------- fictional club identities (original artwork, demo only) ---------- */
  const ID = {
    t01: ['#8E1B2E', '#F4EFE6', 'stripes', 'bridge'], t02: ['#1C58A6', '#F4EFE6', 'sash', 'star'],
    t03: ['#1F6B45', '#F2C94C', 'hoops', 'wave'], t04: ['#B85C1C', '#17130F', 'chevron', 'tree'],
    t05: ['#4E2F86', '#F4EFE6', 'band', 'anchor'], t06: ['#0E6B6B', '#E8BC59', 'quarters', 'wave'],
    t07: ['#A3301F', '#F4EFE6', 'halves', 'ball'], t08: ['#2F4D68', '#F7D54A', 'stripes', 'tower'],
    t09: ['#7E1434', '#E8BC59', 'sash', 'sun'], t10: ['#C21A2E', '#F4EFE6', 'stripes', 'mountain'],
    t11: ['#173A78', '#DCDCDC', 'band', 'castle'], t12: ['#D9952F', '#0E3B5C', 'chevron', 'anchor']
  };
  const SH = 'M20 1.6 37.6 6.4V23.5c0 11.4-7.6 19.2-17.6 23-10-3.8-17.6-11.6-17.6-23V6.4Z';
  function pattern(k, c) {
    switch (k) {
      case 'stripes': return `<rect x="7" y="0" width="5.2" height="48" fill="${c}"/><rect x="17.4" y="0" width="5.2" height="48" fill="${c}"/><rect x="27.8" y="0" width="5.2" height="48" fill="${c}"/>`;
      case 'sash': return `<path d="M-2 10 8 0 44 38 34 48Z" fill="${c}"/>`;
      case 'hoops': return `<rect x="0" y="12" width="40" height="6" fill="${c}"/><rect x="0" y="26" width="40" height="6" fill="${c}"/><rect x="0" y="40" width="40" height="6" fill="${c}"/>`;
      case 'chevron': return `<path d="M0 20 20 34 40 20V28L20 42 0 28Z" fill="${c}"/>`;
      case 'band': return `<rect x="0" y="0" width="40" height="13" fill="${c}"/>`;
      case 'quarters': return `<rect x="0" y="0" width="20" height="24" fill="${c}"/><rect x="20" y="24" width="20" height="24" fill="${c}"/>`;
      case 'halves': return `<rect x="20" y="0" width="20" height="48" fill="${c}"/>`;
      default: return '';
    }
  }
  function motif(k, c, d) {
    switch (k) {
      case 'bridge': return `<path d="M13.5 28.5c2-5 11-5 13 0" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12.5 28.5h15M15.5 28.5v-2.8M20 28.5v-4.4M24.5 28.5v-2.8" stroke="${c}" stroke-width="1.2"/>`;
      case 'star': return `<path d="m20 18.2 2 4.2 4.6.6-3.4 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z" fill="${c}"/>`;
      case 'wave': return `<path d="M13 24c2.3-2 4.7-2 7 0s4.7 2 7 0M13 28.2c2.3-2 4.7-2 7 0s4.7 2 7 0" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;
      case 'tree': return `<path d="M20 17.5 26 27h-12z" fill="${c}"/><path d="M20 21 25 29h-10z" fill="${c}"/><rect x="19" y="29" width="2" height="3" fill="${c}"/>`;
      case 'anchor': return `<circle cx="20" cy="19.6" r="1.5" fill="none" stroke="${c}" stroke-width="1.3"/><path d="M20 21v10.2M16.6 23.6h6.8M14.6 27.4c.8 2.6 2.8 3.8 5.4 3.8s4.6-1.2 5.4-3.8" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`;
      case 'ball': return `<circle cx="20" cy="25" r="6.2" fill="${c}"/><path d="m20 22.2 2.5 1.8-1 3h-3l-1-3z" fill="${d}"/>`;
      case 'tower': return `<path d="M16 32V21h1.6v-2h1.6v2h1.6v-2h1.6v2H24v11z" fill="${c}"/><rect x="19" y="27" width="2" height="5" fill="${d}"/>`;
      case 'sun': return `<circle cx="20" cy="25" r="3.6" fill="${c}"/><path d="M20 17.8v2.2M20 30v2.2M12.8 25H15M25 25h2.2M15 20l1.5 1.5M23.5 28.5 25 30M15 30l1.5-1.5M23.5 21.5 25 20" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>`;
      case 'mountain': return `<path d="M12.5 31 18 21.5l3 4.6 2.2-3 4.3 7.9z" fill="${c}"/><path d="m18 21.5 1.6 2.6-1.6 1-1.4-1z" fill="${d}"/>`;
      case 'castle': return `<path d="M13.5 31v-8h2v1.6h1.6V23h2v1.6h1.8V23h2v1.6h1.6V23h2v8z" fill="${c}"/><path d="M18.6 31v-3a1.4 1.4 0 0 1 2.8 0v3z" fill="${d}"/>`;
      default: return '';
    }
  }
  function crest(id, size) {
    const s = ID[id]; if (!s) return '';
    const k = 'c' + id;
    return `<svg class="crest ${size || ''}" viewBox="0 0 40 48" role="img" aria-label="Fictief clubwapen"><defs><clipPath id="${k}"><path d="${SH}"/></clipPath><linearGradient id="${k}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs><g clip-path="url(#${k})"><rect width="40" height="48" fill="${s[0]}"/>${pattern(s[2], s[1])}<circle cx="20" cy="25" r="9.3" fill="${s[0]}" stroke="${s[1]}" stroke-width="1.2"/>${motif(s[3], s[1], s[0])}<rect width="40" height="48" fill="url(#${k}g)"/></g><path d="${SH}" fill="none" stroke="url(#gold-metal)" stroke-width="1.7"/><path d="M20 3.6 35.6 7.9" stroke="#fff" stroke-opacity=".35" stroke-width=".8" fill="none"/></svg>`;
  }

  /* ---------- illustrated portrait fallback (silhouette, no face, clearly not a photo) ---------- */
  function portrait(teamId, kind, uid) {
    const s = ID[teamId] || ['#2a3a32', '#cfd8d2'], k = 'pt' + (uid || teamId) + (kind || 'p');
    const kit = kind === 'coach'
      ? `<path d="M14 240c4-44 34-62 62-68l24 22 24-22c28 6 58 24 62 68z" fill="url(#${k}s)"/><path d="m88 176 12 14 12-14 6 10-18 44-18-44z" fill="#e9ece6"/><path d="m97 192 3-3 3 3-1.6 30h-2.8z" fill="${s[0]}"/><path d="m76 172 24 26-8 42-26-60zM124 172l-24 26 8 42 26-60z" fill="#0e1a22" opacity=".85"/>`
      : `<path d="M10 240c4-46 36-64 66-70l24 18 24-18c30 6 62 24 66 70z" fill="url(#${k}s)"/><path d="M76 170c8 12 16 18 24 18s16-6 24-18l6 4c-8 16-18 24-30 24s-22-8-30-24z" fill="${s[1]}"/><path d="M26 206c8-16 22-26 40-31M174 206c-8-16-22-26-40-31" stroke="${s[1]}" stroke-width="5" fill="none" opacity=".85"/><g transform="translate(118 196) scale(.55)">${crestInner(teamId)}</g>`;
    return `<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Illustratie, geen foto"><defs><linearGradient id="${k}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${kind === 'coach' ? '#0c1720' : s[0]}" stop-opacity=".55"/><stop offset=".55" stop-color="${kind === 'coach' ? '#18283a' : s[0]}"/><stop offset="1" stop-color="${kind === 'coach' ? '#24384e' : s[0]}" stop-opacity="1"/></linearGradient><linearGradient id="${k}h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a1410"/><stop offset=".7" stop-color="#16231c"/><stop offset="1" stop-color="#2a3a30"/></linearGradient><radialGradient id="${k}r" cx=".82" cy=".35" r=".6"><stop offset="0" stop-color="#ffe7a3" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient></defs><ellipse cx="120" cy="96" rx="80" ry="90" fill="url(#${k}r)"/><path d="M88 150h24v24l-12 10-12-10z" fill="url(#${k}h)"/>${kit}<ellipse cx="100" cy="108" rx="29" ry="35" fill="url(#${k}h)"/><path d="M71 102c0-24 13-36 29-36s29 12 29 36c-6-10-16-15-29-15s-23 5-29 15z" fill="#08100c"/><path d="M127 92c4 8 4 22-1 34" stroke="#ffe7a3" stroke-opacity=".55" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M178 214c-4-12-12-22-24-30" stroke="#ffe7a3" stroke-opacity=".35" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`;
  }
  function crestInner(id) { const s = ID[id]; if (!s) return ''; return `<path d="${SH}" fill="${s[0]}" stroke="#E8BC59" stroke-width="1.6"/>${motif(s[3], s[1], s[0])}`; }

  /* ---------- stadium scene (original vector illustration) ---------- */
  const stadium = () => `<svg class="stadium" viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020b07"/><stop offset=".55" stop-color="#0a2519"/><stop offset="1" stop-color="#0d3322"/></linearGradient><radialGradient id="st-fl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe8"/><stop offset=".25" stop-color="#ffe7a3" stop-opacity=".7"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient><linearGradient id="st-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff5d6" stop-opacity=".22"/><stop offset="1" stop-color="#fff5d6" stop-opacity="0"/></linearGradient><linearGradient id="st-pitch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f5a37"/><stop offset="1" stop-color="#0a3d26"/></linearGradient><pattern id="st-crowd" width="6" height="5" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".9" fill="#7aa08a" opacity=".35"/><circle cx="4.5" cy="3.5" r=".9" fill="#c9a24a" opacity=".22"/><circle cx="3" cy="1" r=".7" fill="#e6e1d4" opacity=".15"/></pattern></defs><rect width="400" height="230" fill="url(#st-sky)"/><path d="M38 34 0 150h120zM362 34 280 150h120z" fill="url(#st-beam)"/><path d="M0 92C80 70 320 70 400 92V150H0z" fill="#0b1f16"/><path d="M0 92C80 70 320 70 400 92V150H0z" fill="url(#st-crowd)"/><path d="M0 92C80 70 320 70 400 92" stroke="#e8bc59" stroke-opacity=".35" stroke-width="1" fill="none"/><path d="M0 116C90 100 310 100 400 116V150H0z" fill="#0e2a1d"/><path d="M0 116C90 100 310 100 400 116V150H0z" fill="url(#st-crowd)" opacity=".8"/><path d="M0 138C100 128 300 128 400 138V230H0z" fill="url(#st-pitch)"/><path d="M60 230 140 138M340 230 260 138M120 230 170 138M280 230 230 138" stroke="#0c4a2e" stroke-width="18" opacity=".55"/><path d="M200 138V230" stroke="#cfeedd" stroke-opacity=".25"/><ellipse cx="200" cy="172" rx="46" ry="12" fill="none" stroke="#cfeedd" stroke-opacity=".25"/><g><circle cx="38" cy="34" r="30" fill="url(#st-fl)"/><circle cx="362" cy="34" r="30" fill="url(#st-fl)"/><rect x="28" y="28" width="20" height="9" rx="1.5" fill="#fff8e1" opacity=".9"/><rect x="352" y="28" width="20" height="9" rx="1.5" fill="#fff8e1" opacity=".9"/><path d="M38 37v60M362 37v60" stroke="#1c2b22" stroke-width="2"/></g><circle cx="120" cy="20" r="1" fill="#fff" opacity=".4"/><circle cx="250" cy="12" r=".8" fill="#fff" opacity=".35"/><circle cx="300" cy="26" r=".7" fill="#fff" opacity=".3"/></svg>`;

  const logoShield = (id) => `<svg viewBox="12 5 60 74" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#FFE6A2"/><stop offset=".55" stop-color="#E8BC59"/><stop offset="1" stop-color="#B88435"/></linearGradient></defs><path d="M42 8 69 18V42C69 56 56 68 42 76 28 68 15 56 15 42V18Z" fill="#09291D" stroke="url(#${id})" stroke-width="3"/><path d="M54 27C48 22 32 22 30 30 27 40 56 36 54 48 52 57 35 59 29 52" fill="none" stroke="url(#${id})" stroke-width="5.4" stroke-linecap="round"/><path d="m55 60 7 6" stroke="#68E5A0" stroke-width="2.5" stroke-linecap="round"/></svg>`;
  const brand = id => `<a class="si-brand" href="#overview" aria-label="SPORTIQ home">${logoShield(id)}<strong>SPORTIQ</strong></a>`;

  return { ic, crest, portrait, stadium, brand, logoShield, ID };
})();
