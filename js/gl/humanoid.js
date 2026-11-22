// PS1-style footballer: one continuous skinned body (not glued boxes), ~900 triangles, a single 128x256 texture atlas
// per player (face, hair, kit, socks, boots) painted at runtime.  Units are metres, the body faces +Z, +X is the wearer's left.
import { Geo } from './engine.js';
import { mat4, D2R } from './math.js';

export const B = { pelvis: 0, chest: 1, head: 2, uArmL: 3, fArmL: 4, uArmR: 5, fArmR: 6, thighL: 7, shinL: 8, footL: 9, thighR: 10, shinR: 11, footR: 12 };
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11];
export const OFF = [[0, .93, 0], [0, .15, 0], [0, .50, 0], [.205, .40, 0], [0, -.29, 0], [-.205, .40, 0], [0, -.29, 0], [.09, -.03, 0], [0, -.41, 0], [0, -.42, 0], [-.09, -.03, 0], [0, -.41, 0], [0, -.42, 0]];
export const REST = []; for (let i = 0; i < 13; i++) { const p = PARENT[i], o = OFF[i]; REST.push(p < 0 ? o.slice() : [REST[p][0] + o[0], REST[p][1] + o[1], REST[p][2] + o[2]]); }
export const BODY_H = 1.86; // metres from sole to crown (incl. hair cap)

// ---- texture atlas layout (pixels, 128x256)
export const ATW = 128, ATH = 256;
export const REG = {
  JERSEY: [0, 0, 128, 80], SLEEVE: [0, 80, 64, 96], THIGH: [64, 80, 128, 96], HEAD: [0, 96, 128, 128], SOCK: [0, 128, 64, 160], BOOT: [64, 128, 128, 160],
  FARM: [0, 160, 64, 176], HAND: [64, 160, 128, 176], SHORTS: [0, 176, 64, 192], NECK: [64, 176, 96, 192], HAIRCAP: [96, 176, 128, 192]
};

