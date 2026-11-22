// HD texture atlas for one player (see REGN in hd_geo.js).  Smooth, un-posterised, painted with real skin / hair / fabric detail.
// Face and hair are evaluated per texel from the head geometry (so features always land exactly on the mesh); the kit is drawn with canvas ops.
import { REGN, AS, GUT, GX, TAU, clamp, sstep, G, lerp, HY, headBase, HAIR, hairline, TORSO_Y0, TORSO_Y1, ARM_Y0, ARM_Y1, LEG_Y0, LEG_Y1 } from './hd_geo.js';
import { playerLook, hash32 } from './humanoid.js';

const hex = h => { const m = /^#?([\da-f]{6})$/i.exec(h || ''); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : [128, 128, 128]; };
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (a, al = 1) => `rgba(${a.map(v => Math.round(clamp(v, 0, 255))).join(',')},${al})`;
const lumA = a => (.299 * a[0] + .587 * a[1] + .114 * a[2]) / 255;
const hsh = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hsh(xi, yi), hsh(xi + 1, yi), u), lerp(hsh(xi, yi + 1), hsh(xi + 1, yi + 1), u), v); };
const pn = (x, y, z, s) => vnoise(x * s + y * s * .37, z * s - y * s * .53) * .6 + vnoise(y * s * 1.1 + x * s * .2, z * s * .8 + x * s * .4) * .4;
function rngH(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const POS = { GK: [1.89, .55], DF: [1.84, .62], MF: [1.78, .42], FW: [1.80, .45] };
export function playerLookHD(p) {
  const L = playerLook(p), r = rngH(hash32('hd' + String(p.data && p.data.id || p.n) + (p.side || 0))), q = r();
  if (L.style === 'short') L.style = q < .30 ? 'short' : q < .48 ? 'slick' : q < .66 ? 'fade' : q < .86 ? 'quiff' : 'curly';
  else if (L.style === 'medium') L.style = q < .5 ? 'medium' : q < .78 ? 'quiff' : 'curly';
  L.lip = r(); L.eyeS = .92 + r() * .16; L.noseS = r(); L.age = r();
  const [hm, bk] = POS[p.role] || POS.MF, n3 = () => (r() + r() + r() - 1.5) / 1.5;            // roughly normal, -1..1
  L.heightM = clamp(hm + n3() * .075, 1.64, 2.03);
  const bulk = clamp(bk + n3() * .42, 0, 1);                                                      // 0 = wiry, 1 = heavy/stocky
  L.height = L.heightM / 1.83; L.build = .95 + .075 * bulk + (L.heightM > 1.9 ? .01 : 0); L.fat = (bulk - .45) * .026; L.bulk = bulk;
  return L;
}

// ---------------------------------------------------------------------------------------------------------------------
// face feature masks: computed once per resolution from the head geometry (position-based -> perfectly seamless)
let FM = null;
function faceMasks(S) {
  if (FM && FM.S === S) return FM;
  const sc = S / 512, w = Math.round(256 * sc), h = Math.round(128 * sc), gut = GUT * sc, gxs = Math.max(1, Math.round(GX * sc)), n = w * h, F = () => new Float32Array(n);
  const M = { S, w, h, ao: F(), hl: F(), eyeW: F(), iris: F(), pupil: F(), lid: F(), brow: F(), lipU: F(), lipL: F(), mline: F(), nost: F(), nfold: F(), cheek: F(), bag: F(), beard: F(), burn: F(), stache: F(), hole: F(), fr: F(), y: F(), sn: F(), cs: F(), nz: F(), xs: F(), rad: F(), ixs: F(), iy: F() };
  for (let py = 0; py < h; py++) { const t = 1 - clamp((py + .5 - gut) / (h - 2 * gut), 0, 1);
    for (let px = 0; px < w; px++) { const i = py * w + px, phi = (px + .5 - gxs) / (w - 2 * gxs) * TAU, b = headBase(phi, t), x = b.x, X = Math.abs(x), dy = b.y - HY, fr = sstep(.05, .55, b.sn);
      M.y[i] = dy; M.xs[i] = x; M.sn[i] = b.sn; M.cs[i] = b.cs; M.fr[i] = fr; M.nz[i] = pn(b.x, b.y, b.z, 260);
      let ao = 1 - .32 * sstep(-.082, -.118, dy) - .10 * sstep(.045, .075, X) * (1 - fr);
      if (fr > 0) {
        const ex = (X - .036) / .0185, ey = dy - .013;
        if (Math.abs(ex) < 1.25) { const eh = .0098 * Math.pow(Math.max(1e-4, 1 - Math.min(1, ex * ex)), .55) + 1e-4, d = Math.abs(ey) / (ey > 0 ? eh : eh * .8), inside = Math.abs(ex) < 1;
          const ew = inside ? sstep(1, .8, d) : 0; M.eyeW[i] = ew * fr;
          const r = Math.hypot(X - .0365, ey * .92); M.rad[i] = r; M.ixs[i] = x - (x < 0 ? -.0365 : .0365); M.iy[i] = ey; M.iris[i] = sstep(.0083, .0072, r) * ew * fr; M.pupil[i] = sstep(.0038, .0030, r) * ew * fr;
          M.lid[i] = fr * ((inside ? sstep(.78, 1, d) * (1 - sstep(1, 1.45, d)) : 0) * (ey > 0 ? 1 : .45) + (ey > 0 ? G(ey - eh - .0045, .0022) * .45 * (inside ? 1 : .5) : 0)); }
        const yb = .037 + .0065 * Math.sin(clamp((X - .010) / .046, 0, 1) * Math.PI * .9) - .0025 * clamp((X - .03) / .03, 0, 1), th = .0068 * (1 - .30 * clamp((X - .012) / .046, 0, 1));
        M.brow[i] = fr * sstep(th, th * .45, Math.abs(dy - yb)) * sstep(.060, .050, X) * sstep(.006, .014, X);
        const eu = Math.pow((dy + .0672) / .0050, 2) + Math.pow(x / .0305, 2), el = Math.pow((dy + .0778) / .0066, 2) + Math.pow(x / .0270, 2);
        M.lipU[i] = fr * sstep(1, .75, eu); M.lipL[i] = fr * sstep(1, .75, el);
        M.mline[i] = fr * G(dy + .0722 + .0012 * (x / .026) * (x / .026), .0008) * sstep(.034, .028, X);
        const nn = Math.pow((X - .0088) / .0045, 2) + Math.pow((dy + .0475) / .0026, 2); M.nost[i] = fr * sstep(1, .55, nn);
        M.nfold[i] = fr * G(X - (.017 + (-.040 - dy) * .45), .0028) * sstep(-.038, -.044, dy) * sstep(-.078, -.070, dy) * .5 + fr * .55 * G(dy + .052, .0055) * G(x, .0155);
        M.cheek[i] = fr * G(X - .047, .017) * G(dy + .030, .015); M.bag[i] = fr * G(X - .034, .012) * G(dy - .0015, .0045);
        M.hl[i] = fr * (.45 * G(dy - .056, .02) * G(x, .034) + .14 * G(x, .006) * G(dy, .022) + .25 * G(X - .047, .012) * G(dy + .028, .01) - .30 * G(X - .0165, .0075) * G(dy + .022, .024));
        ao -= .10 * G(dy - .025, .010) * G(X - .033, .018) * fr;
      }
      M.ao[i] = ao;
      const fb = sstep(-.35, .15, b.sn), hole = sstep(.034, .026, X) * sstep(-.056, -.062, dy) * sstep(-.090, -.083, dy);
      M.hole[i] = hole; M.stache[i] = fr * sstep(.032, .024, X) * sstep(-.047, -.054, dy) * sstep(-.067, -.060, dy);
      const bj = sstep(-.042, -.060, dy), bs = sstep(.050, .062, X) * sstep(.030, .008, dy) * sstep(-.07, -.04, dy), bc = sstep(.034, .046, X) * sstep(-.030, -.050, dy) * sstep(.080, .064, X);
      M.beard[i] = fb * Math.max(bj, bs, bc);
    } }
  return (FM = M);
}
const HM = new Map();
function hairMasks(st, S) {
  const key = st + S, c = HM.get(key); if (c) return c;
  const sc = S / 512, w = Math.round(256 * sc), h = Math.round(128 * sc), gut = GUT * sc, gxs = Math.max(1, Math.round(GX * sc)), n = w * h, A = new Uint8Array(n), Lm = new Float32Array(n);
  for (let py = 0; py < h; py++) { const t = 1 - clamp((py + .5 - gut) / (h - 2 * gut), 0, 1);
    for (let px = 0; px < w; px++) { const i = py * w + px, phi = (px + .5 - gxs) / (w - 2 * gxs) * TAU, b = headBase(phi, t), y = b.y - HY, th = b.th;
      const hl = hairline(st, b.sn, b.cs) + .0032 * (Math.sin(th * 23 + 1) + .5 * Math.sin(th * 41 + 3)) / 1.5 + .0014 * Math.sin(th * 97 + y * 60);
      const p = sstep(hl - .006, hl + .004, y); A[i] = Math.round(p * 255);
      const s1 = (Math.sin(th * 29 + 1.2 + y * 9) + .7 * Math.sin(th * 47 + .4 - y * 13) + .5 * Math.sin(th * 83 + 2.1 + y * 5)) / 2.2;
      let lum;
      if (st === 'afro' || st === 'curly') { const q = pn(b.x, b.y, b.z, 95); lum = .45 + .75 * q * q * 1.6; }
      else lum = .80 + .13 * s1 + .12 * (pn(b.x, b.y, b.z, 210) - .5) + .26 * G(y - .075, .034) * (st === 'slick' ? 1.5 : 1) + (st === 'slick' ? .06 * Math.sin(th * 21) : 0);
      lum *= 1 - .22 * sstep(.025, 0, y - hl);                                                  // darker roots along the hairline
      Lm[i] = lum; } }
  const r = { A, L: Lm, w, h }; HM.set(key, r); return r;
}

// ---------------------------------------------------------------------------------------------------------------------
let BUF = null, SCR = null, WEAVE = null;
const SKIN_DARK = [58, 26, 10];
export function paintPlayerHD(p, kit, decals, S = 512) {
  const L = p.look, gk = p.role === 'GK', K = S / 512;
  if (!SCR || SCR.width !== S) { SCR = document.createElement('canvas'); SCR.width = SCR.height = S; BUF = new Uint8Array(S * S * 4); }
  const c = SCR.getContext('2d', { willReadFrequently: true }); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.scale(K, K); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  const c1 = hex(kit ? kit.c1 : '#cc3333'), c2 = hex(kit ? kit.c2 : '#ffffff'), trim = hex(kit ? kit.trim : '#ffffff');
  const skin = hex(L.skin), shade = mixc(skin, SKIN_DARK, .2), skinDk = mixc(skin, SKIN_DARK, .38), skinLt = mixc(skin, [255, 235, 215], .12);
  const R = n => { const r = REGN[n]; return { x: r[0] + GX, fx: r[0], fw: r[2] - r[0], y: r[1], w: r[2] - r[0] - 2 * GX, h: r[3] - r[1] }; };
  const rowY = (g, v) => g.y + GUT + v * (g.h - 2 * GUT);
  const band = (g, v0, v1, col, al = 1) => { const a = v0 <= 0 ? g.y : rowY(g, v0), b = v1 >= 1 ? g.y + g.h : rowY(g, v1); c.fillStyle = typeof col === 'string' ? col : css(col, al); c.fillRect(g.fx, a, g.fw, Math.max(0, b - a)); };
  const grad = (g, v0, v1, stops) => { const a = v0 <= 0 ? g.y : rowY(g, v0), b = v1 >= 1 ? g.y + g.h : rowY(g, v1), gr = c.createLinearGradient(0, a, 0, b); for (const [t, col, al] of stops) gr.addColorStop(t, css(col, al)); c.fillStyle = gr; c.fillRect(g.fx, a, g.fw, b - a); };
  const vT = y => (TORSO_Y1 - y) / (TORSO_Y1 - TORSO_Y0), vA = y => (ARM_Y1 - y) / (ARM_Y1 - ARM_Y0), vL = y => (LEG_Y1 - y) / (LEG_Y1 - LEG_Y0);
  const lc1 = lumA(c1);
  const shorts = gk ? [20, 22, 28] : (kit && (kit.pattern !== 'solid' || Math.hypot(c1[0] - c2[0], c1[1] - c2[1], c1[2] - c2[2]) > 90)) ? c2 : lc1 > .55 ? [21, 24, 31] : [242, 243, 238];
  const sock = gk ? mixc(c1, [0, 0, 0], .45) : (lc1 > .6 && lumA(c2) < .5 ? c2 : c1), sockTrim = gk ? [221, 221, 221] : trim;
  if (!WEAVE) { const w = document.createElement('canvas'); w.width = w.height = 4; const x = w.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(0, 0, 2, 2); x.fillRect(2, 2, 2, 2); x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(2, 0, 2, 2); x.fillRect(0, 2, 2, 2); WEAVE = c.createPattern(w, 'repeat'); }

  // ---- torso: collar, shirt (+ decals), waistband, shorts
  { const g = R('torso');
    band(g, 0, vT(1.574), trim); band(g, vT(1.574), 1, c1); band(g, vT(.868), vT(.853), mixc(c1, [0, 0, 0], .20));
    if (kit && decals) { const f = decals.frontTex(kit), b = decals.backTex(kit, p.n, p.data && p.data.name), y0 = rowY(g, vT(1.54)), y1 = rowY(g, vT(.85));
      c.save(); c.translate(g.x + g.w / 2, 0); c.scale(-1, 1); c.drawImage(f, 0, 0, f.width, f.height, 0, y0, g.w / 2, y1 - y0); c.restore();
      c.save(); c.translate(g.x + g.w, 0); c.scale(-1, 1); c.drawImage(b, 0, 0, b.width, b.height, 0, y0, g.w / 2, y1 - y0); c.restore(); }
    c.fillStyle = 'rgba(0,0,0,.10)'; for (const x of [g.x, g.x + g.w / 2 - .5, g.x + g.w - 1]) c.fillRect(x, g.y, 1.5, g.h);          // side seams
    c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(g.fx, rowY(g, vT(1.40)), g.fw, 1);                                                          // chest panel line
    c.fillStyle = WEAVE; c.fillRect(g.fx, rowY(g, vT(1.552)), g.fw, rowY(g, 1) - rowY(g, vT(1.552)));
  }
  // ---- arms
  { const g = R('arm'), cuff = gk ? .94 : 1.275;
    band(g, 0, 1, skin);
    band(g, 0, vA(cuff), c1);
    grad(g, vA(1.52), vA(1.40), [[0, [0, 0, 0], .10], [1, [0, 0, 0], 0]]);
    band(g, vA(cuff + .02), vA(cuff - .003), trim);
    if (gk) { const gl = lc1 > .55 ? [232, 83, 43] : [201, 242, 58]; band(g, vA(.933), 1, gl); band(g, vA(.931), vA(.918), [255, 255, 255]); band(g, vA(.918), vA(.908), [17, 17, 17]);
      c.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 1; i < 4; i++) c.fillRect(g.fx, rowY(g, vA(.875 - i * .02)), g.fw, 1); }
    else { grad(g, vA(1.275), vA(1.15), [[0, [0, 0, 0], .16], [1, skin, 0]]); grad(g, vA(1.23), vA(1.16), [[0, skin, 0], [.5, shade, .45], [1, skin, 0]]);   // sleeve shadow + elbow
      band(g, vA(.93), 1, mixc(skin, [255, 225, 205], .10)); c.fillStyle = css(shade, .45); for (const u of [.12, .2, .3, .38]) c.fillRect(g.x + g.w * u, rowY(g, vA(.878)), 1, rowY(g, vA(.80)) - rowY(g, vA(.878))); }  // finger hints
    c.fillStyle = WEAVE; c.fillRect(g.fx, rowY(g, 0), g.fw, rowY(g, vA(cuff)) - rowY(g, 0));
  }
  // ---- legs: shorts, thigh, sock, tape
  { const g = R('leg');
    band(g, 0, vL(.664), shorts); band(g, vL(.690), vL(.664), mixc(shorts, lumA(shorts) > .5 ? [0, 0, 0] : [255, 255, 255], .25));
    c.fillStyle = css(trim, .8); c.fillRect(g.x + g.w * .02, rowY(g, vL(.84)), g.w * .05, rowY(g, vL(.69)) - rowY(g, vL(.84))); c.fillRect(g.x + g.w * .48, rowY(g, vL(.84)), g.w * .05, rowY(g, vL(.69)) - rowY(g, vL(.84)));
    band(g, vL(.664), vL(.468), skin);
    grad(g, vL(.60), vL(.468), [[0, skin, 0], [1, shade, .5]]); grad(g, vL(.664), vL(.60), [[0, [0, 0, 0], .30], [1, skin, 0]]);
    band(g, vL(.468), 1, sock); band(g, vL(.468), vL(.432), sockTrim); band(g, vL(.432), vL(.426), mixc(sock, [0, 0, 0], .25));
    c.fillStyle = css(mixc(sock, [0, 0, 0], .5), .10); for (let x = g.x; x < g.x + g.w; x += 3) c.fillRect(x, rowY(g, vL(.42)), 1, rowY(g, vL(.075)) - rowY(g, vL(.42)));   // sock rib
    band(g, vL(.115), vL(.085), gk ? [200, 200, 200] : [233, 236, 230]); band(g, vL(.085), 1, mixc(sock, [0, 0, 0], .15));
    c.fillStyle = WEAVE; c.fillRect(g.fx, rowY(g, 0), g.fw, rowY(g, vL(.664)) - rowY(g, 0));
  }
  // ---- boots (u: 0..0.5 upper, 0.5..1 sole; v: heel -> toe)
  { const g = R('boot'), [bc, bt] = [hex(L.boot[0]), hex(L.boot[1])], dk = mixc(bc, [0, 0, 0], .35);
    band(g, 0, 1, bc); c.fillStyle = css([26, 26, 29]); c.fillRect(g.x + g.w * .5, g.y, g.w * .5 + GX, g.h);
    c.fillStyle = css(dk); c.fillRect(g.fx, g.y, g.w * .5 + GX, rowY(g, .2) - g.y); c.fillRect(g.fx, rowY(g, .86), g.w * .5 + GX, g.y + g.h - rowY(g, .86));
    c.fillStyle = css(bt); for (const u of [.02, .46]) c.fillRect(g.x + g.w * u, rowY(g, .24), g.w * .05, rowY(g, .72) - rowY(g, .24));   // side stripe
    c.fillStyle = css([245, 245, 245]); for (let v = .34; v < .72; v += .06) c.fillRect(g.x + g.w * .225, rowY(g, v), g.w * .05, 1.2);    // laces
    c.fillStyle = css(mixc(bc, [0, 0, 0], .55), .8); c.fillRect(g.x + g.w * .245, rowY(g, .3), g.w * .01, rowY(g, .74) - rowY(g, .3));
    c.fillStyle = css(bt); c.fillRect(g.x, rowY(g, .0), g.w * .5, 1.5); c.fillRect(g.x + g.w * .5, rowY(g, .0), g.w * .5, 1);
    c.fillStyle = css([200, 200, 200], .65); for (let v = .12; v < .92; v += .1) for (let u = .56; u < .96; u += .09) c.fillRect(g.x + g.w * u, rowY(g, v), 3, 2);   // stud plate
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(g.x + g.w * .5 - 1, g.y, 2, g.h); c.fillRect(g.x, g.y, 1.5, g.h);                    // midsole line
  }
  // ---- neck + ear skin patches
  { const g = R('neck'); band(g, 0, 1, skin); grad(g, 0, .3, [[0, skinDk, .55], [1, skin, 0]]); grad(g, .7, 1, [[0, skin, 0], [1, skinDk, .6]]);
    c.fillStyle = css(shade, .35); c.fillRect(g.x + g.w * .22, g.y, g.w * .06, g.h); c.fillRect(g.x + g.w * .72, g.y, g.w * .06, g.h);
    const e = R('ear'); band(e, 0, 1, skin); const gr = c.createRadialGradient(e.x + e.w * .6, e.y + e.h * .5, 1, e.x + e.w * .6, e.y + e.h * .5, e.w * .45); gr.addColorStop(0, css(skinDk, .85)); gr.addColorStop(1, css(skin, 0)); c.fillStyle = gr; c.fillRect(e.x, e.y, e.w, e.h); }

  // ---- copy the canvas, add fine grain, then paint head + hair straight into the buffer
  const img = c.getImageData(0, 0, S, S).data, d = BUF;
  for (let i = 0, px = 0; i < d.length; i += 4, px++) { const nz = (hsh(px & 511, px >> 9) - .5) * 7; d[i] = clamp(img[i] + nz, 0, 255); d[i + 1] = clamp(img[i + 1] + nz, 0, 255); d[i + 2] = clamp(img[i + 2] + nz, 0, 255); d[i + 3] = 255; }
  const gx = Math.max(1, Math.round(GX * K));
  for (const n of ['torso', 'arm', 'leg', 'boot', 'neck', 'ear']) { const r = REGN[n], xa = Math.round(r[0] * K), xb = Math.round(r[2] * K);
    for (let y = Math.round(r[1] * K); y < Math.round(r[3] * K); y++) for (let j = 0; j < gx; j++) {
      const lo = (y * S + xa + j) * 4, srcL = (y * S + xb - 2 * gx + j) * 4, hi = (y * S + xb - gx + j) * 4, srcR = (y * S + xa + gx + j) * 4;
      for (let k = 0; k < 4; k++) { d[lo + k] = d[srcL + k]; d[hi + k] = d[srcR + k]; } } }
  paintHead(d, S, L, skin, shade, skinDk);
  paintHair(d, S, L);
  return d;
}

