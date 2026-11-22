// v8: trick moves (28) and dribbling styles (20).
import { def, set, add, over, run, arc, ease, bump, clamp, lerp, ks, TAU, WIN, GAIT, gait } from './poses8_core.js';
import { arms } from './pmath.js';

// ---- skill moves: a jog base, with an authored pose blended over it (WIN = in, hold, out) -----------------------------
const S = (name, d, g, cyc, spec, ex = {}, win = WIN) => def(name, Object.assign({ d, pri: 7, foot: true, cat: 'skill' }, ex), (T, t, x) => {
  run(T, g, t, cyc, x); T.y = 0; over(T, t, win, spec);
});
const JR = 'jog_relaxed';
S('skill_double_step_over', .72, JR, 1.2, { lrf: [0, 0, .12, 44, .3, 38, .45, 46, .62, 38, .85, 8, 1, 0], lra: [0, 3, .12, 40, .3, -26, .45, 40, .62, -26, .85, 3, 1, 3], lrk: [0, 3, .15, 62, .3, 40, .45, 62, .62, 40, .85, 12, 1, 3], sr: [0, 0, .2, 10, .5, -10, .7, 8, 1, 0], rr: [0, 0, .25, -6, .55, 6, 1, 0], sp: [0, 8, 1, 14], hp: [0, 12, 1, 14], llk: [0, 3, .5, 30, 1, 3] });
S('skill_reverse_elastico', .6, JR, 1, { lrf: [0, 0, .25, 38, .5, 38, 1, 0], lra: [0, 3, .22, -30, .45, 48, .7, 10, 1, 3], lrk: [0, 3, .3, 34, 1, 3], sy: [0, 0, .25, -16, .5, 16, 1, 0], sr: [0, 0, .25, 8, .5, -10, 1, 0], sp: [0, 12, 1, 12], llk: [0, 3, .5, 36, 1, 3] });
S('skill_hocus_pocus', .66, JR, 1, { lrf: [0, 0, .2, 36, .45, 36, 1, 0], lra: [0, 3, .2, 48, .42, -30, .62, 20, 1, 3], lrk: [0, 3, .25, 30, 1, 3], sy: [0, 0, .2, 18, .45, -16, 1, 0], sr: [0, 0, .2, -10, .45, 10, 1, 0], sp: [0, 12, 1, 12], llk: [0, 3, .5, 38, 1, 3] });
S('skill_v_turn', .58, JR, 1, { ry: [0, 0, .2, -10, .7, -150, 1, -180], lrf: [0, 0, .25, 34, .45, -18, .7, 0, 1, 0], lrk: [0, 3, .25, 30, .5, 50, 1, 3], lrt: [0, 0, .25, 30, 1, 0], sp: [0, 14, .5, 18, 1, 10], hp: [0, 12, 1, 18], llk: [0, 3, .4, 40, 1, 3], sy: [0, 0, .4, 12, 1, 0] });
S('skill_la_pausa', .8, JR, .7, { lrf: [0, 0, .25, 34, .65, 30, .9, 4, 1, 0], lrk: [0, 3, .3, 24, .65, 20, 1, 3], lrt: [0, 0, .3, 30, .65, 28, 1, 0], llk: [0, 3, .3, 40, .65, 36, 1, 3], sp: [0, 10, .3, 8, .7, 12, 1, 18], hp: [0, 12, .3, 20, 1, 12], y: [0, 0, 1, 0] }, { }, [0, 0, .12, 1, .72, 1, 1, 0]);
S('skill_okocha_twirl', .72, JR, 1, { ry: [0, 0, .15, -20, .78, -350, 1, -360], lrf: [0, 0, .2, 40, .45, 24, 1, 0], lrk: [0, 3, .3, 50, .55, 36, 1, 3], llk: [0, 3, .4, 44, .8, 30, 1, 3], sp: [0, 10, .4, 14, 1, 10], alf: [0, 0, .4, 38, 1, 0], arf: [0, 0, .4, 38, 1, 0], ala: [0, 7, .4, 50, 1, 7], ara: [0, 7, .4, 50, 1, 7] }, {}, [0, 0, .1, 1, .85, 1, 1, 0]);
S('skill_heel_nudge', .6, JR, 1, { lrf: [0, 0, .35, -44, .6, -50, 1, 0], lrk: [0, 3, .35, 70, .6, 96, 1, 3], lrt: [0, 0, .35, 10, 1, 0], llk: [0, 3, .4, 34, 1, 3], sp: [0, 12, .4, 20, 1, 12], hp: [0, 12, .5, 24, 1, 12] });
S('skill_chop_inside', .5, JR, 1, { lrf: [0, 0, .3, 40, .55, 22, 1, 0], lra: [0, 3, .3, 32, .5, -34, .75, -8, 1, 3], lrk: [0, 3, .3, 30, 1, 3], ry: [0, 0, .3, 0, .75, -62, 1, -70], sy: [0, 0, .35, 14, 1, 0], sp: [0, 12, .4, 18, 1, 12], llk: [0, 3, .4, 42, 1, 3] });
S('skill_outside_hook', .52, JR, 1, { lrf: [0, 0, .3, 36, .6, 18, 1, 0], lra: [0, 3, .3, -22, .55, 14, 1, 3], lrk: [0, 3, .3, 34, 1, 3], lrt: [0, 0, .3, -12, 1, 0], ry: [0, 0, .35, 0, .8, 50, 1, 56], sr: [0, 0, .4, -10, 1, 0], sp: [0, 12, .4, 18, 1, 12], llk: [0, 3, .4, 40, 1, 3] });
S('skill_ball_hop', .62, JR, 1, { y: [0, 0, .35, .28, .6, 0, 1, 0], llk: [0, 3, .35, 70, .6, 12, 1, 3], lrk: [0, 3, .35, 76, .6, 12, 1, 3], llf: [0, 0, .35, 52, .6, 4, 1, 0], lrf: [0, 0, .35, 56, .6, 4, 1, 0], sp: [0, 12, .35, 14, 1, 12], hp: [0, 12, .4, 26, 1, 12], ala: [0, 7, .35, 44, 1, 7], ara: [0, 7, .35, 44, 1, 7] }, {}, [0, 0, .22, 1, .6, 1, .9, 0, 1, 0]);
S('skill_toe_taps', .8, JR, .6, { lrf: [0, 0, .12, 42, .24, 18, .36, 42, .48, 18, .6, 42, .72, 18, 1, 0], lrk: [0, 3, .12, 36, .24, 22, .36, 36, .48, 22, .6, 36, .72, 22, 1, 3], llf: [0, 0, .18, 18, .3, 44, .42, 18, .54, 44, .66, 18, .78, 20, 1, 0], llk: [0, 3, .18, 22, .3, 36, .42, 22, .54, 36, .66, 22, 1, 3], sp: [0, 12, .5, 8, 1, 12], hp: [0, 12, .3, 28, 1, 12], ala: [0, 7, .3, 40, .8, 40, 1, 7], ara: [0, 7, .3, 40, .8, 40, 1, 7] }, {}, [0, 0, .1, 1, .88, 1, 1, 0]);
S('skill_sole_drag_flick', .56, JR, 1, { lrf: [0, 0, .25, 34, .5, 8, .7, 36, 1, 0], lrk: [0, 3, .25, 26, .5, 22, .7, 70, 1, 3], lrt: [0, 0, .25, 32, .5, 24, .7, -30, 1, 0], llk: [0, 3, .4, 38, 1, 3], sp: [0, 12, .45, 18, 1, 12], hp: [0, 12, .45, 24, 1, 12] });
S('skill_scoop_turn', .6, JR, 1, { ry: [0, 0, .2, -10, .6, -170, 1, -180], lrf: [0, 0, .25, 38, .5, 18, 1, 0], lrk: [0, 3, .25, 56, .5, 30, 1, 3], lrt: [0, 0, .3, -26, 1, 0], y: [0, 0, .45, .08, 1, 0], sp: [0, 10, .4, 16, 1, 10], llk: [0, 3, .4, 46, 1, 3] });
S('skill_pull_push', .6, JR, 1, { lrf: [0, 0, .22, 36, .42, 8, .7, 54, 1, 0], lrk: [0, 3, .22, 28, .42, 36, .7, 22, 1, 3], lrt: [0, 0, .22, 28, .42, 20, .7, -34, 1, 0], sp: [0, 12, .42, 20, .7, 8, 1, 12], hp: [0, 12, .42, 26, 1, 12], llk: [0, 3, .5, 40, 1, 3] });
def('skill_zigzag_burst', { d: .8, pri: 7, cat: 'skill' }, (T, t, x) => { run(T, 'sprint', t, 2, x); const w = ease(t, 0, .1) * (1 - ease(t, .85, 1)), z = Math.sin(t * TAU * 1.5); T.sr += 18 * z * w; T.rr += 14 * z * w; T.sy += 12 * z * w; T.hr += -8 * z * w; T.sp += 6 * w; });
S('skill_shoulder_feint', .5, JR, 1, { sr: [0, 0, .25, 26, .5, -22, .8, 4, 1, 0], rr: [0, 0, .25, -16, .5, 14, 1, 0], hr: [0, 0, .25, -14, .5, 12, 1, 0], sy: [0, 0, .25, -22, .5, 20, 1, 0], llk: [0, 3, .3, 40, .6, 40, 1, 3], lrk: [0, 3, .3, 40, .6, 40, 1, 3], lla: [0, 3, .3, 24, .5, 8, 1, 3], lra: [0, 3, .3, 8, .5, 24, 1, 3], sp: [0, 12, .3, 22, 1, 12], ala: [0, 7, .3, 40, .5, 22, 1, 7], ara: [0, 7, .3, 22, .5, 40, 1, 7] });
def('skill_hip_swivel', { d: .7, pri: 7, cat: 'skill' }, (T, t, x) => { run(T, 'jog', t, 1.4, x); const w = ease(t, 0, .15) * (1 - ease(t, .8, 1)), s = Math.sin(t * TAU * 2); T.ry += 24 * s * w; T.rr += 12 * s * w; T.sy -= 30 * s * w; T.llk += 20 * w; T.lrk += 20 * w; T.lla += 14 * w; T.lra += 14 * w; });
def('skill_snake_run', { d: 1.0, pri: 7, cat: 'skill', loop: false }, (T, t, x) => { run(T, 'dribble_zigzag' in GAIT ? 'dribble_zigzag' : 'dribble', t, 3, x); const w = ease(t, 0, .12) * (1 - ease(t, .85, 1)), s = Math.sin(t * TAU * 2); T.sr += 16 * s * w; T.rr += 12 * s * w; T.sy -= 10 * s * w; T.hr -= 7 * s * w; });
S('skill_around_world', .8, JR, .8, { lrf: [0, 0, .2, 40, .8, 40, 1, 0], lra: [0, 3, .2, 3, .35, 38, .5, 3, .65, -30, .8, 3, 1, 3], lrk: [0, 3, .2, 46, .5, 58, .8, 46, 1, 3], llk: [0, 3, .3, 40, .8, 40, 1, 3], sp: [0, 12, .4, 14, 1, 12], hp: [0, 12, .4, 26, 1, 12], sr: [0, 0, .4, 8, .7, -8, 1, 0] }, {}, [0, 0, .12, 1, .86, 1, 1, 0]);
def('skill_stutter_step', { d: .6, pri: 7, cat: 'skill' }, (T, t, x) => { run(T, 'dribble', t, 2.5, x); const w = ease(t, 0, .1) * (1 - ease(t, .8, 1)); const p = bump(t * 3, .5, .35); T.llk += 26 * p * w; T.lrk += 26 * p * w; T.sp += 8 * p * w; T.y -= 0; T.lla += 12 * p * w; T.lra += 12 * p * w; });
S('skill_fake_cross', .6, JR, 1, { lrf: [0, 0, .3, -40, .5, 62, .72, 42, 1, 0], lrk: [0, 3, .3, 72, .5, 24, .72, 30, 1, 3], lrt: [0, 0, .5, -30, 1, 0], sp: [0, 12, .3, 4, .5, 20, 1, 12], ala: [0, 7, .5, 44, 1, 7], ara: [0, 7, .5, 44, 1, 7], hp: [0, 12, .5, 22, 1, 12], llk: [0, 3, .5, 30, 1, 3] });
S('skill_side_roll', .58, JR, 1, { lrf: [0, 0, .3, 26, .6, 12, 1, 0], lra: [0, 3, .22, 28, .5, 12, .75, -16, 1, 3], lrk: [0, 3, .3, 30, 1, 3], lrt: [0, 0, .3, 30, .7, 18, 1, 0], sr: [0, 0, .4, -10, 1, 0], sp: [0, 12, .4, 16, 1, 12], llk: [0, 3, .4, 38, 1, 3], hp: [0, 12, .4, 24, 1, 12] });
S('skill_back_heel_roll', .62, JR, 1, { lrf: [0, 0, .3, 30, .5, 4, .7, -34, 1, 0], lrk: [0, 3, .3, 40, .5, 48, .7, 74, 1, 3], lrt: [0, 0, .3, 26, .7, 8, 1, 0], sp: [0, 12, .5, 22, 1, 12], hp: [0, 12, .5, 26, 1, 12], llk: [0, 3, .5, 40, 1, 3] });
def('skill_marseille_spin', { d: .68, pri: 7, cat: 'skill' }, (T, t, x) => { run(T, JR, t, 1, x); over(T, t, [0, 0, .12, 1, .85, 1, 1, 0], { ry: [0, 0, .2, -30, .78, -340, 1, -360], llk: [0, 3, .2, 50, .8, 50, 1, 3], lrk: [0, 3, .2, 50, .8, 50, 1, 3], lrf: [0, 0, .2, 30, .8, 20, 1, 0], llf: [0, 0, .2, 16, .8, 10, 1, 0], sp: [0, 12, .2, 28, .8, 28, 1, 12], hp: [0, 12, .3, 30, 1, 12], ala: [0, 7, .25, 50, .8, 50, 1, 7], ara: [0, 7, .25, 50, .8, 50, 1, 7] }); });
S('skill_cut_and_go', .56, 'dribble', 1.2, { sr: [0, 0, .3, 22, .6, -4, 1, 0], rr: [0, 0, .3, 14, .6, -4, 1, 0], ry: [0, 0, .3, 10, .6, -48, 1, -50], lrf: [0, 0, .25, 40, .5, 28, 1, 0], lra: [0, 3, .3, -18, 1, 3], sp: [0, 12, .3, 22, 1, 20], llk: [0, 3, .3, 44, .7, 30, 1, 3] }, {}, [0, 0, .1, 1, .8, 1, 1, 0]);
S('skill_ball_roll_stepover', .6, JR, 1, { lrf: [0, 0, .25, 34, .45, 30, .7, 12, 1, 0], lra: [0, 3, .25, 3, .45, -30, .7, -6, 1, 3], lrk: [0, 3, .25, 44, .45, 30, 1, 3], lrt: [0, 0, .25, 24, .5, 12, 1, 0], sr: [0, 0, .4, -8, .7, 6, 1, 0], sp: [0, 12, .4, 16, 1, 12], hp: [0, 12, .4, 24, 1, 12], llk: [0, 3, .4, 38, 1, 3] });
def('skill_dummy_leave', { d: .7, pri: 7, cat: 'skill' }, (T, t, x) => { run(T, JR, t, 1, x); over(T, t, WIN, { lla: [0, 3, .3, 30, .7, 28, 1, 3], lra: [0, 3, .3, 30, .7, 28, 1, 3], llk: [0, 3, .3, 34, .7, 34, 1, 3], lrk: [0, 3, .3, 34, .7, 34, 1, 3], llf: [0, 0, 1, 0], lrf: [0, 0, 1, 0], sp: [0, 12, .35, 8, .7, 8, 1, 12], ala: [0, 7, .3, 66, .7, 66, 1, 7], ara: [0, 7, .3, 66, .7, 66, 1, 7], alf: [0, 0, .3, 14, 1, 0], arf: [0, 0, .3, 14, 1, 0], hy: [0, 0, .4, 30, .6, -30, 1, 0], rr: [0, 0, .35, -10, .65, 10, 1, 0] }); });
S('skill_flick_catch', .8, JR, .8, { lrf: [0, 0, .22, 54, .4, 26, 1, 0], lrk: [0, 3, .22, 80, .4, 50, 1, 3], lrt: [0, 0, .22, -20, .4, -30, 1, 0], sp: [0, 12, .3, 8, .6, -14, .85, 4, 1, 12], hp: [0, 12, .3, 8, .6, -12, .8, 18, 1, 12], llk: [0, 3, .45, 40, 1, 3], ala: [0, 7, .5, 60, .8, 60, 1, 7], ara: [0, 7, .5, 60, .8, 60, 1, 7] }, {}, [0, 0, .12, 1, .86, 1, 1, 0]);

