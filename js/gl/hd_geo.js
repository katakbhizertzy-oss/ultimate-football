// HD footballer geometry (PS3-era fidelity).  Same 13-bone skeleton as humanoid.js, so every existing pose/animation still works.
// - body = smooth lofted surfaces (torso, neck, arms+hands, legs, boots) with anatomical cross sections and finite-difference normals
// - head = sculpted ellipsoid (nose, brow, cheekbones, lips, chin, jaw taper) + ears
// - hair = separate shell meshes generated FROM the head surface (offset outward along the normal), so hair can never clip through the skull
// Units are metres; the body faces +Z and +X is the wearer's left.  All parts share one atlas (see hd_paint.js, REGN).
import { Geo } from './engine.js';
import { B } from './humanoid.js';

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const G = (x, s) => Math.exp(-x * x / (2 * s * s));
export const lerp = (a, b, t) => a + (b - a) * t;
const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), 2 / e);

// ---- atlas layout (pixels in a 512x512 reference; scaled for other sizes) ----------------------------------------
export const AS = 512, GUT = 3, GX = 2;
export const REGN = { head: [0, 0, 256, 128], hair: [256, 0, 512, 128], torso: [0, 128, 512, 320], arm: [0, 320, 256, 448], leg: [256, 320, 512, 448], boot: [0, 448, 256, 512], neck: [256, 448, 384, 512], ear: [384, 448, 448, 512] };
const uvOf = (name, u, v) => { const r = REGN[name]; return [(r[0] + GX + u * (r[2] - r[0] - 2 * GX)) / AS, (r[1] + GUT + v * (r[3] - r[1] - 2 * GUT)) / AS]; };

// ---- monotone cubic curve through keys [[s, v1, v2..]] (ascending s) --------------------------------------------
function makeCurve(keys) {
  const n = keys.length, m = keys[0].length - 1, T = [];
  for (let c = 1; c <= m; c++) {
    const d = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][c] - keys[i][c]) / (keys[i + 1][0] - keys[i][0]));
    const t = [d[0]]; for (let i = 1; i < n - 1; i++) t.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2); t.push(d[n - 2]);
    for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { t[i] = t[i + 1] = 0; continue; } const a = t[i] / d[i], b = t[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * d[i]; t[i + 1] = k * b * d[i]; } }
    T.push(t);
  }
  return s => {
    let i = 0; while (i < n - 2 && s > keys[i + 1][0]) i++;
    const x0 = keys[i][0], h = keys[i + 1][0] - x0, u = clamp((s - x0) / h), u2 = u * u, u3 = u2 * u;
    const a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = -2 * u3 + 3 * u2, d = u3 - u2;
    return T.map((t, k) => a * keys[i][k + 1] + b * h * t[i] + c * keys[i + 1][k + 1] + d * h * t[i + 1]);
  };
}