function paintHead(d, S, L, skin, shade, skinDk) {
  const M = faceMasks(S), x0 = Math.round(REGN.head[0] * S / 512), y0 = Math.round(REGN.head[1] * S / 512), W = M.w, H = M.h;
  const hair = hex(L.hair), hairDk = mixc(hair, [0, 0, 0], .4), eye = hex(L.eye), st = L.style, bald = st === 'bald';
  const lipC = mixc(skin, [160, 62, 62], .62 + L.lip * .12), blush = mixc(skin, [217, 100, 79], .55), browC = mixc(hair, [10, 8, 6], .62);
  const scalp = bald ? mixc(skin, [255, 240, 225], .06) : mixc(skin, hair, .72), stub = mixc(skin, hairDk, .72);
  const hasHairBelow = st !== 'bald' && st !== 'buzz';
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const i = py * W + px, o = ((y0 + py) * S + x0 + px) * 4, dy = M.y[i];
    let r = skin[0], g = skin[1], b = skin[2];
    const nz = M.nz[i], lo = 1 + (nz - .5) * .07;
    r *= lo; g *= lo; b *= lo;
    const mix = (col, t) => { if (t <= 0) return; t = t > 1 ? 1 : t; r += (col[0] - r) * t; g += (col[1] - g) * t; b += (col[2] - b) * t; };
    const hl = M.hl[i]; if (hl > 0) { r += hl * 16; g += hl * 13; b += hl * 10; }
    mix(blush, M.cheek[i] * .30); mix(blush, M.fr[i] * G(dy + .033, .012) * G(M.xs[i], .013) * .22); mix(skinDk, M.bag[i] * .32 * (.6 + L.age * .6)); mix(skinDk, M.nfold[i] * .55);
    mix(lipC, Math.max(M.lipU[i], M.lipL[i]) * .92); if (M.lipL[i] > 0) { r += M.lipL[i] * 8; g += M.lipL[i] * 5; b += M.lipL[i] * 5; }
    mix([66, 26, 26], M.mline[i] * .85); mix([62, 30, 26], M.nost[i] * .9);
    { const ew = M.eyeW[i], rd = M.rad[i], top = sstep(-.004, .008, M.iy[i]);
      mix(mixc([246, 243, 237], [196, 176, 168], .55 * sstep(.0085, .015, rd) + .35 * top), ew);
      const ir = M.iris[i]; mix(mixc(eye, [0, 0, 0], .55), ir * sstep(.0058, .0075, rd));
      mix(mixc(eye, [255, 240, 210], .22), ir * sstep(.0062, .0032, rd) * .8); mix([8, 8, 8], M.pupil[i]);
      mix([255, 255, 255], ir * G(M.ixs[i] + .0020, .0011) * G(M.iy[i] - .0020, .0011) * 1.4);
      mix([34, 22, 18], M.lid[i] * .8); mix([60, 36, 30], ew * top * .28); }
    mix(browC, M.brow[i] * (.80 + L.brow * .18));
    // facial hair
    const nr = hsh(px * 7 + 3, py * 5 + 1);
    if (L.beard === 'stubble') mix(stub, M.beard[i] * M.hole[i] * 0 + M.beard[i] * (1 - M.hole[i] * .6) * (.3 + .35 * nr));
    else if (L.beard === 'full') { mix(mixc(hair, [0, 0, 0], .1 + nr * .25), M.beard[i] * (1 - M.hole[i]) * .96); }
    else if (L.beard === 'stache') mix(mixc(hair, [0, 0, 0], .12 + nr * .25), M.stache[i] * .92);
    if (L.beard === 'full') mix(mixc(hair, [0, 0, 0], .1 + nr * .25), M.stache[i] * .94);
    // scalp under the hair shell
    if (!bald) { const hl = hairline(st, M.sn[i], M.cs[i]); mix(scalp, sstep(hl - .004, hl + .014, dy)); }
    const ao = M.ao[i]; r *= ao; g *= ao; b *= ao;
    d[o] = r < 0 ? 0 : r > 255 ? 255 : r; d[o + 1] = g < 0 ? 0 : g > 255 ? 255 : g; d[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b; d[o + 3] = 255;
  }
}
function paintHair(d, S, L) {
  const st = L.style, x0 = Math.round(REGN.hair[0] * S / 512), y0 = Math.round(REGN.hair[1] * S / 512);
  if (!HAIR[st]) { const W = Math.round(256 * S / 512), H = Math.round(128 * S / 512); for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const o = ((y0 + py) * S + x0 + px) * 4; d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = 0; } return; }
  const M = hairMasks(st, S), W = M.w, H = M.h, hair = hex(L.hair), skin = hex(L.skin), base = st === 'buzz' ? mixc(hair, skin, .35) : st === 'fade' ? mixc(hair, skin, .15) : hair;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const i = py * W + px, o = ((y0 + py) * S + x0 + px) * 4, l = M.L[i];
    d[o] = clamp(base[0] * l, 0, 255); d[o + 1] = clamp(base[1] * l, 0, 255); d[o + 2] = clamp(base[2] * l, 0, 255); d[o + 3] = M.A[i]; }
}
