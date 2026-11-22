// Kit design (v9): real-world kits. Pattern/colours of the home kit follow the real club identity; sponsor and kit maker are the real 2026/27 ones.
// Pure module (no DOM) so it can be unit-tested in Node. Used by the menu preview (SVG) and by the in-match decals (canvas).
//
// Data comes from data/kits-real.json. Clubs without a verified entry show no sponsor and no maker mark (nothing is invented).

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (c, f = '#193a59') => /^#[a-f\d]{6}$/i.test(c || '') ? c.toLowerCase() : f;
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export const lum = c => { const [r, g, b] = rgb(c); return (.299 * r + .587 * g + .114 * b) / 255; };
export const ink = c => lum(c) > .6 ? '#0c1226' : '#ffffff';
const dist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
export function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---- real-world kit data (v9): data/kits-real.json -> { clubs:{id:{sponsor:[l1,l2?],maker}}, home:{id:[c1,c2,pattern]} }
let DATA = { clubs: {}, home: {} };
export function setSponsorData(d) {
  if (!d || typeof d !== 'object') return;
  DATA = { clubs: d.clubs && typeof d.clubs === 'object' ? d.clubs : {}, home: d.home && typeof d.home === 'object' ? d.home : {} };
}

// Maker marks. Adidas and Nike are drawn as vector marks (10x10 box, evenodd); every other brand is drawn as its wordmark.
export const MAKER_PATH = {
  ADIDAS: 'M0 10 L5.4 2.6 L7.4 2.6 L2 10Z M3.2 10 L8.6 2.6 L10.6 2.6 L5.2 10Z M6.4 10 L11.8 2.6 L13.8 2.6 L8.4 10Z',
  NIKE: 'M0 7.6 C1.4 7.9 3.2 7.2 5.6 5.2 C7.4 3.7 9 2.2 10 1.2 C8.2 3.4 6.4 5.6 4.6 7.2 C3.2 8.4 1.4 8.6 0 7.6Z'
};
const MAKER_WORD = { PUMA: 'PUMA', HUMMEL: 'hummel', MACRON: 'macron', CASTORE: 'CASTORE', JOMA: 'JOMA', KAPPA: 'KAPPA', UMBRO: 'UMBRO', EA7: 'EA7', 'NEW BALANCE': 'NB', MIZUNO: 'MIZUNO', JAKO: 'JAKO', KELME: 'KELME', ZEUS: 'ZEUS', 'EYE SPORT': 'EYE', NOCTA: 'NOCTA', AUSTRAL: 'AUSTRAL', OXEN: 'OXEN', REEBOK: 'Reebok', ROBEY: 'ROBEY', STANNO: 'STANNO', 'ERREÀ': 'erreà', CAPELLI: 'Capelli', CRAFT: 'CRAFT', "O'NEILLS": "O'Neills", SKITA: 'SKITA', CDT: 'CDT', UHLSPORT: 'uhlsport', LOTTO: 'lotto', DIADORA: 'Diadora', GIVOVA: 'GIVOVA', LEGEA: 'LEGEA', ERREA: 'erreà', 'NEW BALANCE': 'NB', '4F': '4F', ERIMA: 'erima', ADMIRAL: 'ADMIRAL', 'CAPELLI SPORT': 'Capelli', 'OLYMPIC SPORTSWEAR': 'OLYMPIC', KIPSTA: 'KIPSTA', SELECT: 'SELECT', PATRICK: 'PATRICK' };
export function makerMark(name) {
  const k = String(name || '').toUpperCase();
  if (MAKER_PATH[k]) return { path: MAKER_PATH[k], w: k === 'ADIDAS' ? 13.8 : 10 };
  if (MAKER_WORD[k]) return { text: MAKER_WORD[k] };
  return null;
}
const REAL_PATTERNS = ['solid', 'stripes', 'hoops', 'halves', 'sash', 'band', 'vband', 'sleeves'];