// ---- mesh construction ---------------------------------------------------------------------------------------------
const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), 2 / e);   // super-ellipse (slightly boxy cross sections, PS1 chunkiness)
function addLoft(g, rings, N, box) {
  const base = g.count, K = N + 1;
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    // radial slope for the normal tilt: compare with neighbours that sit at a different position
    let a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)];
    if (a.c[0] === r.c[0] && a.c[1] === r.c[1] && a.c[2] === r.c[2]) a = rings[Math.max(0, i - 2)] || a;
    if (b.c[0] === r.c[0] && b.c[1] === r.c[1] && b.c[2] === r.c[2]) b = rings[Math.min(rings.length - 1, i + 2)] || b;
    const ax = b.c[0] - a.c[0], ay = b.c[1] - a.c[1], az = b.c[2] - a.c[2], al = Math.hypot(ax, ay, az) || 1;
    const rad = q => (Math.hypot(...q.ex) + Math.hypot(...q.ey)) / 2, slope = (rad(b) - rad(a)) / al;
    const exl = Math.hypot(...r.ex), eyl = Math.hypot(...r.ey);
    const reg = r.reg, x0 = reg[0] + .5, x1 = reg[2] - .5, y0 = reg[1] + .5, y1 = reg[3] - .5;
    for (let k = 0; k <= N; k++) {
      const f = k / N, ph = f * Math.PI * 2, cs = Math.cos(ph), sn = Math.sin(ph);
      const ux = pw(cs, box), uy = pw(sn, box);
      const px = r.c[0] + r.ex[0] * ux + r.ey[0] * uy, py = r.c[1] + r.ex[1] * ux + r.ey[1] * uy, pz = r.c[2] + r.ex[2] * ux + r.ey[2] * uy;
      // outward normal of the ellipse + tilt along the loft axis
      let nx = r.ex[0] / exl * cs / exl * 1 + r.ey[0] / eyl * sn / eyl, ny = r.ex[1] / exl * cs / exl + r.ey[1] / eyl * sn / eyl, nz = r.ex[2] / exl * cs / exl + r.ey[2] / eyl * sn / eyl;
      let nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      nx -= ax / al * slope * 1.2; ny -= ay / al * slope * 1.2; nz -= az / al * slope * 1.2; nl = Math.hypot(nx, ny, nz) || 1;
      const u = (x0 + (x1 - x0) * f) / ATW, v = (y0 + (y1 - y0) * r.vt) / ATH, ao = r.ao == null ? 1 : r.ao;
      g.vert(px, py, pz, nx / nl, ny / nl, nz / nl, u, v, ao, ao, ao, r.b[0], r.b[1], r.b[2]);
    }
  }
  // quads between rings; winding fixed by comparing the face normal with the vertex normal
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const a = base + i * K + k, b = a + 1, c = a + K + 1, d = a + K;
      if (rings[i].c[0] === rings[i + 1].c[0] && rings[i].c[1] === rings[i + 1].c[1] && rings[i].c[2] === rings[i + 1].c[2]) continue;
      orient(g, a, b, c, d);
    }
  }
}
function orient(g, a, b, c, d) {
  const V = g.v, P = i => [V[i * 14], V[i * 14 + 1], V[i * 14 + 2]];
  const pa = P(a), pb = P(b), pc = P(c);
  const e1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], e2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const vn = [V[a * 14 + 3] + V[c * 14 + 3], V[a * 14 + 4] + V[c * 14 + 4], V[a * 14 + 5] + V[c * 14 + 5]];
  if (n[0] * vn[0] + n[1] * vn[1] + n[2] * vn[2] >= 0) g.quad(a, b, c, d); else g.quad(a, d, c, b);
}
// close a loft end with a fan; dir = outward direction of the cap
function cap(g, ringIndexStart, N, ring, center, dir, uv) {
  const K = N + 1, c = g.vert(center[0], center[1], center[2], dir[0], dir[1], dir[2], uv[0] / ATW, uv[1] / ATH, ring.ao == null ? 1 : ring.ao, ring.ao == null ? 1 : ring.ao, ring.ao == null ? 1 : ring.ao, ring.b[0], ring.b[1], ring.b[2]);
  for (let k = 0; k < N; k++) {
    const a = ringIndexStart + k, b = a + 1, V = g.v, P = i => [V[i * 14], V[i * 14 + 1], V[i * 14 + 2]];
    const pa = P(a), pb = P(b), pc = P(c), e1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], e2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] >= 0) g.tri(a, b, c); else g.tri(a, c, b);
  }
}
const R = (y, rx, rz, reg, vt, b, o = {}) => ({ c: [o.cx || 0, y, o.cz || 0], ex: [rx, 0, 0], ey: [0, 0, rz], reg, vt, b, ao: o.ao });

