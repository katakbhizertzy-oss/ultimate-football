// Locomotion (v8).  Same pose keys and the same GAIT presets as v7, but a more natural gait cycle:
//  - the knee peaks just after toe-off (not at mid swing) and also "loads" a little after heel strike
//  - the ankle goes heel-strike (toe up) -> flat -> push-off (toe down) -> swing, instead of following the thigh
//  - the pelvis drops on the swing side and the spine / head counter it, so the head stays calm
//  - the arm swing lags the legs slightly and the elbow closes on the forward swing
import { TAU, clamp, ks } from './pmath.js';
export const GAIT = {
  walk: { amp: 24, knee: 30, base: 4, lean: 4, arm: 20, elb: 16, tw: 6 }, walk_relaxed: { amp: 20, knee: 26, base: 4, lean: 2, arm: 14, elb: 12, tw: 4, head: -4 },
  walk_tired: { amp: 17, knee: 20, base: 8, lean: 12, arm: 8, elb: 10, head: 22, tw: 3 }, walk_back: { amp: 22, knee: 26, base: 4, lean: 0, arm: 16, elb: 14, tw: 4, rev: 1 },
  jog: { amp: 35, knee: 58, base: 8, lean: 9, arm: 38, elb: 75, air: .03, tw: 9 }, jog_relaxed: { amp: 30, knee: 50, base: 7, lean: 6, arm: 30, elb: 60, air: .02, tw: 7 },
  jog_tired: { amp: 27, knee: 42, base: 10, lean: 15, arm: 20, elb: 50, head: 18, tw: 5 },
  run: { amp: 44, knee: 78, base: 10, lean: 14, arm: 52, elb: 88, air: .05, tw: 11 }, run_head_up: { amp: 44, knee: 78, base: 10, lean: 12, arm: 52, elb: 88, air: .05, tw: 11, head: -10 },
  run_arms_wide: { amp: 44, knee: 78, base: 10, lean: 10, arm: 15, elb: 40, air: .05, tw: 6, abd: 55 }, run_tired: { amp: 36, knee: 58, base: 12, lean: 18, arm: 28, elb: 70, head: 20, air: .02, tw: 6 },
  sprint: { amp: 56, knee: 98, base: 12, lean: 22, arm: 64, elb: 92, air: .08, tw: 13 }, sprint_lean: { amp: 56, knee: 98, base: 12, lean: 30, arm: 64, elb: 92, air: .08, tw: 13, head: -8 },
  sprint_tired: { amp: 45, knee: 70, base: 14, lean: 24, arm: 40, elb: 80, head: 18, air: .03, tw: 8 }, gallop: { amp: 40, knee: 76, base: 10, lean: 10, arm: 30, elb: 70, air: .12, tw: 4 }, skip_run: { amp: 34, knee: 90, base: 10, lean: 6, arm: 30, elb: 80, air: .16, tw: 4 },
  dribble: { amp: 36, knee: 60, base: 10, lean: 12, arm: 28, elb: 80, head: 14, air: .03, tw: 7, abd: 14 }, dribble_outside: { amp: 36, knee: 60, base: 10, lean: 12, arm: 28, elb: 80, head: 14, air: .03, tw: 9, abd: 20 },
  dribble_head_up: { amp: 36, knee: 60, base: 10, lean: 9, arm: 30, elb: 80, head: -6, air: .03, tw: 7, abd: 14 }, dribble_zigzag: { amp: 34, knee: 62, base: 12, lean: 14, arm: 26, elb: 84, head: 12, air: .03, tw: 9, sway: 12 },
  dribble_sprint: { amp: 50, knee: 88, base: 12, lean: 20, arm: 50, elb: 90, head: 6, air: .06, tw: 10, abd: 10 }, close_dribble: { amp: 22, knee: 40, base: 10, lean: 8, arm: 14, elb: 60, head: 22, tw: 4, abd: 18 },
  sole_roll: { amp: 20, knee: 36, base: 10, lean: 8, arm: 12, elb: 60, head: 22, tw: 4, abd: 22 }, shield_ball: { amp: 16, knee: 30, base: 18, lean: 6, arm: 6, elb: 80, head: 4, tw: 2, abd: 52, shield: 1 },
  accel: { amp: 40, knee: 70, base: 12, lean: 26, arm: 55, elb: 90, air: .03, tw: 9 }, backward: { amp: 20, knee: 24, base: 6, lean: -2, arm: 14, elb: 20, tw: 4, rev: 1 },
  backpedal_fast: { amp: 30, knee: 44, base: 8, lean: -5, arm: 28, elb: 70, tw: 5, rev: 1, air: .02 }, backpedal_jockey: { amp: 16, knee: 22, base: 22, lean: 8, arm: 6, elb: 40, tw: 2, rev: 1, abd: 40 },
  gk_walk: { amp: 22, knee: 28, base: 8, lean: 4, arm: 16, elb: 30, tw: 4, abd: 12 }, gk_run: { amp: 42, knee: 74, base: 12, lean: 12, arm: 40, elb: 80, air: .04, tw: 8 }, gk_sprint: { amp: 54, knee: 95, base: 12, lean: 20, arm: 58, elb: 90, air: .07, tw: 10 }
};
// ---- v8 presets ----
Object.assign(GAIT, {
  run_power: { amp: 48, knee: 84, base: 10, lean: 16, arm: 58, elb: 92, air: .06, tw: 12, head: -4 },
  run_light: { amp: 40, knee: 74, base: 9, lean: 10, arm: 40, elb: 84, air: .07, tw: 8, head: -6 },
  run_low: { amp: 38, knee: 82, base: 26, lean: 24, arm: 44, elb: 92, air: .02, tw: 10, head: -10 },
  run_recover: { amp: 30, knee: 50, base: 12, lean: 12, arm: 20, elb: 60, head: 10, air: .02, tw: 5 },
  jog_glance: { amp: 33, knee: 56, base: 8, lean: 8, arm: 34, elb: 70, air: .03, tw: 8, head: 0 },
  walk_hips: { amp: 20, knee: 26, base: 5, lean: 2, arm: 0, elb: 0, tw: 3, abd: 40 },
  walk_proud: { amp: 24, knee: 28, base: 3, lean: -3, arm: 10, elb: 22, tw: 5, head: -8 },
  walk_cool: { amp: 16, knee: 20, base: 5, lean: 6, arm: 6, elb: 10, tw: 2, head: 8 },
  dribble_close: { amp: 24, knee: 44, base: 12, lean: 9, arm: 18, elb: 66, head: 24, tw: 5, abd: 22 },
  dribble_knees: { amp: 40, knee: 96, base: 12, lean: 6, arm: 34, elb: 84, head: 10, air: .05, tw: 8, abd: 16 },
  dribble_wide: { amp: 38, knee: 64, base: 10, lean: 12, arm: 10, elb: 36, head: 8, air: .03, tw: 6, abd: 52 },
  dribble_sway: { amp: 36, knee: 62, base: 11, lean: 12, arm: 30, elb: 80, head: 10, air: .03, tw: 12, sway: 9, abd: 16 },
  dribble_fast: { amp: 54, knee: 94, base: 12, lean: 26, arm: 56, elb: 92, head: 18, air: .07, tw: 11, abd: 12 },
  dribble_slow: { amp: 18, knee: 24, base: 6, lean: 6, arm: 10, elb: 24, head: 12, tw: 3, abd: 12 },
  dribble_rhythm: { amp: 34, knee: 56, base: 12, lean: 10, arm: 26, elb: 78, head: 6, air: .06, tw: 8, abd: 14 },
  dribble_tight: { amp: 28, knee: 54, base: 16, lean: 12, arm: 20, elb: 72, head: 20, air: .02, tw: 9, abd: 24, sway: 6 },
  dribble_open: { amp: 52, knee: 84, base: 10, lean: 14, arm: 48, elb: 86, head: -2, air: .06, tw: 10, abd: 12 },
  dribble_back: { amp: 18, knee: 28, base: 16, lean: 14, arm: 8, elb: 80, head: 10, tw: 3, abd: 50, shield: 1, rev: 1 },
  dribble_arm: { amp: 30, knee: 52, base: 14, lean: 12, arm: 14, elb: 70, head: 14, tw: 5, abd: 40, shield: 1 }
});

