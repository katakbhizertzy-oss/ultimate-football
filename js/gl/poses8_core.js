// v8 animation registry + building blocks.  Every new animation is  def(name, meta, fn):
//   meta: d = seconds, loop, pri (state-machine priority), c = ball-contact phase, touches = dribble touch phases, stride, next,
//         lying (ends on the ground -> get-up), getup, fade (cross-fade seconds), ball {d,l,a} = ball offset while dribbling,
//         foot = mirror the pose for left-footed players, cat = group (for tests / docs), gk = goalkeeper-only.
//   fn(T, t, ctx, meta): fills the pose T for phase t (loops) or progress t in 0..1 (one-shots).
import { TAU, clamp, lerp, sm, ks, mirror } from './pmath.js';
import { GAIT, gait } from './gait.js';
export const V8 = {};
export function def(name, m, fn) { if (V8[name]) throw new Error('duplicate v8 animation ' + name); V8[name] = { m: Object.assign({ pri: 7, loop: false }, m), fn }; }
export function poseV8(T, name, t, ctx) {
  const s = V8[name]; s.fn(T, t, ctx || {}, s.m);
  if (s.m.foot && ctx && ctx.foot === 'L') mirror(T);
  return T;
}
// channel helpers --------------------------------------------------------------------------------------------------
export const set = (T, t, o) => { for (const k in o) T[k] = ks(t, o[k]); };
export const add = (T, t, o) => { for (const k in o) T[k] += ks(t, o[k]); };
export const WIN = [0, 0, .18, 1, .82, 1, 1, 0];                    // override window: blend an authored pose over the running base and back
export const over = (T, t, w, o) => { const q = ks(t, w || WIN); for (const k in o) T[k] = lerp(T[k], ks(t, o[k]), q); };
export const bump = (t, c, w) => { let d = t - c; d -= Math.round(d); const x = 1 - (d / w) * (d / w); return x > 0 ? x * x : 0; };   // periodic smooth pulse
export const run = (T, g, t, cyc, ctx) => gait(T, t * TAU * cyc, typeof g === 'string' ? GAIT[g] : g, ctx);
export const arc = (t, a, b) => Math.sin(Math.PI * clamp((t - a) / (b - a), 0, 1));                   // 0 -> 1 -> 0 between a and b
export const ease = (t, a, b) => sm((t - a) / (b - a));
export const stance = (T, k = 8, lean = 4) => { T.llk = T.lrk = k; T.sp = lean; T.llf = -1; T.lrf = 1; };
export { TAU, clamp, lerp, sm, ks, GAIT, gait };

// A full-body kick with the RIGHT foot (mirrored for left-footed players).  One model for every pass / shot / clearance:
//   wind-up (back swing, plant foot steps in) -> strike on phase c -> follow-through -> recover.  Parameters:
//   b back swing, f thigh at contact, kb knee at back swing, kh knee at contact, ft foot pitch, sw hip abduction swing (curl),
//   ln / lb trunk pitch at contact / back swing, tw trunk twist, out arm spread, roll trunk roll, hop plant-foot hop, jump airborne height,
//   pk / pf plant-knee / plant-thigh, head, fz body step into the ball (m), fol follow-through gain, lean sideways trunk lean, tf follow-through thigh
export function kick2(T, t, c, o) {
  c = clamp(c || .45, .2, .8);
  const tb = c * .55, tf = c + (1 - c) * .35, b = o.b == null ? 40 : o.b, f = o.f == null ? 52 : o.f, kb = o.kb == null ? 76 : o.kb, kh = o.kh == null ? 30 : o.kh;
  const ft = o.ft == null ? -30 : o.ft, sw = o.sw || 0, ln = o.ln == null ? 8 : o.ln, lb = o.lb == null ? -4 : o.lb, tw = o.tw == null ? 1 : o.tw, out = o.out == null ? 38 : o.out;
  const pk = o.pk == null ? 26 : o.pk, pf = o.pf == null ? 12 : o.pf, hd = o.head == null ? 16 : o.head, fz = o.fz == null ? .3 : o.fz, fol = o.fol == null ? 1.22 : o.fol;
  T.lrf = ks(t, [0, 0, tb, -b, c, f, tf, f * fol, .9, f * .4, 1, 0]);
  T.lrk = ks(t, [0, 3, tb * .6, 20 + kb * .4, tb, kb, c, kh, tf, kh + 16, 1, 3]);
  T.lra = ks(t, [0, 3, tb, 3, c, 3 + sw * .7, tf, 3 + sw * 1.5, 1, 3]);
  T.lrt = ks(t, [0, 0, tb, -18, c, ft, tf, ft - 8, 1, 0]);
  T.llf = ks(t, [0, 0, tb, pf * .4, c, pf, tf, pf * .6, 1, 0]); T.llk = ks(t, [0, 3, tb, pk * .8, c, pk, tf, pk * .6, 1, 3]);
  T.lla = ks(t, [0, 3, c, 3 + (o.pa || 0), 1, 3]);
  T.sp = ks(t, [0, 0, tb, lb, c, ln, tf, ln + 4, 1, 0]); T.sy = ks(t, [0, 0, tb, -9 * tw, c, 11 * tw, tf, 17 * tw, 1, 0]); T.ry = ks(t, [0, 0, tb, 8 * tw, c, -9 * tw, tf, -15 * tw, 1, 0]);
  T.rr = ks(t, [0, 0, c, o.roll || 0, tf, o.roll || 0, 1, 0]); T.sr = ks(t, [0, 0, c, o.lean || 0, tf, (o.lean || 0) * 1.1, 1, 0]);
  T.hp = ks(t, [0, 0, tb * .7, 6, c, hd, tf, hd + 2, 1, 0]);
  T.alf = ks(t, [0, 0, tb, 26, c, 14, tf, 6, 1, 0]); T.ala = ks(t, [0, 7, tb, out, c, out * 1.15, tf, out, 1, 7]); T.ale = ks(t, [0, 14, c, 26, 1, 14]);
  T.arf = ks(t, [0, 0, tb, -22, c, -26, tf, -10, 1, 0]); T.ara = ks(t, [0, 7, tb, out * .85, c, out * .9, tf, out * .8, 1, 7]); T.are = T.ale;
  T.fz = ks(t, [0, 0, tb, -.04, c, fz, tf, fz * .85, 1, 0]);
  const h = o.hop ? o.hop * Math.sin(Math.PI * clamp((t - c) / (1 - c), 0, 1)) : 0, j = o.jump ? o.jump * Math.sin(Math.PI * clamp((t - (c - .26)) / .52, 0, 1)) : 0;
  T.y = h + j;
  if (o.air) { T.llk = ks(t, [0, 3, tb, 40, c, 55, tf, 40, 1, 3]); T.llf = ks(t, [0, 0, c, -25, 1, 0]); }
}