export function buildBodyGeo() {
  const g = new Geo();
  const J = REG.JERSEY, S = REG.SHORTS, H = REG.HEAD, NK = REG.NECK, SL = REG.SLEEVE, FA = REG.FARM, HA = REG.HAND, TH = REG.THIGH, SO = REG.SOCK, BO = REG.BOOT;
  const jv = y => (1.54 - y) / .64;
  // ---- torso (neck -> collar -> shoulders -> waist -> hips -> shorts)
  let rings = [
    R(1.625, .05, .052, NK, 0, [2, 2, 1]), R(1.575, .056, .058, NK, .7, [1, 2, .45]), R(1.545, .092, .074, NK, 1, [1, 1, 1]),
    R(1.545, .092, .074, J, 0, [1, 1, 1]), R(1.52, .15, .092, J, jv(1.52), [1, 1, 1]), R(1.465, .19, .108, J, jv(1.465), [1, 1, 1]),
    R(1.37, .187, .115, J, jv(1.37), [1, 1, 1]), R(1.24, .172, .105, J, jv(1.24), [1, 1, 1], { ao: .96 }), R(1.1, .158, .098, J, jv(1.1), [1, 0, .55], { ao: .92 }),
    R(.98, .17, .104, J, jv(.98), [0, 0, 1], { ao: .9 }), R(.9, .172, .106, J, 1, [0, 0, 1], { ao: .88 }),
    R(.9, .174, .108, S, 0, [0, 0, 1], { ao: .88 }), R(.82, .176, .11, S, .6, [0, 0, 1], { ao: .8 }), R(.78, .165, .105, S, 1, [0, 0, 1], { ao: .7 })];
  let s0 = g.count; addLoft(g, rings, 12, 2.5);
  cap(g, s0 + (rings.length - 1) * 13, 12, rings[rings.length - 1], [0, .77, 0], [0, -1, 0], [REG.SHORTS[0] + 8, REG.SHORTS[1] + 8]);
  // ---- head
  const hv = y => (1.835 - y) / .235, hz = .012;
  rings = [R(1.605, .058, .066, H, 1, [2, 2, 1], { cz: hz, ao: .8 }), R(1.64, .08, .09, H, hv(1.64), [2, 2, 1], { cz: hz, ao: .94 }), R(1.68, .089, .099, H, hv(1.68), [2, 2, 1], { cz: hz }),
    R(1.725, .093, .103, H, hv(1.725), [2, 2, 1], { cz: hz }), R(1.775, .093, .101, H, hv(1.775), [2, 2, 1], { cz: hz }), R(1.82, .081, .09, H, hv(1.82), [2, 2, 1], { cz: hz }),
    R(1.845, .046, .05, H, 0, [2, 2, 1], { cz: hz })];
  s0 = g.count; addLoft(g, rings, 12, 2.3);
  cap(g, s0, 12, rings[0], [0, 1.598, hz], [0, -1, 0], [REG.NECK[0] + 4, REG.NECK[1] + 8]);
  cap(g, s0 + (rings.length - 1) * 13, 12, rings[rings.length - 1], [0, 1.865, hz], [0, 1, 0], [REG.HAIRCAP[0] + 8, REG.HAIRCAP[1] + 8]);
  // ---- arms (left = +X; the right arm is a mirror with the other bone ids)
  for (const [sx, ub, fb] of [[1, B.uArmL, B.fArmL], [-1, B.uArmR, B.fArmR]]) {
    const X = .205 * sx, av = y => (1.54 - y) / .34;
    const ar = (y, r, reg, vt, b, o = {}) => ({ c: [X, y, 0], ex: [r, 0, 0], ey: [0, 0, r * .96], reg, vt, b, ao: o.ao });
    const hand = (y, rx, rz, vt, b) => ({ c: [X, y, 0], ex: [rx, 0, 0], ey: [0, 0, rz], reg: HA, vt, b });
    rings = [ar(1.545, .064, SL, 0, [1, ub, 1]), ar(1.5, .062, SL, av(1.5), [1, ub, .75]), ar(1.44, .054, SL, av(1.44), [1, ub, .25]), ar(1.34, .048, SL, av(1.34), [ub, ub, 1]),
      ar(1.2, .042, SL, 1, [ub, fb, .5]), ar(1.2, .042, FA, 0, [ub, fb, .5]), ar(1.08, .041, FA, .5, [fb, fb, 1]), ar(.955, .031, FA, 1, [fb, fb, 1]),
      hand(.955, .031, .0298, 0, [fb, fb, 1]), hand(.9, .046, .021, .45, [fb, fb, 1]), hand(.85, .042, .02, .8, [fb, fb, 1]), hand(.815, .028, .017, 1, [fb, fb, 1])];
    s0 = g.count; addLoft(g, rings, 8, 2.2);
    cap(g, s0, 8, rings[0], [X, 1.56, 0], [0, 1, 0], [SL[0] + 4, SL[1] + 2]);
    cap(g, s0 + (rings.length - 1) * 9, 8, rings[rings.length - 1], [X, .8, .004], [0, -1, 0], [HA[0] + 4, HA[1] + 4]);
  }
  // ---- legs
  for (const [sx, tb, sb, fb] of [[1, B.thighL, B.shinL, B.footL], [-1, B.thighR, B.shinR, B.footR]]) {
    const X = .09 * sx, tv = y => (.95 - y) / .46, sv = y => (.49 - y) / .42;
    const lr = (y, rx, rz, reg, vt, b, o = {}) => ({ c: [X, y, 0], ex: [rx, 0, 0], ey: [0, 0, rz], reg, vt, b, ao: o.ao });
    rings = [lr(.93, .105, .1, TH, 0, [0, tb, 1]), lr(.86, .102, .1, TH, tv(.86), [0, tb, .5]), lr(.78, .094, .094, TH, tv(.78), [tb, tb, 1]), lr(.66, .085, .088, TH, tv(.66), [tb, tb, 1]),
      lr(.56, .075, .078, TH, tv(.56), [tb, tb, 1]), lr(.49, .066, .07, TH, 1, [tb, sb, .5]),
      lr(.49, .066, .07, SO, 0, [tb, sb, .5]), lr(.40, .067, .076, SO, sv(.40), [sb, sb, 1]), lr(.27, .057, .062, SO, sv(.27), [sb, sb, 1]), lr(.15, .046, .05, SO, sv(.15), [sb, sb, 1]),
      lr(.085, .047, .05, SO, 1, [sb, fb, .5])];
    s0 = g.count; addLoft(g, rings, 8, 2.4);
    // boot: loft along +Z
    const fr = (z, y, rx, ry, vt, b) => ({ c: [X, y, z], ex: [rx, 0, 0], ey: [0, ry, 0], reg: BO, vt, b });
    const foot = [fr(-.075, .066, .042, .058, 0, [fb, fb, 1]), fr(.01, .062, .05, .062, .22, [fb, fb, 1]), fr(.11, .045, .052, .045, .5, [fb, fb, 1]), fr(.21, .033, .05, .033, .8, [fb, fb, 1]), fr(.268, .03, .037, .028, 1, [fb, fb, 1])];
    s0 = g.count; addLoft(g, foot, 8, 2.2);
    cap(g, s0, 8, foot[0], [X, .066, -.082], [0, 0, -1], [BO[0] + 4, BO[1] + 2]);
    cap(g, s0 + (foot.length - 1) * 9, 8, foot[foot.length - 1], [X, .03, .282], [0, 0, 1], [BO[0] + 4, BO[1] + 30]);
  }
  return g;
}