// ---- grid -> mesh (smooth normals from the grid, outward orientation, winding) -----------------------------------
// grid[i][k] = { p:[x,y,z], u, v, b:[b0,b1,w], ao }, k = 0..C (k = C repeats k = 0 for the UV seam)
function emit(g, grid) {
  const R = grid.length, C = grid[0].length - 1;
  const P = (i, k) => grid[i][((k % C) + C) % C].p;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const N = grid.map(() => new Array(C));
  const deg = grid.map(() => new Array(C).fill(false));
  for (let i = 0; i < R; i++) for (let k = 0; k < C; k++) {
    let a = Math.max(0, i - 1), b = Math.min(R - 1, i + 1);
    let di = sub(P(b, k), P(a, k)); if (len(di) < 1e-6) { a = Math.max(0, i - 2); b = Math.min(R - 1, i + 2); di = sub(P(b, k), P(a, k)); }
    const dk = sub(P(i, k + 1), P(i, k - 1)); const n = cross(di, dk), l = len(n);
    if (l < 1e-9) { deg[i][k] = true; N[i][k] = [0, 0, 0]; } else N[i][k] = [n[0] / l, n[1] / l, n[2] / l];
  }
  // orientation vote: normals should point away from the ring centre
  let vote = 0;
  for (let i = 0; i < R; i++) { const c = [0, 0, 0]; for (let k = 0; k < C; k++) { const p = P(i, k); c[0] += p[0] / C; c[1] += p[1] / C; c[2] += p[2] / C; }
    for (let k = 0; k < C; k++) if (!deg[i][k]) { const d = sub(P(i, k), c); vote += N[i][k][0] * d[0] + N[i][k][1] * d[1] + N[i][k][2] * d[2]; } }
  const flip = vote < 0 ? -1 : 1;
  for (let i = 0; i < R; i++) for (let k = 0; k < C; k++) if (!deg[i][k]) N[i][k] = N[i][k].map(v => v * flip);
  // pole rows: average the neighbouring row
  for (let i = 0; i < R; i++) { let any = false; for (let k = 0; k < C; k++) if (deg[i][k]) any = true; if (!any) continue;
    const j = i === 0 ? 1 : i === R - 1 ? R - 2 : (deg[i - 1][0] ? i + 1 : i - 1), s = [0, 0, 0];
    for (let k = 0; k < C; k++) { const n = N[j][k]; s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; }
    const l = len(s) || 1; for (let k = 0; k < C; k++) if (deg[i][k]) N[i][k] = [s[0] / l, s[1] / l, s[2] / l]; }
  const base = g.count;
  for (let i = 0; i < R; i++) for (let k = 0; k <= C; k++) { const q = grid[i][k], n = N[i][k % C], ao = q.ao == null ? 1 : q.ao;
    g.vert(q.p[0], q.p[1], q.p[2], n[0], n[1], n[2], q.u, q.v, ao, ao, ao, q.b[0], q.b[1], q.b[2]); }
  const K = C + 1;
  for (let i = 0; i < R - 1; i++) for (let k = 0; k < C; k++) {
    const a = base + i * K + k, b = a + 1, c = a + K + 1, d = a + K;
    const tri = (x, y, z) => { const px = g.v.slice(x * 14, x * 14 + 3), py = g.v.slice(y * 14, y * 14 + 3), pz = g.v.slice(z * 14, z * 14 + 3);
      const f = cross(sub(py, px), sub(pz, px)); if (len(f) < 1e-12) return;
      const nn = [0, 1, 2].map(j => g.v[x * 14 + 3 + j] + g.v[y * 14 + 3 + j] + g.v[z * 14 + 3 + j]);
      if (f[0] * nn[0] + f[1] * nn[1] + f[2] * nn[2] >= 0) g.tri(x, y, z); else g.tri(x, z, y); };
    tri(a, b, c); tri(a, c, d);
  }
}

// ---- torso (shirt + shorts waist) --------------------------------------------------------------------------------
const TORSO = makeCurve([[.825, .130, .095, .090, 2.0], [.832, .210, .130, .124, 2.2], [.85, .212, .132, .126, 2.2], [.865, .214, .132, .126, 2.3], [.90, .190, .118, .110, 2.4], [.96, .172, .110, .100, 2.5], [1.03, .158, .104, .092, 2.5],
  [1.10, .150, .100, .088, 2.5], [1.20, .170, .108, .096, 2.5], [1.30, .196, .122, .106, 2.4], [1.38, .214, .130, .112, 2.3], [1.45, .208, .120, .106, 2.2], [1.49, .198, .106, .098, 2.1],
  [1.52, .176, .094, .092, 2.0], [1.545, .122, .082, .082, 2.0], [1.562, .075, .067, .067, 2.0], [1.575, .059, .060, .060, 2.0]]);