export function sponsorFor(club) {
  const o = DATA.clubs[club.id]?.sponsor ?? club.sponsor;
  if (!o || !o.length) return { l1: '', l2: '' };
  const a = Array.isArray(o) ? o : String(o).split('|');
  return { l1: String(a[0] || '').slice(0, 18), l2: String(a[1] || '').slice(0, 16) };
}
export function makerFor(club) { return String(DATA.clubs[club.id]?.maker || club.maker || '').toUpperCase(); }

// ---- the design object
export function kitDesign(club, which) {
  let c1 = hex(club.kits?.[which], which === 'third' ? '#ececec' : '#193a59');
  let c2 = hex(club.kits2?.[which], c1);
  let style = ['stripes', 'hoops', 'halves'].includes(club.kitStyle) && c1 !== c2 ? club.kitStyle : 'solid';
  let pattern = style;
  const real = which === 'home' ? DATA.home[club.id] : null;   // real home-kit identity (colours + motif)
  if (real) { c1 = hex(real[0]); c2 = hex(real[1], c1); pattern = REAL_PATTERNS.includes(real[2]) ? real[2] : 'solid'; style = ['stripes', 'hoops', 'halves'].includes(pattern) ? pattern : 'solid'; }
  else if (pattern === 'solid' && (c1 === c2 || dist(c1, c2) < 70)) c2 = lum(c1) > .5 ? mix(c1, '#000000', .45) : mix(c1, '#ffffff', .55);
  const trim = dist(c1, c2) > 90 ? c2 : ink(c1);
  const sp = sponsorFor(club), maker = makerFor(club);
  const tint = `${c1}|${style === 'solid' ? c1 : c2}|${style}`;
  return {
    key: `${club.id}|${which}`, club: club.id, which, name: club.name, short: club.short || 'FC', badge: club.badge || null,
    c1, c2, tint, pattern, trim, ink: ink(c1), sponsor: sp, maker, gk: false
  };
}
// goalkeeper shirt: same sponsor/crest/maker, flat colour from the keeper kit
export function gkDesign(d, colorSpec) {
  const c1 = hex(String(colorSpec).split('|')[0], '#d8bb3c');
  return { ...d, key: d.key + '|gk' + c1, c1, c2: mix(c1, '#000000', .35), tint: `${c1}|${c1}|solid`, pattern: 'solid', trim: ink(c1) === '#ffffff' ? '#ffffff' : '#0c1226', ink: ink(c1), gk: true };
}