// ---- skeleton -----------------------------------------------------------------------------------------------------
// key points used to rest the body on the ground whatever the pose is (feet, knees, hips, back, head, hands...)
export const KEYS = [[B.footL, 0, -.07, .27, 0], [B.footL, 0, -.07, -.07, 0], [B.footR, 0, -.07, .27, 0], [B.footR, 0, -.07, -.07, 0], [B.shinL, 0, 0, .02, .07], [B.shinR, 0, 0, .02, .07],
  [B.pelvis, 0, -.04, -.04, .1], [B.chest, 0, .12, -.03, .13], [B.head, 0, .14, 0, .1], [B.uArmL, 0, 0, 0, .06], [B.uArmR, 0, 0, 0, .06], [B.fArmL, 0, 0, 0, .05], [B.fArmR, 0, 0, 0, .05],
  [B.fArmL, 0, -.3, 0, .05], [B.fArmR, 0, -.3, 0, .05], [B.thighL, 0, -.2, 0, .08], [B.thighR, 0, -.2, 0, .08]];
const tA = mat4.create(), tB = mat4.create(), tC = mat4.create(), tD = mat4.create(), tE = mat4.create();
function limb(o, fwd, abd, twist, sideSign) { // Rz(abd) * Rx(-fwd) * Ry(twist)
  mat4.rotZ(tA, abd * sideSign * D2R); mat4.rotX(tB, -fwd * D2R); mat4.mul(tC, tA, tB); mat4.rotY(tD, twist * D2R); mat4.mul(o, tC, tD);
}
export class Rig {
  constructor() { this.W = Array.from({ length: 13 }, () => mat4.create()); this.L = mat4.create(); this.R = mat4.create(); }
  // T: pose object (degrees).  out: Float32Array(13*16) skinning matrices
  solve(T, out) {
    const W = this.W, L = this.L, Rm = this.R;
    const loc = (b, fwd, abd, twist, side) => { limb(Rm, fwd, abd, twist, side); const o = OFF[b]; L.set(Rm); L[12] = o[0]; L[13] = o[1]; L[14] = o[2]; };
    // pelvis: Ry(yaw) * Rz(-roll) * Rx(pitch)
    mat4.rotX(tA, T.rp * D2R); mat4.rotZ(tB, -T.rr * D2R); mat4.mul(tC, tB, tA); mat4.rotY(tD, T.ry * D2R); mat4.mul(W[0], tD, tC); W[0][12] = 0; W[0][13] = OFF[0][1]; W[0][14] = T.fz;
    const spine = () => { mat4.rotX(tA, T.sp * D2R); mat4.rotZ(tB, -T.sr * D2R); mat4.mul(tC, tB, tA); mat4.rotY(tD, T.sy * D2R); mat4.mul(Rm, tD, tC); L.set(Rm); L[12] = OFF[1][0]; L[13] = OFF[1][1]; L[14] = 0; };
    spine(); mat4.mul(W[1], W[0], L);
    mat4.rotX(tA, T.hp * D2R); mat4.rotZ(tB, -T.hr * D2R); mat4.mul(tC, tB, tA); mat4.rotY(tD, T.hy * D2R); mat4.mul(Rm, tD, tC); L.set(Rm); L[12] = 0; L[13] = OFF[2][1]; L[14] = 0; mat4.mul(W[2], W[1], L);
    loc(B.uArmL, T.alf, T.ala, T.alt, 1); mat4.mul(W[3], W[1], L);
    loc(B.fArmL, T.ale, 0, 0, 1); mat4.mul(W[4], W[3], L);
    loc(B.uArmR, T.arf, T.ara, T.art, -1); mat4.mul(W[5], W[1], L);
    loc(B.fArmR, T.are, 0, 0, -1); mat4.mul(W[6], W[5], L);
    loc(B.thighL, T.llf, T.lla, 0, 1); mat4.mul(W[7], W[0], L);
    loc(B.shinL, -T.llk, 0, 0, 1); mat4.mul(W[8], W[7], L);
    loc(B.footL, T.llt, 0, 0, 1); mat4.mul(W[9], W[8], L);
    loc(B.thighR, T.lrf, T.lra, 0, -1); mat4.mul(W[10], W[0], L);
    loc(B.shinR, -T.lrk, 0, 0, -1); mat4.mul(W[11], W[10], L);
    loc(B.footR, T.lrt, 0, 0, -1); mat4.mul(W[12], W[11], L);
    // rest on the ground: lowest key point touches y = 0 (plus the pose's explicit lift for jumps)
    let low = 1e9;
    for (const [b, x, y, z, r] of KEYS) { const m = W[b], py = m[1] * x + m[5] * y + m[9] * z + m[13] - r; if (py < low) low = py; }
    const shift = -low + (T.y || 0);
    for (let b = 0; b < 13; b++) {
      const m = W[b], r = REST[b], o = b * 16;
      for (let i = 0; i < 16; i++) out[o + i] = m[i];
      out[o + 12] = m[12] - (m[0] * r[0] + m[4] * r[1] + m[8] * r[2]);
      out[o + 13] = m[13] - (m[1] * r[0] + m[5] * r[1] + m[9] * r[2]) + shift;
      out[o + 14] = m[14] - (m[2] * r[0] + m[6] * r[1] + m[10] * r[2]);
    }
    return shift;
  }
  // world position of a point in a bone (for the camera/ball logic, e.g. head height)
  headTop(out) { return out[B.head * 16 + 13] + REST[B.head][1] + .26; }
}

