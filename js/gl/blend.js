// v8 pose blending: cross-fade between animations + per-body-part smoothing + secondary motion (lean into acceleration, bank in turns).
// Tackles / slides use the exact v7 behaviour (legacy = true): plain exponential follow, no fade.
import { POSE_KEYS, clamp, sm } from './pmath.js';
const RATE = {};
for (const k of POSE_KEYS) RATE[k] = /^(ll|lr)/.test(k) ? 34 : /^(al|ar)/.test(k) ? 26 : /^h/.test(k) ? 18 : 28;
const WRAP = new Set(['rp', 'ry', 'rr']);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function newBlend() { return { snap: null, fade: 1, fadeDur: .16, name: '', lastSp: 0, lastDir: null, acc: 0, turn: 0 }; }
// target: pose for this frame (modified by secondary motion).  cur: the displayed pose (updated in place).
export function blendPose(B, cur, target, name, dt, legacy, fadeDur) {
  if (B.name !== name) { B.name = name; B.snap = Object.assign({}, cur); B.fade = 0; B.fadeDur = fadeDur == null ? .16 : fadeDur; }
  B.fade += dt;
  if (legacy) { const k = 1 - Math.exp(-dt * 26); for (const key of POSE_KEYS) { const d = target[key] - cur[key]; cur[key] = (key === 'rp' || key === 'ry') && Math.abs(d) > 150 ? target[key] : cur[key] + d * k; } return; }
  const w = B.fadeDur <= 0 ? 1 : sm(B.fade / B.fadeDur);
  for (const key of POSE_KEYS) {
    let goal = target[key];
    if (w < 1) { const s = B.snap[key]; if (WRAP.has(key) && Math.abs(goal - s) > 150) { cur[key] = goal; B.snap[key] = goal; continue; } goal = s + (goal - s) * w; }
    const d = goal - cur[key];
    if (WRAP.has(key) && Math.abs(d) > 150) cur[key] = goal; else cur[key] += d * (1 - Math.exp(-dt * RATE[key]));
  }
}
// secondary motion for running animations: lean forward when speeding up / back when braking, bank into turns, head follows
export function secondary(B, T, sp, dir, dt, on) {
  const a = (sp - B.lastSp) / Math.max(dt, 1e-3); B.lastSp = sp; B.acc += (clamp(a, -400, 400) - B.acc) * Math.min(1, dt * 6);
  let w = 0; if (B.lastDir != null) w = wrap(dir - B.lastDir) / Math.max(dt, 1e-3); B.lastDir = dir; B.turn += (clamp(w, -9, 9) - B.turn) * Math.min(1, dt * 6);
  if (!on) return;
  const sc = clamp(sp / 120, 0, 1);
  T.sp += clamp(B.acc * .022, -7, 9) * sc; T.hp -= clamp(B.acc * .008, -3, 3) * sc;
  const bank = clamp(-B.turn * sp * .006, -13, 13); T.rr += bank; T.sr += bank * .5; T.hr -= bank * .4; T.hy += clamp(-B.turn * 5, -12, 12) * sc;
}