export const TORSO_Y0 = .825, TORSO_Y1 = 1.575;
function torsoGrid(R, C) {
  const grid = [], ys = [.825, .832, .845, .858]; for (let i = 0; i < R - 4; i++) ys.push(lerp(.874, TORSO_Y1, i / (R - 5)));
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i], [rx, rzf, rzb, e] = TORSO(y), row = [];
    const wr = .0030 * G(y - 1.12, .16) + .0030 * G(y - .90, .05);                         // loose-fabric folds around the waist
    for (let k = 0; k <= C; k++) {
      const th = TAU * k / C, c = Math.cos(th), s = Math.sin(th);
      let x = rx * pw(c, e), z = (s >= 0 ? rzf : rzb) * pw(s, e);
      const ax = Math.abs(x);
      if (s > 0) z += .013 * G(y - 1.385, .05) * G(ax - .075, .045) * s;                       // pecs
      else z -= .008 * G(y - 1.40, .07) * G(ax - .07, .06) * -s;                               // shoulder blades
      const f = 1 + wr * (Math.sin(th * 6 + y * 33 + 1.7) + .6 * Math.sin(th * 11 - y * 25)) ;
      x *= f; z *= f;
      const w = sstep(.98, 1.18, y), b = y < .98 ? [0, 0, 1] : y < 1.18 ? [1, 0, w] : [1, 1, 1];
      const ao = (1 - .13 * sstep(.95, .76, y)) * (1 - .1 * sstep(.8, 1, Math.abs(c)) * G(y - 1.37, .09));
      row.push({ p: [x, y, z], u: uvOf('torso', k / C, (TORSO_Y1 - y) / (TORSO_Y1 - TORSO_Y0))[0], v: uvOf('torso', 0, (TORSO_Y1 - y) / (TORSO_Y1 - TORSO_Y0))[1], b, ao });
    }
    grid.push(row);
  }
  return grid;
}

// ---- neck (head bone, blended to the chest at the base) ------------------------------------------------------------
const NECK = makeCurve([[1.48, .068, .070, 0], [1.56, .064, .066, .002], [1.62, .061, .063, .006], [1.67, .060, .062, .008], [1.705, .048, .050, .010], [1.72, .030, .030, .010]]);
function neckGrid(R, C) {
  const grid = [], y0 = 1.48, y1 = 1.72;
  for (let i = 0; i < R; i++) {
    const y = lerp(y0, y1, i / (R - 1)), [rx, rz, cz] = NECK(y), row = [];
    for (let k = 0; k <= C; k++) { const th = TAU * k / C, uv = uvOf('neck', k / C, (y1 - y) / (y1 - y0));
      row.push({ p: [rx * Math.cos(th), y, cz + rz * Math.sin(th) * (Math.sin(th) < 0 ? .92 : 1)], u: uv[0], v: uv[1], b: [1, 2, 1 - sstep(1.52, 1.64, y)], ao: .72 + .28 * sstep(1.5, 1.64, y) }); }
    grid.push(row);
  }
  return grid;
}

// ---- head ----------------------------------------------------------------------------------------------------------
export const HY = 1.716, HZ = .020, HRX = .085, HRY = .113, HRZ = .098, A_FACE = .55;
export const thetaOf = phi => phi + A_FACE * Math.cos(phi);           // columns are denser around the face (phi = pi/2) -> more texels and triangles where it matters
// base ellipsoid (with jaw taper) before facial features; t = 0 chin underside .. 1 crown
export function headBase(phi, t) {
  const th = thetaOf(phi), al = Math.PI * t - Math.PI / 2, ca = Math.cos(al), sa = Math.sin(al), y = HY + HRY * sa;
  const tj = clamp((HY - .012 - y) / .101), f = 1 - .15 * tj * tj * (3 - 2 * tj), sn = Math.sin(th);
  const zs = sn >= 0 ? 1 : 1 - .28 * tj;
  return { x: HRX * ca * Math.cos(th) * f, y, z: HZ + HRZ * ca * sn * zs, th, sn, cs: Math.cos(th) };
}
function faceDz(x, y, fr) {
  if (fr <= 0) return 0; const X = Math.abs(x), dy = y - HY;
  return fr * (.027 * G(dy + .030, .022) * G(x, .0155) + .007 * G(dy - .004, .018) * G(x, .012)                      // nose body + bridge
    + .009 * G(dy + .046, .010) * G(X - .018, .0085)                                                                     // nostril wings
    + .009 * G(dy - .034, .011) * G(X, .050)                                                                            // brow ridge
    - .009 * G(dy - .016, .012) * G(X - .033, .014)                                                                     // eye sockets
    + .006 * G(dy + .036, .028) * G(X - .046, .022)                                                                     // cheekbones
    + .008 * G(dy + .067, .008) * G(x, .024) - .004 * G(dy + .0715, .0022) * G(x, .025)                                 // lips + mouth groove
    + .020 * G(dy + .103, .022) * G(x, .034));                                                                          // chin
}
export function headPt(phi, t) {
  const b = headBase(phi, t), fr = sstep(.15, .65, b.sn);
  const HS = 1.07, q = [b.x, b.y, b.z + faceDz(b.x, b.y, fr)];
  return { ...b, p: [q[0] * HS, 1.60 + (q[1] - 1.60) * HS, q[2] * HS], fr };
}
function headGrid(R, C, r0 = 0) {
  const grid = [];
  for (let i = r0; i <= R; i++) { const t = i / R, row = [];
    for (let k = 0; k <= C; k++) { const phi = TAU * k / C, h = headPt(phi, t), uv = uvOf('head', k / C, 1 - t);
      row.push({ p: h.p, u: uv[0], v: uv[1], b: [2, 2, 1], ao: 1 }); }
    grid.push(row); }
  return grid;
}
function earGrids(R, C) {
  const out = [];
  for (const sx of [1, -1]) { const grid = [];
    for (let i = 0; i < R; i++) { const a = Math.PI * i / (R - 1) - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), row = [];
      for (let k = 0; k <= C; k++) { const th = TAU * k / C, c = Math.cos(th), s = Math.sin(th);
        let ex = .0065 * ca * c, ey = .027 * sa, ez = .017 * ca * s * (1 - .15 * sa);
        ex *= 1 + .5 * G(ey, .014) * G(ez + .002, .008) * (c < 0 ? -1.4 : 1);                                         // inner concha dent / outer helix rim
        ey += 0; const tilt = .22 * ey;                                                                               // ears lean slightly outward at the top
        const uv = uvOf('ear', k / C, i / (R - 1));
        row.push({ p: [sx * (.0775 + ex * sx * sx + tilt) * 1.07 + sx * .004, 1.60 + (HY - .008 + ey - 1.60) * 1.07, (HZ - .012 + ez) * 1.07], u: uv[0], v: uv[1], b: [2, 2, 1], ao: 1 }); }
      grid.push(row); }
    out.push(grid); }
  return out;
}