// ---- texture painting ---------------------------------------------------------------------------------------------
export function hash32(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const SKINS = ['#f3cfae', '#ecc09a', '#e0a97d', '#cf9462', '#b7763f', '#9a5f33', '#7a4727', '#5a3320'];
const HAIRS = ['#14100d', '#241911', '#3b2616', '#5a3a1e', '#7b5a2a', '#b99647', '#d8c079', '#8a3b1d', '#3d3d3f', '#c9c4bb'];
const STYLES = ['buzz', 'short', 'short', 'short', 'medium', 'long', 'bald', 'afro', 'buzz', 'medium'];
const BOOTS = [['#111317', '#d9d9d9'], ['#f2f2f0', '#222'], ['#e0561f', '#111'], ['#1f66d1', '#eee'], ['#d8f23a', '#111'], ['#111317', '#e33'], ['#c9c9c9', '#111']];
const mixHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const p = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return (.299 * p[0] + .587 * p[1] + .114 * p[2]) / 255; };

export function playerLook(p) {
  const r = rng(hash32(String(p.data && p.data.id || p.n) + (p.side || 0)));
  const skin = SKINS[Math.min(SKINS.length - 1, Math.floor(Math.pow(r(), 1.25) * SKINS.length))];
  const hair = HAIRS[Math.floor(r() * HAIRS.length)], style = STYLES[Math.floor(r() * STYLES.length)];
  const L = { skin, hair: lum(skin) < .42 && r() < .85 ? HAIRS[Math.floor(r() * 3)] : hair, style, beard: r() < .22 ? (r() < .5 ? 'full' : 'stubble') : r() < .12 ? 'stache' : 'none', brow: r(),
    eye: ['#2a1d12', '#3b2a1a', '#2f4f6f', '#3f6b45', '#1a1a1a'][Math.floor(r() * 5)], boot: BOOTS[Math.floor(r() * BOOTS.length)], build: .94 + r() * .12, height: .95 + r() * .1, foot: r() < .22 ? 'L' : 'R', mouth: r() };
  const o = p.data && p.data.look; // override per pemain dari data/players.json: {s:kulit 0-7, h:rambut 0-9, st:gaya, b:jenggot}
  if (o) { if (SKINS[o.s]) L.skin = SKINS[o.s]; if (HAIRS[o.h]) L.hair = HAIRS[o.h]; if (o.st) L.style = o.st; if (o.b) L.beard = o.b; }
  return L;
}
export function paintPlayer(cv, p, kit, decals) {
  const c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingEnabled = false; c.clearRect(0, 0, ATW, ATH);
  const L = p.look, gk = p.role === 'GK', c1 = kit ? kit.c1 : '#c33', c2 = kit ? kit.c2 : '#fff', trim = kit ? kit.trim : '#fff';
  const rect = (reg, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(reg[0] + x, reg[1] + y, w, h); };
  const fill = (reg, col) => { c.fillStyle = col; c.fillRect(reg[0], reg[1], reg[2] - reg[0], reg[3] - reg[1]); };
  const shade = mixHex(L.skin, '#3a1a0a', .2), skinDk = mixHex(L.skin, '#2a1208', .35);
  // jersey: pattern + crest/sponsor from the 2D decal system, drawn mirrored so it reads correctly around the body
  fill(REG.JERSEY, c1);
  if (kit && decals) {
    const f = decals.frontTex(kit), b = decals.backTex(kit, p.n, p.data && p.data.name);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium';
    c.save(); c.translate(64, 0); c.scale(-1, 1); c.drawImage(f, 0, 0, f.width, f.height, 0, 0, 64, 80); c.restore();
    c.save(); c.translate(128, 0); c.scale(-1, 1); c.drawImage(b, 0, 0, b.width, b.height, 0, 0, 64, 80); c.restore();
    c.imageSmoothingEnabled = false;
  }
  // under-arm / side shading column on both sides of the shirt
  c.fillStyle = 'rgba(0,0,0,.14)'; for (const x of [0, 1, 63, 64, 65, 126, 127]) c.fillRect(x, 0, 1, 80);
  // sleeves (short for outfield, long for keepers), cuff trim
  fill(REG.SLEEVE, gk ? c1 : c1);
  if (!gk) { rect(REG.SLEEVE, trim, 0, 9, 64, 1); rect(REG.SLEEVE, L.skin, 0, 10, 64, 6); rect(REG.SLEEVE, shade, 0, 15, 64, 1); } else { rect(REG.SLEEVE, trim, 0, 15, 64, 1); }
  // forearm + hands
  fill(REG.FARM, gk ? c1 : L.skin); if (gk) { rect(REG.FARM, trim, 0, 14, 64, 2) } else { rect(REG.FARM, shade, 0, 0, 64, 1); rect(REG.FARM, shade, 0, 14, 64, 2) }
  fill(REG.HAND, L.skin);
  if (gk) { const gl = lum(c1) > .55 ? '#e8532b' : '#c9f23a'; fill(REG.HAND, gl); rect(REG.HAND, '#fff', 0, 4, 64, 1); rect(REG.HAND, '#111', 0, 12, 64, 1); } else rect(REG.HAND, shade, 0, 10, 64, 6);
  // shorts + thighs
  const lc1 = lum(c1), shorts = gk ? '#14161c' : (kit && kit.pattern !== 'solid' || (kit && Math.hypot(...[1, 3, 5].map(i => parseInt(c1.slice(i, i + 2), 16) - parseInt(c2.slice(i, i + 2), 16))) > 90)) ? c2 : lc1 > .55 ? '#15181f' : '#f2f3ee';
  fill(REG.SHORTS, shorts); rect(REG.SHORTS, mixHex(shorts, '#000', .25), 0, 0, 64, 1);
  fill(REG.THIGH, L.skin); rect(REG.THIGH, shorts, 0, 0, 64, 9); rect(REG.THIGH, mixHex(shorts, lum(shorts) > .5 ? '#000' : '#fff', .35), 0, 9, 64, 1); rect(REG.THIGH, shade, 0, 15, 64, 1);
  rect(REG.THIGH, mixHex(shorts, '#000', .18), 0, 0, 3, 9); rect(REG.THIGH, mixHex(shorts, '#000', .18), 30, 0, 4, 9); rect(REG.THIGH, mixHex(shorts, '#000', .18), 61, 0, 3, 9);
  // socks (turn-down band, stripe) + boots
  const sock = gk ? mixHex(c1, '#000', .45) : (lc1 > .6 && c2 && lum(c2) < .5 ? c2 : c1), sockTrim = gk ? '#ddd' : trim;
  fill(REG.SOCK, sock); rect(REG.SOCK, L.skin, 0, 0, 64, 5); rect(REG.SOCK, shade, 0, 4, 64, 1); rect(REG.SOCK, sockTrim, 0, 5, 64, 2); rect(REG.SOCK, mixHex(sock, '#000', .2), 0, 7, 64, 1);
  rect(REG.SOCK, '#e9ece6', 0, 24, 64, 6); rect(REG.SOCK, '#bfc3bc', 0, 28, 64, 1); rect(REG.SOCK, mixHex(sock, '#000', .3), 0, 31, 64, 1); // shin guard tape near the ankle
  const [bc, bt] = L.boot; fill(REG.BOOT, bc); rect(REG.BOOT, '#1a1a1d', 36, 0, 22, 32); rect(REG.BOOT, bt, 0, 0, 64, 2); rect(REG.BOOT, bt, 12, 8, 1, 16); rect(REG.BOOT, bt, 19, 8, 1, 16);
  for (let y = 9; y < 23; y += 3) rect(REG.BOOT, '#f3f3f3', 13, y, 6, 1); rect(REG.BOOT, bt, 0, 29, 64, 1);
  // neck + hair cap
  fill(REG.NECK, L.skin); rect(REG.NECK, shade, 0, 8, 32, 8); fill(REG.HAIRCAP, L.style === 'bald' ? L.skin : L.hair);
  // ---- head strip 128x32: skin, ears, hair styles, face at the front (x ~ 32)
  const H = REG.HEAD; fill(H, L.skin);
  rect(H, shade, 0, 26, 128, 6); rect(H, skinDk, 0, 30, 128, 2);                              // jaw / neck shading
  for (const ex of [124, 60]) { rect(H, L.skin, ex, 14, 8, 8); rect(H, skinDk, ex + 1, 15, 1, 6); rect(H, shade, ex + 3, 16, 3, 4); } // ears (left side wraps the seam)
  rect(H, L.skin, 0, 14, 4, 8);
  const hair = L.hair, hairDk = mixHex(hair, '#000', .35), st = L.style;
  const band = (y0, y1, x0 = 0, x1 = 128) => { c.fillStyle = hair; c.fillRect(H[0] + x0, H[1] + y0, x1 - x0, y1 - y0); };
  if (st === 'buzz') { band(0, 5); c.fillStyle = mixHex(hair, L.skin, .55); c.fillRect(H[0] + 20, H[1] + 4, 24, 2); c.fillRect(H[0] + 0, H[1] + 5, 128, 3); c.fillStyle = hair; band(0, 4); }
  else if (st === 'short') { band(0, 6); band(6, 11, 52, 128); band(6, 11, 0, 14); band(6, 12, 76, 118); c.fillStyle = hair; c.fillRect(H[0] + 22, H[1] + 6, 4, 2); c.fillRect(H[0] + 38, H[1] + 6, 4, 2); }
  else if (st === 'medium') { band(0, 7); band(7, 17, 70, 128); band(7, 17, 0, 12); band(7, 12, 12, 70); c.fillStyle = L.skin; c.fillRect(H[0] + 24, H[1] + 7, 16, 1); c.fillStyle = hair; c.fillRect(H[0] + 22, H[1] + 6, 5, 3); c.fillRect(H[0] + 37, H[1] + 6, 5, 3); }
  else if (st === 'long') { band(0, 8); band(8, 32, 70, 128); band(8, 28, 0, 14); band(8, 24, 52, 70); band(8, 13, 14, 52); }
  else if (st === 'afro') { band(0, 11); band(11, 20, 70, 128); band(11, 20, 0, 12); band(11, 14, 12, 70); c.fillStyle = hairDk; for (let i = 0; i < 40; i++) c.fillRect(H[0] + (i * 37) % 128, H[1] + (i * 11) % 14, 1, 1); }
  if (st !== 'bald' && st !== 'afro') { c.fillStyle = hairDk; for (let i = 0; i < 24; i++) c.fillRect(H[0] + (i * 29) % 128, H[1] + (i * 7) % 6, 2, 1); }
  // face (centre x=32): brows, eyes, nose, mouth, optional facial hair
  const fx = H[0] + 32, fy = H[1];
  c.fillStyle = mixHex(L.skin, '#fff', .12); c.fillRect(fx - 8, fy + 14, 16, 2);                  // forehead highlight / nose bridge
  c.fillStyle = L.brow > .6 ? hair : hairDk; c.fillRect(fx - 8, fy + 10, 5, 1); c.fillRect(fx + 3, fy + 10, 5, 1); if (L.brow > .8) { c.fillRect(fx - 8, fy + 9, 3, 1); c.fillRect(fx + 5, fy + 9, 3, 1); }
  for (const ex of [-7, 3]) { c.fillStyle = '#f4f1ea'; c.fillRect(fx + ex, fy + 13, 5, 2); c.fillStyle = L.eye; c.fillRect(fx + ex + 1, fy + 13, 2, 2); c.fillStyle = '#0a0a0a'; c.fillRect(fx + ex + 1, fy + 14, 1, 1); c.fillStyle = shade; c.fillRect(fx + ex, fy + 15, 5, 1); }
  c.fillStyle = skinDk; c.fillRect(fx - 1, fy + 15, 2, 4); c.fillRect(fx - 2, fy + 19, 4, 1); c.fillStyle = shade; c.fillRect(fx - 3, fy + 18, 1, 1); c.fillRect(fx + 2, fy + 18, 1, 1);
  c.fillStyle = '#8a3a30'; c.fillRect(fx - 3, fy + 22, 6, 1); c.fillStyle = mixHex(L.skin, '#c05a50', .45); c.fillRect(fx - 2, fy + 23, 4, 1); if (L.mouth > .75) { c.fillStyle = '#f1efe8'; c.fillRect(fx - 2, fy + 22, 4, 1); }
  if (L.beard === 'full') { c.fillStyle = hair; c.fillRect(fx - 14, fy + 20, 28, 12); c.fillRect(fx - 16, fy + 14, 3, 12); c.fillRect(fx + 13, fy + 14, 3, 12); c.fillStyle = '#8a3a30'; c.fillRect(fx - 3, fy + 22, 6, 1); }
  else if (L.beard === 'stubble') { c.fillStyle = mixHex(L.skin, hair, .35); c.fillRect(fx - 13, fy + 19, 26, 13); c.fillStyle = '#8a3a30'; c.fillRect(fx - 3, fy + 22, 6, 1); }
  else if (L.beard === 'stache') { c.fillStyle = hair; c.fillRect(fx - 5, fy + 20, 10, 2); }
  // cheek blush + eye bags for a bit of character
  c.fillStyle = mixHex(L.skin, '#d9644f', .25); c.fillRect(fx - 11, fy + 17, 4, 2); c.fillRect(fx + 7, fy + 17, 4, 2);
  // PS1 palette crunch: 5 bits per channel
  const img = c.getImageData(0, 0, ATW, ATH), d = img.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i] & 0xf8 | d[i] >> 5; d[i + 1] = d[i + 1] & 0xf8 | d[i + 1] >> 5; d[i + 2] = d[i + 2] & 0xf8 | d[i + 2] >> 5; d[i + 3] = d[i + 3] > 127 ? 255 : 0; }
  c.putImageData(img, 0, 0); return cv;
}
