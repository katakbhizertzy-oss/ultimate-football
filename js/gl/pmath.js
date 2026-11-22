// Shared pose maths (v8).  Everything that builds a skeleton pose uses these helpers.
//  - ks():  monotone cubic Hermite through keyframes (C1: no stop-start at every key, never overshoots, so a knee can't hyper-extend).
//  - kfl(): the old v7 smoothstep (zero velocity at every key).  Kept ONLY for the tackle / slide poses the player asked to leave alone.
//  - kf():  switchable.  poseFor() flips it per animation, so every v7 pose gets spline smoothing for free except tackles.
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

export const POSE_KEYS = ['y', 'rp', 'rr', 'ry', 'fz', 'sp', 'sr', 'sy', 'hp', 'hy', 'hr', 'alf', 'ala', 'ale', 'alt', 'arf', 'ara', 'are', 'art', 'llf', 'lla', 'llk', 'llt', 'lrf', 'lra', 'lrk', 'lrt'];
export function resetPose(T) {
  for (const k of POSE_KEYS) T[k] = 0;
  T.ala = T.ara = 7; T.ale = T.are = 14; T.lla = T.lra = 3; T.llk = T.lrk = 3; return T;
}
export const makePose = () => resetPose({});
export const arms = (T, lf, la, le, rf, ra, re) => { T.alf = lf; T.ala = la; T.ale = le; T.arf = rf; T.ara = ra; T.are = re; };
export const legs = (T, lf, la, lk, rf, ra, rk) => { T.llf = lf; T.lla = la; T.llk = lk; T.lrf = rf; T.lra = ra; T.lrk = rk; };
export function mirror(T) {
  const sw = (a, b) => { const x = T[a]; T[a] = T[b]; T[b] = x; };
  for (const s of ['f', 'a', 'e', 't']) sw('al' + s, 'ar' + s); for (const s of ['f', 'a', 'k', 't']) sw('ll' + s, 'lr' + s);
  T.sy = -T.sy; T.sr = -T.sr; T.rr = -T.rr; T.ry = -T.ry; T.hy = -T.hy; T.hr = -T.hr;
}

// legacy smoothstep keyframes (v7)
export function kfl(t, k) {
  if (t <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (t <= k[i]) { const u = (t - k[i - 2]) / (k[i] - k[i - 2] || 1); return k[i - 1] + (k[i + 1] - k[i - 1]) * sm(u); }
  return k[k.length - 1];
}
// monotone cubic Hermite (Fritsch-Butland tangents, zero tangents at both ends so an animation always eases in and out)
export function ks(t, k) {
  const n = k.length >> 1;
  if (t <= k[0]) return k[1];
  if (t >= k[2 * n - 2]) return k[2 * n - 1];
  let i = 1; while (t > k[2 * i]) i++;
  const t0 = k[2 * i - 2], v0 = k[2 * i - 1], t1 = k[2 * i], v1 = k[2 * i + 1], h = t1 - t0 || 1e-6;
  const tan = j => {
    if (j <= 0 || j >= n - 1) return 0;
    const hl = (k[2 * j] - k[2 * j - 2]) || 1e-6, hr = (k[2 * j + 2] - k[2 * j]) || 1e-6;
    const dl = (k[2 * j + 1] - k[2 * j - 1]) / hl, dr = (k[2 * j + 3] - k[2 * j + 1]) / hr;
    if (dl * dr <= 0) return 0;
    const w1 = 2 * hr + hl, w2 = hr + 2 * hl;
    return (w1 + w2) / (w1 / dl + w2 / dr);
  };
  const m0 = tan(i - 1) * h, m1 = tan(i) * h, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
}
let SMOOTH = false;
export const setSmooth = v => { SMOOTH = !!v; };
export const kf = (t, k) => SMOOTH ? ks(t, k) : kfl(t, k);
