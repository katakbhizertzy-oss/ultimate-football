// Jersey decals (v5): crest, sponsor, kit-maker mark, shoulder stripes, collar, new patterns, and back name + number.
// Textures are drawn once per kit (front) / per player (back) in a 64x80 design space, then mapped onto each sprite's chest
// parallelogram at screen resolution by AnimationStateMachine.draw (see tools/gen_sprites_v5.py for the torso map).
import { makerMark, ink, mix } from '../kit.js';
const W = 64, H = 80;
const paths = {};
const crests = new Map();
function crestImg(url, bump) {
  if (!url) return null;
  let e = crests.get(url);
  if (!e) { e = { img: new Image(), ok: false }; e.img.onload = () => { e.ok = true; bump(); }; e.img.onerror = () => { e.err = true; }; e.img.src = url; crests.set(url, e); }
  return e.ok ? e.img : null;
}
export class KitDecals {
  constructor(quality = 'Medium') { this.front = new Map(); this.back = new Map(); this.ver = 0; this.setQuality(quality); }
  setQuality(q) { this.k = { Low: .7, Medium: 1, High: 1.35 }[q] || 1; this.front.clear(); this.back.clear(); }
  _bump() { this.ver++; this.front.clear(); this.back.clear(); }
  _canvas() { const c = document.createElement('canvas'); c.width = Math.round(W * this.k); c.height = Math.round(H * this.k); const x = c.getContext('2d'); x.scale(this.k, this.k); x.imageSmoothingQuality = 'high'; return [c, x]; }
  _base(x, d) {
    const { c1, c2, pattern: p } = d;
    if (p === 'solid') return;
    x.fillStyle = c1; x.fillRect(0, 0, W, H);
    x.fillStyle = c2;
    if (p === 'stripes') { for (let i = 0; i < 9; i++) if (i % 2) x.fillRect(i * 7 - 3, 0, 7, H); }
    else if (p === 'hoops') { for (let y = 8; y < H; y += 20) x.fillRect(0, y, W, 10); }
    else if (p === 'halves') x.fillRect(W / 2, 0, W / 2, H);
    else if (p === 'vband') x.fillRect(W / 2 - 9, 0, 18, H);
    else if (p === 'sleeves') return;
    else if (p === 'sash') { x.beginPath(); x.moveTo(10, 0); x.lineTo(26, 0); x.lineTo(W, 62); x.lineTo(W, H); x.lineTo(46, H); x.closePath(); x.fill(); }
    else if (p === 'chevron') { for (let i = 0; i < 2; i++) { const y = 30 + i * 17; x.globalAlpha = i ? .65 : 1; x.beginPath(); x.moveTo(6, y); x.lineTo(32, y + 16); x.lineTo(58, y); x.lineTo(58, y + 8); x.lineTo(32, y + 24); x.lineTo(6, y + 8); x.closePath(); x.fill(); x.globalAlpha = 1; } }
    else if (p === 'pinstripe') { x.globalAlpha = .55; for (let i = 5; i < W; i += 5) x.fillRect(i, 0, 1, H); x.globalAlpha = 1; }
    else if (p === 'band') x.fillRect(0, 28, W, 24);
    else if (p === 'gradient') { const g = x.createLinearGradient(0, 12, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    else if (p === 'checker') { x.globalAlpha = .35; for (let r = 2; r < 10; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 0) x.fillRect(c * 8, r * 8, 8, 8); x.globalAlpha = 1; }
  }
  _maker(x, d, cx, cy, s, col) {
    const m = makerMark(d.maker); if (!m) return;
    x.save(); x.fillStyle = col;
    if (m.path) { const P = paths[d.maker] || (paths[d.maker] = new Path2D(m.path)); const k = s / 10 * (m.w > 11 ? .75 : 1); x.translate(cx - (m.w * k) / 2, cy - s / 2); x.scale(k, k); x.fill(P, 'evenodd'); }
    else { x.font = `900 ${Math.max(3.2, s * .62)}px "Arial Black",Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(m.text, cx, cy); }
    x.restore();
  }
  _shoulders(x, d) {
    x.fillStyle = d.trim;
    for (const [sx, dir] of [[3, 1], [61, -1]]) for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(sx, 8 + i * 6); x.lineTo(sx + dir * 9, 12 + i * 6); x.lineTo(sx + dir * 9, 14.4 + i * 6); x.lineTo(sx, 10.4 + i * 6); x.closePath(); x.fill(); }
  }
  _collar(x, d, back) {
    x.strokeStyle = d.trim; x.lineWidth = 3.4; x.lineJoin = 'round'; x.beginPath();
    if (back) { x.moveTo(22, 4); x.quadraticCurveTo(32, 12, 42, 4); } else { x.moveTo(22, 3); x.lineTo(32, 16); x.lineTo(42, 3); }
    x.stroke();
    x.fillStyle = d.trim; x.globalAlpha = .9; x.fillRect(8, 70, 48, 6); x.globalAlpha = 1;
  }
  _fit(x, text, maxW, size, weight = 900) { x.font = `${weight} ${size}px "Arial Black",Arial,sans-serif`; let s = size; while (x.measureText(text).width > maxW && s > 3) { s -= .5; x.font = `${weight} ${s}px "Arial Black",Arial,sans-serif`; } return s; }
  _finish(x) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
  frontTex(d) {
    const cr = crestImg(d.badge, () => this._bump());
    const key = d.key + (cr ? '|c' : '');
    let t = this.front.get(key); if (t) return t;
    const [c, x] = this._canvas();
    this._base(x, d); this._shoulders(x, d); this._collar(x, d, false);
    // maker mark (viewer-left chest) and crest (viewer-right chest)
    this._maker(x, d, 19, 23, 8, d.ink);
    if (cr) { const h = 13.5, w = Math.min(11, h * cr.naturalWidth / cr.naturalHeight); x.drawImage(cr, 45 - w / 2, 23 - h / 2, w, h); }
    else { x.fillStyle = d.c2; x.strokeStyle = d.ink; x.lineWidth = 1; x.beginPath(); x.arc(45, 23, 5, 0, 7); x.fill(); x.stroke(); }
    // sponsor
    const needsPanel = ['stripes', 'hoops', 'halves', 'sash', 'vband'].includes(d.pattern) && !!d.sponsor.l1;
    const bg = d.pattern === 'band' ? d.c2 : d.c1, col = ink(bg);
    if (needsPanel) { x.fillStyle = d.c1; x.beginPath(); x.roundRect ? x.roundRect(11, 32, 42, 19, 2) : x.rect(11, 32, 42, 19); x.fill(); }
    const sp = d.sponsor; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (!sp.l1) { /* no verified sponsor: plain chest, nothing invented */ }
    else if (sp.l2) { this._fit(x, sp.l1, 36, 11); x.fillText(sp.l1, 32, 38.5); this._fit(x, sp.l2, 30, 7); x.globalAlpha = .9; x.fillText(sp.l2, 32, 46.5); x.globalAlpha = 1; }
    else { this._fit(x, sp.l1, 36, 12); x.fillText(sp.l1, 32, 41); }
    this._finish(x); this.front.set(key, c); return c;
  }
  backTex(d, num, name) {
    const key = d.key + '|' + num + '|' + name;
    let t = this.back.get(key); if (t) return t;
    const [c, x] = this._canvas();
    this._base(x, d); this._shoulders(x, d); this._collar(x, d, true);
    const bg = d.pattern === 'band' || d.pattern === 'halves' ? d.c1 : d.c1, col = ink(bg);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const nm = String(name || '').toUpperCase().replace(/^PEMAIN\s*/, '').slice(0, 10);
    if (nm && !/^\d+$/.test(nm)) { x.fillStyle = col; this._fit(x, nm, 40, 7); x.fillText(nm, 32, 19); }
    const n = String(num); x.font = `900 30px "Arial Black",Arial,sans-serif`; const s = this._fit(x, n, 34, 31);
    x.lineWidth = 1.6; x.strokeStyle = col === '#ffffff' ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.35)'; x.strokeText(n, 32, 40); x.fillStyle = col; x.fillText(n, 32, 40);
    this._maker(x, d, 32, 61, 6, col);
    this._finish(x); this.back.set(key, c); return c;
  }
}