// ---- SVG jersey preview (menu)
const SHIRT = 'M33 8 L43 13 Q50 18 57 13 L67 8 L90 21 L81 44 L73 41 L76 99 L24 99 L27 41 L19 44 L10 21Z';
export function jerseySvg(club, which) {
  const d = kitDesign(club, which), id = `sh-${esc(club.id)}-${esc(which)}`;
  const { c1, c2, trim } = d, pat = d.pattern;
  let p = '';
  if (pat === 'stripes') for (let x = 14; x < 90; x += 16) p += `<rect x="${x}" y="0" width="8" height="112" fill="${c2}"/>`;
  else if (pat === 'hoops') for (let y = 18; y < 100; y += 20) p += `<rect x="0" y="${y}" width="100" height="10" fill="${c2}"/>`;
  else if (pat === 'halves') p = `<rect x="50" y="0" width="60" height="112" fill="${c2}"/>`;
  else if (pat === 'vband') p = `<rect x="38" y="0" width="24" height="112" fill="${c2}"/>`;
  else if (pat === 'sleeves') p = `<path d="M10 21 L19 44 L27 41 L33 8Z M90 21 L81 44 L73 41 L67 8Z" fill="${c2}"/>`;
  else if (pat === 'sash') p = `<polygon points="26,10 44,10 80,82 80,99 66,99" fill="${c2}"/>`;
  else if (pat === 'chevron') p = `<path d="M24 36 L50 58 L76 36 L76 50 L50 72 L24 50Z" fill="${c2}"/><path d="M24 58 L50 80 L76 58 L76 66 L50 88 L24 66Z" fill="${c2}" opacity=".6"/>`;
  else if (pat === 'pinstripe') for (let x = 22; x < 80; x += 6) p += `<rect x="${x}" y="0" width="1.4" height="112" fill="${c2}" opacity=".55"/>`;
  else if (pat === 'band') p = `<rect x="0" y="44" width="100" height="22" fill="${c2}"/>`;
  else if (pat === 'gradient') p = `<rect x="0" y="0" width="100" height="112" fill="url(#${id}g)"/>`;
  else if (pat === 'checker') for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) if ((r + c) % 2 === 0 && r > 2) p += `<rect x="${c * 10}" y="${r * 9}" width="10" height="9" fill="${c2}" opacity=".35"/>`;
  const stripC = pat === 'band' ? c2 : c1, txt = ink(stripC);
  const needsPanel = ['stripes', 'hoops', 'halves', 'sash', 'vband'].includes(pat) && !!d.sponsor.l1;
  const panel = needsPanel ? `<rect x="30" y="47" width="40" height="19" rx="2" fill="${c1}"/>` : '';
  const sp = d.sponsor;
  const crest = d.badge ? `<image href="${esc(d.badge)}" x="57" y="24" width="12" height="15.6" preserveAspectRatio="xMidYMid meet"/>` : `<circle cx="63" cy="31" r="6" fill="${c2}" stroke="${ink(c1)}" stroke-width="1"/>`;
  const mm = makerMark(d.maker);
  const mk = !mm ? '' : mm.path ? `<g transform="translate(${mm.w > 11 ? 30.5 : 31} 27) scale(${mm.w > 11 ? .62 : .9})" fill="${ink(c1)}" fill-rule="evenodd" opacity=".95"><path d="${mm.path}"/></g>` : `<text x="37" y="33" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="4.2" fill="${ink(c1)}" opacity=".95">${esc(mm.text)}</text>`;
  const shoulders = `<g fill="${trim}"><path d="M12 22 L20 26 L19 28.4 L11 24.4Z M14 27 L21 30.6 L20 33 L13 29.4Z M16 32 L22 35 L21.4 37.4 L15 34.2Z"/><path d="M88 22 L80 26 L81 28.4 L89 24.4Z M86 27 L79 30.6 L80 33 L87 29.4Z M84 32 L78 35 L78.6 37.4 L85 34.2Z"/></g>`;
  return `<svg viewBox="0 0 100 112" role="img" aria-label="Jersey ${esc(which)} ${esc(club.name)}"><defs><clipPath id="${id}"><path d="${SHIRT}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>`
    + `<path d="${SHIRT}" fill="${c1}"/><g clip-path="url(#${id})">${p}<path d="M10 21 L19 44 L27 41 L19 18Z M90 21 L81 44 L73 41 L81 18Z" fill="${trim}" opacity=".0"/>${panel}<rect x="24" y="91" width="52" height="8" fill="${trim}" opacity=".9"/><path d="M24 92 H76" stroke="#0003" stroke-width="1.5"/></g>`
    + `<path d="M43 13 Q50 20 57 13 L57 15 Q50 23 43 15Z M42 12 Q50 26 58 12" fill="${trim}" stroke="${trim}" stroke-width="2.2" stroke-linejoin="round" opacity=".95"/>`
    + shoulders + mk + crest
    + (!sp.l1 ? '' : (() => { const f1 = Math.max(4, Math.min(9.4, 60 / sp.l1.length)), w1 = Math.min(34, sp.l1.length * f1 * .66), f2 = Math.max(3.4, Math.min(6.2, 44 / Math.max(1, sp.l2.length))), w2 = Math.min(30, sp.l2.length * f2 * .66); return `<g font-family="Arial Black,Arial,sans-serif" font-weight="900" text-anchor="middle" fill="${txt}"><text x="50" y="${sp.l2 ? 57 : 60}" font-size="${f1.toFixed(1)}" textLength="${w1.toFixed(1)}" lengthAdjust="spacingAndGlyphs">${esc(sp.l1)}</text>${sp.l2 ? `<text x="50" y="65" font-size="${f2.toFixed(1)}" opacity=".9" textLength="${w2.toFixed(1)}" lengthAdjust="spacingAndGlyphs">${esc(sp.l2)}</text>` : ''}</g>`; })())
    + `<path d="${SHIRT}" fill="none" stroke="#ffffffcc" stroke-width="2"/></svg>`;
}