// ---- arms (with hands) ----------------------------------------------------------------------------------------------
const ARM = makeCurve([[.770, .004, .006, 2.4], [.785, .013, .025, 2.4], [.810, .021, .041, 2.4], [.840, .025, .050, 2.4], [.870, .026, .049, 2.4], [.905, .027, .040, 2.3], [.930, .030, .031, 2.1],
  [.960, .033, .033, 2.1], [1.05, .043, .043, 2.1], [1.13, .048, .049, 2.1], [1.19, .045, .047, 2.1], [1.23, .049, .050, 2.1], [1.30, .055, .056, 2.1], [1.38, .061, .061, 2.1], [1.44, .064, .063, 2.1],
  [1.48, .061, .060, 2.1], [1.52, .050, .050, 2.1], [1.545, .028, .030, 2.1]]);
export const ARM_Y0 = .770, ARM_Y1 = 1.545;
function armGrid(R, C, sx) {
  const grid = [], ub = sx > 0 ? B.uArmL : B.uArmR, fb = sx > 0 ? B.fArmL : B.fArmR;
  for (let i = 0; i < R; i++) {
    const y = lerp(ARM_Y1, ARM_Y0, i / (R - 1)), [rx, rz, e] = ARM(y), row = [], cxo = -(.030 * sstep(1.22, 1.47, y) + .010 * (1 - sstep(1.51, 1.47, y)));
    const cw = sstep(1.36, 1.53, y), fw = sstep(1.24, 1.14, y);
    const b = y > 1.36 ? [1, ub, cw] : y > 1.24 ? [ub, ub, 1] : [fb, ub, fw];
    for (let k = 0; k <= C; k++) { const th = TAU * k / C, c = Math.cos(th), s = Math.sin(th), isHand = y < .93;
      let x = rx * pw(c, e), z = rz * pw(s, e) * (isHand ? 1 : 1);
      if (y > 1.3 && y < 1.5 && s < 0) z *= 1; if (y > 1.28 && y < 1.46 && s > 0) z += .004 * G(y - 1.38, .05) * s;     // biceps
      const uv = uvOf('arm', k / C, (ARM_Y1 - y) / (ARM_Y1 - ARM_Y0));
      row.push({ p: [sx * (.205 + cxo) + x, y, z], u: uv[0], v: uv[1], b, ao: 1 - .1 * sstep(1.2, 1.1, y) * (s < 0 ? 0 : 0) }); }
    grid.push(row);
  }
  return grid;
}