const FOOT_ST = [0, 14, .45, -3, 1, -36], FOOT_SW = [0, -36, .35, -14, 1, 9];
export function gait(T, ph, g, ctx) {
  const rev = g.rev ? -1 : 1, a = ph * rev, amp = g.amp, kn = g.knee, fs = amp / 50;
  const leg = (p) => {
    const w = ((p - Math.PI / 2) % TAU + TAU) % TAU;            // 0..pi = stance (foot on grass), pi..2pi = swing
    const hip = amp * (.9 * Math.sin(p) + .1 * Math.sin(2 * p + 1.1));
    let knee, foot;
    if (w < Math.PI) { const q = w / Math.PI; knee = g.base + kn * .16 * Math.sin(Math.PI * Math.min(1, q * 1.6)); foot = ks(q, FOOT_ST) * fs; }
    else { const s = (w - Math.PI) / Math.PI; knee = g.base + kn * Math.sin(Math.PI * Math.pow(s, .75)); foot = ks(s, FOOT_SW) * fs; }
    return [hip, knee, foot];
  };
  const L = leg(a), R = leg(a + Math.PI);
  T.llf = L[0]; T.lrf = R[0]; T.llk = L[1]; T.lrk = R[1]; T.llt = L[2]; T.lrt = R[2];
  const s = Math.sin(a), c = Math.cos(a), ab = g.abd || 7;
  const sa = Math.sin(a - .35 * rev);                                // arms lag the legs
  T.alf = -g.arm * sa * rev; T.arf = g.arm * sa * rev; T.ala = ab; T.ara = ab;
  T.ale = g.elb * (.78 + .22 * Math.max(0, sa * rev)) + 4; T.are = g.elb * (.78 + .22 * Math.max(0, -sa * rev)) + 4;
  if (g.shield) { T.alf = -20 - 14 * s; T.arf = 20; T.ale = 70; T.are = 100; T.ara = 55; T.ala = 40; }
  T.sp = g.lean; T.sy = g.tw * s * rev; T.ry = -.45 * g.tw * s * rev;
  const roll = 2.5 * c;                              // pelvis drops on the swing side
  T.rr = roll; T.sr = -.7 * roll; T.hr = -.35 * roll;
  T.hp = (g.head || 0) - g.lean * .6; T.hy = -T.sy * .7;
  if (g.sway) { T.sr += g.sway * Math.sin(ph * 2); T.rr += g.sway * .8 * Math.sin(ph * 2); }
  T.y = (g.air || 0) * c * c;
}