// ---- dribbling styles (loops, driven by the movement speed through `stride`) ---------------------------------------------
// ball:{d,l,a} = distance in front (game units), sideways offset, push amplitude; touches = phases where the ball is pushed.
// A touch makes the matching foot reach for the ball (style: 'in' inside, 'out' outside, 'toe', 'lace', 'sole').
const touchFx = (T, t, tc, foot, style, amt) => {
  const p = bump(t, tc + .085, .13) * amt, L = foot === 'L';
  const f = L ? 'llf' : 'lrf', k = L ? 'llk' : 'lrk', a = L ? 'lla' : 'lra', ft = L ? 'llt' : 'lrt';
  T[f] += 20 * p; T[k] = Math.max(2, T[k] - 16 * p);
  if (style === 'in') T[a] += 14 * p; else if (style === 'out') T[a] -= 16 * p; else if (style === 'toe') { T[ft] -= 36 * p; T[f] += 6 * p; } else if (style === 'sole') { T[ft] += 28 * p; T[f] -= 10 * p; } else T[ft] -= 18 * p;
};
const D = (name, d, g, o) => def(name, { d, loop: true, pri: 3, cat: 'dribble', stride: o.stride, touches: o.touches || [.15, .65], ball: o.ball || { d: 12, l: 0, a: 7 } }, (T, t, x) => {
  gait(T, t * TAU * (o.cyc || 1), GAIT[g], x);
  const tc = o.touches || [.15, .65], fe = o.feet || 'LR', st = o.styles || 'ii';
  tc.forEach((c, i) => touchFx(T, t, c, fe[i % fe.length], st[i % st.length] === 'i' ? 'in' : st[i % st.length] === 'o' ? 'out' : st[i % st.length] === 't' ? 'toe' : st[i % st.length] === 's' ? 'sole' : 'lace', o.amt == null ? 1 : o.amt));
  if (o.post) o.post(T, t, x);
});
D('dribble_close_control', .76, 'dribble_close', { stride: 26, touches: [.1, .3, .5, .7, .9], feet: 'LRLRL', styles: 'iiiii', ball: { d: 9, l: 0, a: 4 }, amt: .8 });
D('dribble_both_feet', .5, 'dribble', { stride: 44, feet: 'LR', styles: 'ii', ball: { d: 11, l: 0, a: 6 } });
D('dribble_knee_lift', .5, 'dribble_knees', { stride: 40, styles: 'll' });
D('dribble_stutter', .6, 'dribble', { stride: 36, touches: [.12, .32, .62, .82], feet: 'LRLR', styles: 'tttt', post: (T, t) => { const p = bump(t, .5, .1); T.llk += 14 * p; T.lrk += 14 * p; T.sp += 6 * p; } });
D('dribble_burst', .4, 'dribble_fast', { stride: 62, touches: [.12, .62], styles: 'll', ball: { d: 17, l: 0, a: 9 } });
D('dribble_wide_arms', .5, 'dribble_wide', { stride: 46, styles: 'oo' });
D('dribble_shoulder_sway', .56, 'dribble_sway', { stride: 44, styles: 'ii', post: (T, t) => { T.ry += 6 * Math.sin(t * TAU); } });
D('dribble_slalom', .56, 'dribble_tight', { stride: 44, feet: 'LR', styles: 'oi', ball: { d: 12, l: 2, a: 7 } });
D('dribble_back', .8, 'dribble_back', { stride: 22, touches: [.2, .7], feet: 'RL', styles: 'ss', ball: { d: 9, l: 0, a: 3 }, amt: .8 });
D('dribble_side_roll', .64, 'dribble_close', { stride: 28, touches: [.15, .5, .85], feet: 'RLR', styles: 'sss', ball: { d: 9, l: 3, a: 3 }, amt: .8 });
D('dribble_toe_push', .46, 'dribble_open', { stride: 54, styles: 'tt', ball: { d: 15, l: 0, a: 8 } });
D('dribble_instep_carry', .5, 'dribble', { stride: 46, touches: [.1, .6], styles: 'll', ball: { d: 11, l: 0, a: 5 }, amt: .7 });
D('dribble_head_down_fast', .42, 'dribble_fast', { stride: 60, styles: 'll', ball: { d: 15, l: 0, a: 8 } });
D('dribble_cool_walk', 1.0, 'dribble_slow', { stride: 28, touches: [.2, .7], styles: 'ii', ball: { d: 10, l: 0, a: 4 }, amt: .7 });
D('dribble_shield_arm', .7, 'dribble_arm', { stride: 30, touches: [.2, .7], feet: 'RR', styles: 'oo', ball: { d: 10, l: 3, a: 4 }, amt: .8 });
D('dribble_hard_cut', .5, 'dribble_tight', { stride: 42, post: (T, t) => { T.sr += 12 * Math.sin(t * TAU * 2); T.rr += 8 * Math.sin(t * TAU * 2); } });
D('dribble_stepover_run', .6, 'dribble', { stride: 38, touches: [.18, .68], styles: 'oo', post: (T, t) => { const p = bump(t, .45, .16); T.lrf += 14 * p; T.lra -= 30 * p; T.lrk += 24 * p; const q = bump(t, .95, .16); T.llf += 14 * q; T.lla -= 30 * q; T.llk += 24 * q; } });
D('dribble_rhythm_bounce', .5, 'dribble_rhythm', { stride: 42, styles: 'll', post: (T, t) => { T.hp += 4 * Math.sin(t * TAU * 2); } });
D('dribble_tight_turns', .56, 'dribble_tight', { stride: 36, touches: [.12, .37, .62, .87], feet: 'LRLR', styles: 'iooi', ball: { d: 10, l: 0, a: 5 } });
D('dribble_open_stride', .46, 'dribble_open', { stride: 56, styles: 'll', ball: { d: 16, l: 0, a: 8 } });