// ---- legs ---------------------------------------------------------------------------------------------------------------
const LEG = makeCurve([[.055, .030, .030, .030, 2.1], [.075, .033, .034, .034, 2.1], [.110, .034, .036, .036, 2.1], [.170, .040, .041, .044, 2.1], [.250, .049, .050, .060, 2.1], [.320, .056, .056, .075, 2.1],
  [.370, .058, .058, .072, 2.1], [.430, .059, .062, .066, 2.1], [.470, .062, .066, .066, 2.1], [.500, .067, .071, .068, 2.2], [.560, .080, .085, .079, 2.2], [.640, .094, .099, .091, 2.2],
  [.656, .092, .098, .090, 2.2], [.670, .118, .122, .116, 3.0], [.720, .121, .124, .118, 3.0], [.800, .114, .118, .112, 3.0], [.860, .090, .098, .092, 2.6], [.900, .072, .082, .076, 2.3], [.935, .054, .062, .058, 2.2]]);
export const LEG_Y0 = .055, LEG_Y1 = .935;
function legGrid(R, C, sx) {
  const grid = [], tb = sx > 0 ? B.thighL : B.thighR, sb = sx > 0 ? B.shinL : B.shinR, fb = sx > 0 ? B.footL : B.footR;
  const ys = []; for (let i = 0; i < R - 2; i++) ys.push(lerp(LEG_Y1, LEG_Y0, i / (R - 3))); ys.push(.668, .657); ys.sort((a, b) => b - a);
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i], [rx, rzf, rzb, e] = LEG(y), row = [];
    const b = y > .8 ? [0, tb, 1 - sstep(.935, .80, y)] : y > .54 ? [tb, tb, 1] : y > .44 ? [sb, tb, sstep(.54, .44, y)] : y > .12 ? [sb, sb, 1] : [fb, sb, sstep(.12, .07, y)];
    const wr = .0014 * G(y - .24, .1) + .0035 * G(y - .76, .09);                                                                                      // sock wrinkles
    for (let k = 0; k <= C; k++) { const th = TAU * k / C, c = Math.cos(th), s = Math.sin(th), ax = Math.abs(c);
      let x = rx * pw(c, e), z = (s >= 0 ? rzf : rzb) * pw(s, e);
      if (s > 0) z += .007 * G(y - .30, .07) * G(x, .03) * s + .006 * G(y - .56, .06) * G(x + sx * .015, .05) * s;     // shin crest + quadriceps
      if (c * sx > 0) x += sx * .004 * G(y - .56, .1) * ax;                                                              // outer thigh
      const f = 1 + wr * Math.sin(th * 9 + y * 40); x *= f; z *= f;
      const uv = uvOf('leg', k / C, (LEG_Y1 - y) / (LEG_Y1 - LEG_Y0));
      row.push({ p: [sx * .09 + x, y, z], u: uv[0], v: uv[1], b, ao: 1 - .12 * sstep(.9, .78, y) }); }
    grid.push(row);
  }
  return grid;
}
const BS = 1.06, BOOT0 = makeCurve([[-.091, .002, .002, .050], [-.088, .020, .030, .050], [-.075, .036, .050, .062], [-.050, .043, .062, .068], [-.010, .045, .062, .068], [.030, .048, .052, .058], [.080, .052, .040, .047],
  [.130, .054, .034, .040], [.190, .054, .029, .035], [.240, .047, .026, .031], [.275, .034, .021, .027], [.290, .018, .012, .022], [.297, .002, .002, .022]]);
const BOOT = z => { const r = BOOT0(z / BS); return [r[0] * 1.08, r[1] * 1.10, r[2] * 1.06]; };
function bootGrid(R, C, sx) {
  const grid = [], fb = sx > 0 ? B.footL : B.footR, z0 = -.091 * BS, z1 = .297 * BS;
  for (let i = 0; i < R; i++) {
    const z = lerp(z0, z1, i / (R - 1)), [hx, hy, cy] = BOOT(z), row = [];
    for (let k = 0; k <= C; k++) { const th = TAU * k / C, uv = uvOf('boot', k / C, (z - z0) / (z1 - z0));
      const s = Math.sin(th); let y = cy + hy * pw(s, 2.5); if (s < 0 && y < .004) y = .004;
      row.push({ p: [sx * .09 + hx * pw(Math.cos(th), 2.4), y, z], u: uv[0], v: uv[1], b: [fb, fb, 1], ao: s < 0 ? .7 : 1 }); }
    grid.push(row);
  }
  return grid;
}

// ---- hair ---------------------------------------------------------------------------------------------------------------
// Each style: hairline height (relative to the head centre) at the front / sides / back, shell thickness (base + extra towards the crown), and a lowest row.
export const HAIR = {
  buzz:  { front: .058, side: .026, back: -.012, h: .0045, top: .0015, low: -.03 },
  fade:  { front: .068, side: .064, back: .048, h: .008, top: .016, low: .02, part: .010, fq: .010 },
  short: { front: .074, side: .030, back: -.018, h: .009, top: .014, low: -.04, part: .014 },
  slick: { front: .086, side: .036, back: -.022, h: .010, top: .016, low: -.04 },
  quiff: { front: .092, side: .040, back: -.010, h: .010, top: .018, low: -.03, fq: .026 },
  curly: { front: .076, side: .030, back: -.020, h: .018, top: .020, low: -.04 },
  medium: { front: .072, side: .016, back: -.040, h: .013, top: .026, low: -.07, part: .016 },
  long:  { front: .060, side: -.035, back: -.098, h: .020, top: .020, back2: .030, low: -.105, part: .012 },
  afro:  { front: .056, side: -.012, back: -.050, h: .040, top: .030, low: -.07 },
};
export function hairline(st, sn, cs) { // hairline y offset for a surface direction (sn = sin theta: +front / -back)
  const H = HAIR[st] || HAIR.short, wf = sstep(.2, 1, sn), wb = sstep(.2, 1, -sn);
  return H.side + (H.front - H.side) * wf + (H.back - H.side) * wb + (H.part || 0) * cs * wf + (H.front > .05 && H.h > .004 ? .011 * G(Math.abs(cs) - .58, .17) * wf * sstep(.45, .8, sn) : 0);   // receding temples
}
function hairGrid(st, R, C) {
  const H = HAIR[st], r0 = Math.max(0, Math.floor(R * clamp((HY + H.low - (HY - HRY)) / (2 * HRY))) - 1), grid = [];
  for (let i = r0; i <= R; i++) { const t = i / R, row = [];
    for (let k = 0; k <= C; k++) { const phi = TAU * k / C, h = headPt(phi, t), y = h.y - HY;
      const nx = h.p[0] / (HRX * HRX), ny = (h.p[1] - HY) / (HRY * HRY), nz = (h.p[2] - HZ) / (HRZ * HRZ), nl = Math.hypot(nx, ny, nz) || 1;
      const hl = hairline(st, h.sn, h.cs), k1 = sstep(0, .055, y - hl);
      let th = H.h + (H.fq || 0) * sstep(.25, 1, h.sn) * sstep(.04, .10, y) + H.top * sstep(.02, .11, y) + (H.back2 || 0) * sstep(.2, 1, -h.sn) * sstep(.05, -.07, y) + .006 * sstep(.25, .8, Math.abs(h.cs)) * (H.top > .01 ? 1 : 0);
      th = Math.max(.004, th * (.30 + .70 * k1)); if (h.sn > .3 && y < hl - .01) th = .004;
      const uv = uvOf('hair', k / C, 1 - t);
      row.push({ p: [h.p[0] + nx / nl * th, h.p[1] + ny / nl * th, h.p[2] + nz / nl * th], u: uv[0], v: uv[1], b: [2, 2, 1], ao: .86 + .14 * sstep(-.03, .1, y) }); }
    grid.push(row); }
  return grid;
}

// ---- public builders ------------------------------------------------------------------------------------------------------
// detail: 1 (High) .. ~.5 (Low)
const dd = (n, D, min) => Math.max(min, Math.round(n * D));
const ev = n => n + (n & 1);

// Fine player silhouette pass: individual fingers and moulded boot studs.
// These are skinned to the existing forearm/foot bones and use the original skin/boot atlas.
function detailTube(g, a, b, radius, bone, region, u0, u1, v0, v1, sides = 8) {
  const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2], ll=Math.hypot(dx,dy,dz)||1;
  const ux=dx/ll, uy=dy/ll, uz=dz/ll;
  let rx=uz, ry=0, rz=-ux, rl=Math.hypot(rx,rz)||1; rx/=rl; rz/=rl;
  const sx=uy*rz, sy=uz*rx-ux*rz, sz=-uy*rx;
  const rows=[];
  for(let j=0;j<4;j++){
    const t=j/3, rr=radius*(j===0?.72:j===3?.62:1), row=[];
    for(let k=0;k<=sides;k++){
      const q=k/sides*Math.PI*2, co=Math.cos(q), si=Math.sin(q);
      const pos=[a[0]+dx*t+(rx*co+sx*si)*rr,a[1]+dy*t+(ry*co+sy*si)*rr,a[2]+dz*t+(rz*co+sz*si)*rr];
      const uv=uvOf(region,u0+(u1-u0)*k/sides,v0+(v1-v0)*t);
      row.push({p:pos,u:uv[0],v:uv[1],b:[bone,bone,1],ao:.92});
    } rows.push(row);
  } emit(g,rows);
}
function playerDetailGeo() {
  const g=new Geo();
  for(const sx of [1,-1]) {
    const fb=sx>0?B.fArmL:B.fArmR, foot=sx>0?B.footL:B.footR;
    // Four naturally splayed fingers and a thumb, extending from the palm.
    const fingers=[
      [[.205,.835,.008],[.205,.785,.015],.009],
      [[.222,.838,.009],[.225,.780,.017],.009],
      [[.239,.840,.007],[.243,.787,.013],.008],
      [[.253,.842,.003],[.258,.796,.008],.007],
      [[.195,.875,.014],[.174,.842,.030],.010]
    ];
    for(let i=0;i<fingers.length;i++){
      const [aa,bb,r]=fingers[i], a=[sx*aa[0],aa[1],aa[2]], b=[sx*bb[0],bb[1],bb[2]];
      detailTube(g,a,b,r,fb,'arm',.02+i*.045,.06+i*.045,.90,.995,7);
    }
    // Small outsole studs: three rows, attached to each boot bone.
    for(const z of [-.055,.005,.065,.125,.185]) for(const side of [-1,1]) {
      const x=sx*.09+side*.025, y=.006, zz=z;
      const base=g.count, r=.0065, h=.009;
      for(let j=0;j<6;j++) { const a=j/6*Math.PI*2; const uv=uvOf('boot',.15+j*.11,.90);
        g.vert(x+Math.cos(a)*r,y,zz+Math.sin(a)*r,0,-1,0,uv[0],uv[1],1,1,1,foot,foot,1);
      }
      const uv=uvOf('boot',.55,.90), top=g.vert(x,y-h,zz,0,-1,0,uv[0],uv[1],1,1,1,foot,foot,1);
      for(let j=0;j<6;j++) g.tri(base+j,base+(j+1)%6,top);
    }
  }
  return g;
}

export function buildBodyGeoHD(D = 1) {
  const g = new Geo();
  emit(g, torsoGrid(dd(44, D, 18), ev(dd(30, D, 14))));
  emit(g, neckGrid(dd(9, D, 5), ev(dd(18, D, 10))));
  const hr = dd(34, D, 16), hc = ev(dd(40, D, 20)); emit(g, headGrid(hr, hc));
  for (const e of earGrids(dd(9, D, 6), ev(dd(10, D, 8)))) emit(g, e);
  for (const sx of [1, -1]) emit(g, armGrid(dd(40, D, 20), ev(dd(18, D, 10)), sx));
  for (const sx of [1, -1]) emit(g, legGrid(dd(46, D, 22), ev(dd(20, D, 12)), sx));
  for (const sx of [1, -1]) emit(g, bootGrid(dd(26, D, 14), ev(dd(22, D, 12)), sx));
  const detail = playerDetailGeo();
  const offset = g.count; g.v.push(...detail.v); g.i.push(...detail.i.map(i => i + offset));
  return g;
}
export function buildHairGeoHD(style, D = 1) {
  if (!HAIR[style]) return null;
  const g = new Geo(), hr = dd(34, D, 16), hc = ev(dd(40, D, 20));
  emit(g, hairGrid(style, hr, hc)); return g;
}
export const HEAD_GRID = D => ({ rows: dd(34, D, 16), cols: ev(dd(40, D, 20)) });
